require('dotenv').config();
const express = require('express');
const http = require('http');
const cookieParser = require('cookie-parser');
const connectDB = require('./config/db');
const logger = require('./config/logger');
const setupSecurity = require('./middleware/security');
const { errorHandler } = require('./middleware/errorHandler');

// Initialize database
connectDB();

// Start background queue workers
require('./workers/worker');

const app = express();

// Standard Request Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Dynamic Security Middlewares
setupSecurity(app);

// Simple Request Logging Middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.originalUrl} - IP: ${req.ip}`);
  next();
});

// Import REST Routes (To be completed in following phases)
app.use('/api/auth', require('./routes/auth'));
app.use('/api/courses', require('./routes/courses'));
app.use('/api/enrollments', require('./routes/enrollments'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/quizzes', require('./routes/quizzes'));
app.use('/api/assignments', require('./routes/assignments'));
app.use('/api/liveclasses', require('./routes/liveclasses'));
app.use('/api/certificates', require('./routes/certificates'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/admin', require('./routes/admin'));

// Base Health Check
app.get('/health', (req, res) => {
  res.status(200).json({ success: true, status: 'healthy', timestamp: new Date() });
});

// Global Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);

// Bind Socket.io (Signal LiveClasses, to be detailed in Phase 7)
const io = require('socket.io')(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  }
});

// Keep socket reference accessible inside routes
app.set('io', io);

// Complete WebRTC & Socket.io Signaling Protocol
io.on('connection', (socket) => {
  logger.info(`New client socket connection established: ${socket.id}`);

  // Event 1: User joins classroom room
  socket.on('join-room', ({ roomId, userId, name, role }) => {
    socket.join(roomId);
    socket.roomId = roomId;
    socket.userId = userId;
    socket.userName = name;
    socket.userRole = role;

    logger.info(`Classroom connection: User '${name}' (${role}) joined Room '${roomId}' - Socket: ${socket.id}`);

    // Notify other participants in the room about the new joiner
    socket.to(roomId).emit('user-joined', {
      socketId: socket.id,
      userId,
      name,
      role
    });

    // Send a list of all active peer sockets in this room back to the joiner
    const clientsInRoom = io.sockets.adapter.rooms.get(roomId);
    const peerList = [];
    if (clientsInRoom) {
      clientsInRoom.forEach((clientSocketId) => {
        if (clientSocketId !== socket.id) {
          const clientSocket = io.sockets.sockets.get(clientSocketId);
          if (clientSocket) {
            peerList.push({
              socketId: clientSocketId,
              userId: clientSocket.userId,
              name: clientSocket.userName,
              role: clientSocket.userRole
            });
          }
        }
      });
    }

    socket.emit('all-peers', peerList);
  });

  // Event 2: Relay SDP Offer to target peer
  socket.on('offer', ({ targetSocketId, sdp }) => {
    io.to(targetSocketId).emit('offer', {
      senderSocketId: socket.id,
      sdp
    });
  });

  // Event 3: Relay SDP Answer to target peer
  socket.on('answer', ({ targetSocketId, sdp }) => {
    io.to(targetSocketId).emit('answer', {
      senderSocketId: socket.id,
      sdp
    });
  });

  // Event 4: Relay ICE Candidates
  socket.on('ice-candidate', ({ targetSocketId, candidate }) => {
    io.to(targetSocketId).emit('ice-candidate', {
      senderSocketId: socket.id,
      candidate
    });
  });

  // Event 5: Classroom raise-hand broadcast
  socket.on('raise-hand', ({ roomId, raised }) => {
    io.to(roomId).emit('raise-hand', {
      socketId: socket.id,
      name: socket.userName,
      raised
    });
  });

  // Event 6: Classroom screen-share state broadcast
  socket.on('toggle-screen-share', ({ roomId, sharing }) => {
    io.to(roomId).emit('toggle-screen-share', {
      socketId: socket.id,
      name: socket.userName,
      sharing
    });
  });

  // Event 7: Active speaker identification broadcast
  socket.on('active-speaker', ({ roomId, active }) => {
    io.to(roomId).emit('active-speaker', {
      socketId: socket.id,
      name: socket.userName,
      active
    });
  });

  // Event 8: Classroom instant chat message broadcast
  socket.on('chat-message', ({ roomId, message }) => {
    io.to(roomId).emit('chat-message', {
      socketId: socket.id,
      name: socket.userName,
      role: socket.userRole,
      message,
      timestamp: new Date()
    });
  });

  // Event 9: Handle connection teardown and cleanup
  socket.on('disconnect', () => {
    const { roomId, userName } = socket;
    logger.info(`Client socket disconnected: ${socket.id} (User: ${userName || 'Unknown'})`);

    if (roomId) {
      // Notify other peers in room about exit
      socket.to(roomId).emit('user-left', {
        socketId: socket.id,
        name: userName
      });
    }
  });
});

// Start Server
let serverInstance;
if (process.env.NODE_ENV !== 'test') {
  serverInstance = server.listen(PORT, () => {
    logger.info(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
  });
}


// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  logger.error('Unhandled Promise Rejection: %O', err);
  // Close server & exit process
  serverInstance.close(() => process.exit(1));
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception: %O', err);
  process.exit(1);
});

module.exports = { app, server: serverInstance };
