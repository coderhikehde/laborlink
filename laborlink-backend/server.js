const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
require('dotenv').config();

const workerRoutes     = require('./routes/workerRoutes');
const authRoutes       = require('./routes/authRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const demoRoutes       = require('./routes/demoRoutes');
const testRoutes       = require('./routes/testRoutes');
const siteRoutes       = require('./routes/siteRoutes');
const cronRoutes       = require('./routes/cronRoutes');
const supervisorRoutes = require('./routes/supervisorRoutes');
const wageRoutes       = require('./routes/wageRoutes');
const { startQRCron }  = require('./cron/generateDailyQR');
const { startPaymentReminderCron } = require('./cron/paymentReminder');

const app    = express();
const server = http.createServer(app);

const io = socketIo(server, {
  cors: {
    origin: [
      process.env.FRONTEND_URL || 'http://localhost:5173',
      'http://localhost:5173'
    ],
    methods: ['GET', 'POST']
  }
});

app.set('io', io);
app.set('trust proxy', 1);
app.set('trust proxy', 1);

connectDB();

app.use(helmet({ crossOriginEmbedderPolicy: false }));
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:5173',
    'http://localhost:5173'
  ],
  credentials: true
}));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { success: false, message: 'Too many requests. Try again later.' }
});
app.use('/api/', limiter);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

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

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/workers',    workerRoutes);
app.use('/api/auth',       authRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/demo',       demoRoutes);
app.use('/api/test',       testRoutes);
app.use('/api/sites',      siteRoutes);
app.use('/api/cron',       cronRoutes);
app.use('/api/supervisor', supervisorRoutes);
app.use('/api/wages',      wageRoutes);
app.use('/api/contractor', require('./routes/contractorAuditRoutes'));
app.use('/api/ratings',   require('./routes/ratingRoutes'));
app.use('/api/sms',       require('./routes/smsRoutes'));
app.use('/api/ivr',       require('./routes/ivrRoutes'));
app.use('/api/helpline',  require('./routes/helplineRoutes'));
app.use('/api/jobs',      require('./routes/jobRoutes'));
app.use('/api/sos',       require('./routes/sosRoutes'));
app.use('/api/schemes',   require('./routes/schemeRoutes'));
app.use('/api/bocw',      require('./routes/bocwRoutes'));
app.use('/api/advance',    require('./routes/advanceRoutes'));
app.use('/api/disputes',   require('./routes/disputeRoutes'));

// ─── 404 ──────────────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.url} not found` });
});

// ─── Error ────────────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(err.status || 500).json({ success: false, message: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 LaborLink backend running on port ${PORT}`);
  console.log(`📡 Socket.io ready`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  startQRCron();
  startPaymentReminderCron(io);
});

module.exports = { app, io };

// Contractor audit routes
app.use('/api/contractor', require('./routes/contractorAuditRoutes'));
