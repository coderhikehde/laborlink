const express = require('express');
const router = express.Router();
const Worker = require('../models/Worker');
const { sendSMS } = require('../utils/smsService');

// Simple in-memory callback queue (replace with DB in production)
const callbackQueue = [];

// ─── POST /api/helpline/callback-request ─────────────────
router.post('/callback-request', async (req, res) => {
  try {
    const { workerId, phone, language } = req.body;

    const worker = await Worker.findOne({
      $or: [
        { workerId },
        { phone: phone?.replace('+91', '') },
      ],
    });

    const request = {
      workerId: worker?.workerId || workerId,
      workerName: worker?.name || 'Unknown',
      phone: worker?.phone || phone,
      language: language || 'hindi',
      requestedAt: new Date(),
      status: 'pending',
    };

    callbackQueue.push(request);

    console.log(`📞 Callback request from ${request.workerName} (${request.phone})`);

    if (worker?.phone) {
      await sendSMS(worker.phone,
        '30 minute mein callback milegi. — LaborLink'
      );
    }

    res.json({
      success: true,
      message: '30 minute mein callback milegi',
      queuePosition: callbackQueue.length,
    });

  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/helpline/callback-queue ────────────────────
router.get('/callback-queue', async (req, res) => {
  try {
    const pending = callbackQueue.filter(r => r.status === 'pending');
    res.json({ success: true, queue: pending, total: pending.length });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── POST /api/helpline/callback-done ────────────────────
router.post('/callback-done', async (req, res) => {
  try {
    const { phone } = req.body;
    const idx = callbackQueue.findIndex(r => r.phone === phone);
    if (idx !== -1) {
      callbackQueue[idx].status = 'completed';
      callbackQueue[idx].completedAt = new Date();
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
