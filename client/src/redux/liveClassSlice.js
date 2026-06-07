import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  activeRoom: null,
  peers: [], // Array of { socketId, userId, name, role }
  handsRaised: {}, // Map of socketId -> boolean
  screenSharers: {}, // Map of socketId -> boolean
  activeSpeaker: null, // socketId of active speaker
  chatMessages: [], // Array of { socketId, name, role, message, timestamp }
  isMuted: false,
  isCameraOff: false,
};

const liveClassSlice = createSlice({
  name: 'liveClass',
  initialState,
  reducers: {
    setActiveRoom: (state, action) => {
      state.activeRoom = action.payload;
    },
    setPeersList: (state, action) => {
      state.peers = action.payload;
    },
    addPeer: (state, action) => {
      const peer = action.payload;
      const exists = state.peers.find(p => p.socketId === peer.socketId);
      if (!exists) {
        state.peers.push(peer);
      }
    },
    removePeer: (state, action) => {
      const socketId = action.payload;
      state.peers = state.peers.filter(p => p.socketId !== socketId);
      delete state.handsRaised[socketId];
      delete state.screenSharers[socketId];
      if (state.activeSpeaker === socketId) {
        state.activeSpeaker = null;
      }
    },
    setHandRaised: (state, action) => {
      const { socketId, raised } = action.payload;
      state.handsRaised[socketId] = raised;
    },
    setScreenSharing: (state, action) => {
      const { socketId, sharing } = action.payload;
      state.screenSharers[socketId] = sharing;
    },
    setActiveSpeaker: (state, action) => {
      state.activeSpeaker = action.payload;
    },
    addChatMessage: (state, action) => {
      state.chatMessages.push(action.payload);
    },
    toggleLocalMute: (state) => {
      state.isMuted = !state.isMuted;
    },
    toggleLocalCamera: (state) => {
      state.isCameraOff = !state.isCameraOff;
    },
    clearLiveClassSession: (state) => {
      return initialState;
    }
  }
});

export const {
  setActiveRoom,
  setPeersList,
  addPeer,
  removePeer,
  setHandRaised,
  setScreenSharing,
  setActiveSpeaker,
  addChatMessage,
  toggleLocalMute,
  toggleLocalCamera,
  clearLiveClassSession
} = liveClassSlice.actions;

export default liveClassSlice.reducer;
