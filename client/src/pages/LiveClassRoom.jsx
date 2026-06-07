import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { io } from 'socket.io-client';
import {
  setPeersList, addPeer, removePeer,
  setHandRaised, setScreenSharing, setActiveSpeaker,
  addChatMessage, toggleLocalMute, toggleLocalCamera, clearLiveClassSession
} from '../redux/liveClassSlice';
import api from '../services/api';

const ICE_SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];

/**
 * LiveClassRoom - Full WebRTC peer-to-peer classroom with Socket.io signaling.
 * Handles offer/answer SDP exchange, ICE candidates, hand raise, chat, and screen sharing.
 */
const LiveClassRoom = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.auth);
  const { peers, handsRaised, chatMessages, activeSpeaker, isMuted, isCameraOff } = useSelector(state => state.liveClass);

  const socketRef = useRef(null);
  const localStreamRef = useRef(null);
  const localVideoRef = useRef(null);
  const peerConnectionsRef = useRef({}); // socketId -> RTCPeerConnection
  const remoteVideoRefs = useRef({});    // socketId -> <video> element ref

  const [chatInput, setChatInput] = useState('');
  const [isHandRaised, setIsHandRaised] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [classInfo, setClassInfo] = useState(null);
  const [liveClassId, setLiveClassId] = useState(null);

  // ─── Fetch live class info by roomId ────────────────────────────────────────
  useEffect(() => {
    const fetchClass = async () => {
      try {
        // In a real app, fetch by roomId; using mock for demo
        setClassInfo({ title: `Live Session – Room ${roomId}`, instructor: user?.name });
      } catch (err) {
        console.error('Failed to load live class info:', err);
      }
    };
    fetchClass();
  }, [roomId]);

  // ─── Create WebRTC peer connection ───────────────────────────────────────────
  const createPeerConnection = useCallback((targetSocketId) => {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

    // Add local tracks to peer connection
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => {
        pc.addTrack(track, localStreamRef.current);
      });
    }

    // On ICE candidate generated, relay via signaling server
    pc.onicecandidate = (event) => {
      if (event.candidate && socketRef.current) {
        socketRef.current.emit('ice-candidate', {
          targetSocketId,
          candidate: event.candidate
        });
      }
    };

    // On remote track received, attach to video element
    pc.ontrack = (event) => {
      if (remoteVideoRefs.current[targetSocketId]) {
        remoteVideoRefs.current[targetSocketId].srcObject = event.streams[0];
      }
    };

    peerConnectionsRef.current[targetSocketId] = pc;
    return pc;
  }, []);

  // ─── Initialize media & socket ───────────────────────────────────────────────
  useEffect(() => {
    let socket;

    const init = async () => {
      try {
        // 1. Get local camera/microphone stream
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }

        // 2. Connect to Socket.io signaling server
        socket = io('/', { path: '/socket.io', transports: ['websocket'] });
        socketRef.current = socket;

        socket.on('connect', () => {
          setConnectionStatus('connected');
          // Join the signaling room
          socket.emit('join-room', {
            roomId,
            userId: user?._id,
            name: user?.name,
            role: user?.role
          });
        });

        // 3. Receive list of all existing peers in room
        socket.on('all-peers', async (peerList) => {
          dispatch(setPeersList(peerList));
          // Create offers for each existing peer
          for (const peer of peerList) {
            const pc = createPeerConnection(peer.socketId);
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            socket.emit('offer', { targetSocketId: peer.socketId, sdp: offer });
          }
        });

        // 4. New participant joined – they'll send us an offer
        socket.on('user-joined', (peer) => {
          dispatch(addPeer(peer));
        });

        // 5. Receive SDP offer from remote peer
        socket.on('offer', async ({ senderSocketId, sdp }) => {
          const pc = createPeerConnection(senderSocketId);
          await pc.setRemoteDescription(new RTCSessionDescription(sdp));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit('answer', { targetSocketId: senderSocketId, sdp: answer });
        });

        // 6. Receive SDP answer from remote peer
        socket.on('answer', async ({ senderSocketId, sdp }) => {
          const pc = peerConnectionsRef.current[senderSocketId];
          if (pc) await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        });

        // 7. Receive ICE candidate from remote peer
        socket.on('ice-candidate', async ({ senderSocketId, candidate }) => {
          const pc = peerConnectionsRef.current[senderSocketId];
          if (pc && candidate) await pc.addIceCandidate(new RTCIceCandidate(candidate));
        });

        // 8. Handle disconnect
        socket.on('user-left', ({ socketId, name }) => {
          dispatch(removePeer(socketId));
          if (peerConnectionsRef.current[socketId]) {
            peerConnectionsRef.current[socketId].close();
            delete peerConnectionsRef.current[socketId];
          }
        });

        // 9. Chat message
        socket.on('chat-message', (msg) => dispatch(addChatMessage(msg)));

        // 10. Hand raise
        socket.on('raise-hand', ({ socketId, raised }) => dispatch(setHandRaised({ socketId, raised })));

        // 11. Screen share
        socket.on('toggle-screen-share', ({ socketId, sharing }) => dispatch(setScreenSharing({ socketId, sharing })));

        // 12. Active speaker
        socket.on('active-speaker', ({ socketId, active }) => {
          if (active) dispatch(setActiveSpeaker(socketId));
        });

        socket.on('disconnect', () => setConnectionStatus('disconnected'));

      } catch (err) {
        console.error('Media/socket init failed:', err);
        setConnectionStatus('error');
      }
    };

    init();

    return () => {
      // Cleanup on unmount
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(t => t.stop());
      }
      Object.values(peerConnectionsRef.current).forEach(pc => pc.close());
      peerConnectionsRef.current = {};
      if (socketRef.current) socketRef.current.disconnect();
      dispatch(clearLiveClassSession());
    };
  }, [roomId]);

  // ─── Controls ────────────────────────────────────────────────────────────────
  const handleToggleMute = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) audioTrack.enabled = isMuted;
    }
    dispatch(toggleLocalMute());
  };

  const handleToggleCamera = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) videoTrack.enabled = isCameraOff;
    }
    dispatch(toggleLocalCamera());
  };

  const handleRaiseHand = () => {
    const newRaised = !isHandRaised;
    setIsHandRaised(newRaised);
    socketRef.current?.emit('raise-hand', { roomId, raised: newRaised });
  };

  const handleScreenShare = async () => {
    try {
      if (!isScreenSharing) {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const screenTrack = screenStream.getVideoTracks()[0];
        // Replace video track in all peer connections
        Object.values(peerConnectionsRef.current).forEach(pc => {
          const sender = pc.getSenders().find(s => s.track?.kind === 'video');
          if (sender) sender.replaceTrack(screenTrack);
        });
        screenTrack.onended = () => handleScreenShare(); // Revert when share ends
      } else {
        // Revert to camera track
        const cameraTrack = localStreamRef.current?.getVideoTracks()[0];
        Object.values(peerConnectionsRef.current).forEach(pc => {
          const sender = pc.getSenders().find(s => s.track?.kind === 'video');
          if (sender && cameraTrack) sender.replaceTrack(cameraTrack);
        });
      }
      setIsScreenSharing(!isScreenSharing);
      socketRef.current?.emit('toggle-screen-share', { roomId, sharing: !isScreenSharing });
    } catch (err) {
      console.error('Screen share error:', err);
    }
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    socketRef.current?.emit('chat-message', { roomId, message: chatInput });
    setChatInput('');
  };

  const handleLeave = async () => {
    if (liveClassId) {
      try { await api.post(`/liveclasses/${liveClassId}/leave`); } catch (_) {}
    }
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#080b13] text-[#f8fafc] font-sans flex flex-col">
      {/* Top Bar */}
      <div className="glass-panel px-6 py-3 flex justify-between items-center border-b border-gray-900">
        <div className="flex items-center space-x-3">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping"></span>
          <span className="text-sm font-bold text-gray-200">{classInfo?.title || 'Live Class'}</span>
          <span className="text-[10px] text-gray-500">Room: {roomId}</span>
        </div>
        <div className="flex items-center space-x-3 text-xs text-gray-400">
          <span className={`font-bold ${connectionStatus === 'connected' ? 'text-emerald-400' : connectionStatus === 'error' ? 'text-red-400' : 'text-amber-400'}`}>
            ● {connectionStatus}
          </span>
          <span>👥 {peers.length + 1} in room</span>
          <button onClick={handleLeave} className="px-4 py-1.5 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 hover:bg-red-500/20 transition-colors font-bold">
            Leave Class
          </button>
        </div>
      </div>

      {/* Main Layout: Video Grid + Chat sidebar */}
      <div className="flex flex-1 overflow-hidden">
        {/* Video Grid */}
        <div className="flex-1 p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 overflow-auto content-start">
          {/* Local Video Tile */}
          <div className={`relative rounded-2xl overflow-hidden bg-slate-900 border aspect-video ${activeSpeaker === socketRef.current?.id ? 'active-speaker-ring border-2' : 'border-gray-800'}`}>
            <video ref={localVideoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
            <div className="absolute bottom-3 left-3 flex items-center space-x-2">
              <span className="bg-[#0b0f19]/80 text-xs font-semibold px-2 py-1 rounded-lg text-amber-400">{user?.name} (You)</span>
              {isMuted && <span className="bg-red-500/80 text-white text-[10px] px-1.5 py-0.5 rounded">Muted</span>}
              {isHandRaised && <span className="text-base">✋</span>}
            </div>
          </div>

          {/* Remote Video Tiles */}
          {peers.map((peer) => (
            <div key={peer.socketId} className={`relative rounded-2xl overflow-hidden bg-slate-900 border aspect-video ${activeSpeaker === peer.socketId ? 'active-speaker-ring border-2' : 'border-gray-800'}`}>
              <video
                autoPlay playsInline
                className="w-full h-full object-cover"
                ref={(el) => { remoteVideoRefs.current[peer.socketId] = el; }}
              />
              <div className="absolute bottom-3 left-3 flex items-center space-x-2">
                <span className="bg-[#0b0f19]/80 text-xs font-semibold px-2 py-1 rounded-lg text-gray-200">{peer.name}</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded ${peer.role === 'instructor' ? 'bg-amber-500/80 text-black' : 'bg-gray-700 text-gray-300'}`}>{peer.role}</span>
                {handsRaised[peer.socketId] && <span className="text-base">✋</span>}
              </div>
            </div>
          ))}
        </div>

        {/* Chat Sidebar */}
        <div className="w-72 bg-[#090d16] border-l border-gray-900 flex flex-col">
          <div className="px-4 py-3 border-b border-gray-900 font-bold text-sm text-gray-300">Classroom Chat</div>
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            {chatMessages.map((msg, i) => (
              <div key={i} className="space-y-1">
                <div className="flex items-center space-x-2 text-[10px]">
                  <span className={`font-bold ${msg.role === 'instructor' ? 'text-amber-400' : 'text-gray-400'}`}>{msg.name}</span>
                  <span className="text-gray-600">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <p className="text-xs text-gray-300 bg-gray-900/60 rounded-xl px-3 py-2 leading-relaxed">{msg.message}</p>
              </div>
            ))}
          </div>
          <form onSubmit={handleSendChat} className="px-4 py-3 border-t border-gray-900 flex space-x-2">
            <input
              type="text"
              placeholder="Type a message..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              className="flex-1 bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-amber-500 transition-colors"
            />
            <button type="submit" className="px-3 py-2 bg-amber-500 rounded-xl text-black font-bold text-xs hover:bg-amber-400 transition-colors">→</button>
          </form>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="glass-panel px-8 py-4 flex justify-center items-center space-x-4 border-t border-gray-900">
        <button onClick={handleToggleMute}
          className={`w-12 h-12 rounded-2xl border flex items-center justify-center text-lg transition-all ${isMuted ? 'bg-red-500/20 border-red-500/30 text-red-400' : 'bg-gray-900 border-gray-800 text-gray-300 hover:text-white'}`}
          title={isMuted ? 'Unmute' : 'Mute'}
        >
          {isMuted ? '🔇' : '🎙️'}
        </button>
        <button onClick={handleToggleCamera}
          className={`w-12 h-12 rounded-2xl border flex items-center justify-center text-lg transition-all ${isCameraOff ? 'bg-red-500/20 border-red-500/30 text-red-400' : 'bg-gray-900 border-gray-800 text-gray-300 hover:text-white'}`}
          title={isCameraOff ? 'Turn On Camera' : 'Turn Off Camera'}
        >
          {isCameraOff ? '🚫' : '📹'}
        </button>
        <button onClick={handleScreenShare}
          className={`w-12 h-12 rounded-2xl border flex items-center justify-center text-lg transition-all ${isScreenSharing ? 'bg-blue-500/20 border-blue-500/30 text-blue-400' : 'bg-gray-900 border-gray-800 text-gray-300 hover:text-white'}`}
          title="Share Screen"
        >
          🖥️
        </button>
        <button onClick={handleRaiseHand}
          className={`w-12 h-12 rounded-2xl border flex items-center justify-center text-lg transition-all ${isHandRaised ? 'bg-amber-500/20 border-amber-500/30 text-amber-400' : 'bg-gray-900 border-gray-800 text-gray-300 hover:text-white'}`}
          title="Raise / Lower Hand"
        >
          ✋
        </button>
        <button onClick={handleLeave}
          className="px-6 h-12 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-bold hover:bg-red-500/20 transition-all"
        >
          End Session
        </button>
      </div>
    </div>
  );
};

export default LiveClassRoom;
