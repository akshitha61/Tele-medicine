// ============================================================
// server.js - Main Express Application + Socket.io Signaling
// Advanced Telemedicine System
// ============================================================

const express    = require('express');
const http       = require('http');
const { Server } = require('socket.io');
const mongoose   = require('mongoose');
const cors       = require('cors');
const morgan     = require('morgan');
require('dotenv').config();

// Optional security packages (graceful fallback if not installed yet)
let helmet, compression, rateLimit;
try { helmet      = require('helmet');            } catch(e) { helmet      = null; }
try { compression = require('compression');      } catch(e) { compression = null; }
try { rateLimit   = require('express-rate-limit');} catch(e) { rateLimit   = null; }

const app    = express();
const server = http.createServer(app);

const ALLOWED_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:5173',
  process.env.FRONTEND_URL
].filter(Boolean);

// ─── Socket.io ────────────────────────────────────────────────
const io = new Server(server, {
  cors: { origin: ALLOWED_ORIGINS, methods: ['GET', 'POST'] }
});

// ─── Security Middleware ──────────────────────────────────────
if (helmet)      app.use(helmet({ contentSecurityPolicy: false }));
if (compression) app.use(compression());

// ─── Rate Limiting ────────────────────────────────────────────
if (rateLimit) {
  app.use('/api/', rateLimit({ windowMs: 15*60*1000, max: 300, standardHeaders: true, legacyHeaders: false }));
  app.use('/api/auth/login',    rateLimit({ windowMs: 15*60*1000, max: 20 }));
  app.use('/api/auth/register', rateLimit({ windowMs: 15*60*1000, max: 20 }));
}

// ─── Core Middleware ──────────────────────────────────────────
app.use(cors({ origin: ALLOWED_ORIGINS, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

// ─── Routes ──────────────────────────────────────────────────
app.use('/api/auth',          require('./routes/auth'));
app.use('/api/appointments',  require('./routes/appointments'));
app.use('/api/prescriptions', require('./routes/prescriptions'));
app.use('/api/pharmacy',      require('./routes/pharmacy'));
app.use('/api/bloodbank',     require('./routes/bloodbank'));
app.use('/api/users',         require('./routes/users'));
app.use('/api/video',         require('./routes/video'));

// ─── Health Check ─────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Telemedicine API running', timestamp: new Date(), uptime: process.uptime() });
});

// ─── 404 Handler ──────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// ─── Global Error Handler ─────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[Error]', err.message);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// ════════════════════════════════════════════════════════════
// SOCKET.IO — WebRTC Signaling Server
// Rooms keyed by roomId so only the two participants exchange
// SDP offers/answers and ICE candidates.
// ════════════════════════════════════════════════════════════
const rooms = new Map(); // roomId -> [socketId, ...]

io.on('connection', (socket) => {
  console.log('[Socket] Connected:', socket.id);

  // Join a video room
  socket.on('join-room', ({ roomId, userId, userName, userRole }) => {
    socket.join(roomId);
    socket.data = { roomId, userId, userName, userRole };

    if (!rooms.has(roomId)) rooms.set(roomId, []);
    const participants = rooms.get(roomId);

    // Notify the other participant
    if (participants.length > 0) {
      socket.to(roomId).emit('user-joined', { socketId: socket.id, userId, userName, userRole });
    }
    participants.push(socket.id);

    socket.emit('room-joined', {
      roomId,
      participantCount: participants.length,
      isInitiator: participants.length === 1
    });
    console.log(`[Socket] ${userName} joined room ${roomId} (${participants.length} participants)`);
  });

  // WebRTC offer (caller → callee)
  socket.on('offer', ({ roomId, offer }) => {
    socket.to(roomId).emit('offer', { offer, from: socket.id, fromName: socket.data?.userName });
  });

  // WebRTC answer (callee → caller)
  socket.on('answer', ({ roomId, answer }) => {
    socket.to(roomId).emit('answer', { answer, from: socket.id });
  });

  // ICE candidate exchange
  socket.on('ice-candidate', ({ roomId, candidate }) => {
    socket.to(roomId).emit('ice-candidate', { candidate, from: socket.id });
  });

  // Real-time chat message during call
  socket.on('chat-message', ({ roomId, message, senderName, timestamp }) => {
    io.to(roomId).emit('chat-message', {
      message, senderName,
      senderId: socket.id,
      timestamp: timestamp || new Date().toISOString()
    });
  });

  // Mute / video toggle notification
  socket.on('media-state', ({ roomId, videoEnabled, audioEnabled }) => {
    socket.to(roomId).emit('peer-media-state', {
      socketId: socket.id, videoEnabled, audioEnabled,
      userName: socket.data?.userName
    });
  });

  // End call
  socket.on('end-call', ({ roomId }) => {
    socket.to(roomId).emit('call-ended', { by: socket.data?.userName });
    cleanupRoom(socket, roomId);
  });

  // Disconnection cleanup
  socket.on('disconnect', () => {
    const { roomId, userName } = socket.data || {};
    if (roomId) {
      socket.to(roomId).emit('peer-disconnected', { socketId: socket.id, userName });
      cleanupRoom(socket, roomId);
    }
    console.log('[Socket] Disconnected:', socket.id);
  });
});

function cleanupRoom(socket, roomId) {
  if (!rooms.has(roomId)) return;
  const remaining = rooms.get(roomId).filter(id => id !== socket.id);
  remaining.length === 0 ? rooms.delete(roomId) : rooms.set(roomId, remaining);
}

// ─── Start Server ─────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    server.listen(PORT, () => {
      console.log(`🚀 Server on port ${PORT} | WebRTC signaling active`);
      console.log(`📊 Environment: ${process.env.NODE_ENV}`);
    });
  })
  .catch(err => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });

module.exports = { app, io };
