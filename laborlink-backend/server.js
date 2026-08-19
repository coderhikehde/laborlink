const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
require('dotenv').config();

const app    = express();
const server = http.createServer(app);

const io = socketIo(server, {
  cors: {
    origin: (origin, cb) => {
      const allowed = !origin || origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1');
      cb(null, allowed);
    },
    methods: ['GET', 'POST']
  }
});

app.set('io', io);
app.set('trust proxy', 1);

connectDB();

app.use(helmet({ crossOriginEmbedderPolicy: false }));
app.use(cors({
  origin: (origin, cb) => {
    const allowed = !origin || origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1');
    cb(null, allowed);
  },
  credentials: true
}));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  message: { success: false, message: 'Too many requests. Try again later.' }
});
app.use('/api/', limiter);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));
app.use('/uploads', express.static('uploads'));

// ─── Health Check ─────────────────────────────────────────
app.get('/api/ping', async (req, res) => {
  const mongoose = require('mongoose');
  res.json({
    status: 'ok',
    timestamp: new Date(),
    uptime: Math.floor(process.uptime()) + ' seconds',
    environment: process.env.NODE_ENV || 'development',
    dbConnected: mongoose.connection.readyState === 1
  });
});

// ─── Socket.io ───────────────────────────────────────────
io.on('connection', (socket) => {
  console.log(`✅ Socket connected: ${socket.id}`);
  socket.on('join-site', (siteId) => {
    socket.join(siteId);
    console.log(`Socket ${socket.id} joined site room: ${siteId}`);
  });
  socket.on('disconnect', () => {
    console.log(`❌ Socket disconnected: ${socket.id}`);
  });
});

// ─── ALL ROUTES (must be before 404 handler) ─────────────
app.use('/api/workers',     require('./routes/workerRoutes'));
app.use('/api/auth',        require('./routes/authRoutes'));
app.use('/api/attendance',  require('./routes/attendanceRoutes'));
app.use('/api/demo',        require('./routes/demoRoutes'));
app.use('/api/test',        require('./routes/testRoutes'));
app.use('/api/sites',       require('./routes/siteRoutes'));
app.use('/api/cron',        require('./routes/cronRoutes'));
app.use('/api/supervisor',  require('./routes/supervisorRoutes'));
app.use('/api/wages',       require('./routes/wageRoutes'));
app.use('/api/ratings',     require('./routes/ratingRoutes'));
app.use('/api/sms',         require('./routes/smsRoutes'));
app.use('/api/ivr',         require('./routes/ivrRoutes'));
app.use('/api/helpline',    require('./routes/helplineRoutes'));
app.use('/api/jobs',        require('./routes/jobRoutes'));
app.use('/api/sos',         require('./routes/sosRoutes'));
app.use('/api/schemes',     require('./routes/schemeRoutes'));
app.use('/api/bocw',        require('./routes/bocwRoutes'));
app.use('/api/advance',     require('./routes/advanceRoutes'));
app.use('/api/disputes',    require('./routes/disputeRoutes'));
app.use('/api/payments',    require('./routes/paymentRoutes'));
app.use('/api/contractor',  require('./routes/contractorRoutes'));
app.use('/api/govt',        require('./routes/govtRoutes'));

app.use('/api/audit',       require('./routes/contractorAuditRoutes'));

app.use('/api/audit',       require('./routes/contractorAuditRoutes'));

// ─── Crons ────────────────────────────────────────────────
const { startQRCron }             = require('./cron/generateDailyQR');
const { startPaymentReminderCron } = require('./cron/paymentReminder');
const { startGhostWorkerAuditCron } = require('./cron/ghostWorkerAudit');
const { startDisputeEscalationCron } = require('./cron/disputeEscalation');

// ─── 404 ─────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.url} not found` });
});

// ─── Error Handler ────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(err.status || 500).json({ success: false, message: err.message || 'Internal server error' });
});

// ─── Start Server ─────────────────────────────────────────
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 LaborLink backend running on port ${PORT}`);
  console.log(`📡 Socket.io ready`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  startQRCron();
  startPaymentReminderCron(io);
  startGhostWorkerAuditCron(io);
  startDisputeEscalationCron();
});

module.exports = { app, io };
