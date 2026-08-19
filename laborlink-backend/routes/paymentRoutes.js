const express = require('express');
const router = express.Router();
const Wages = require('../models/Wages');
const Worker = require('../models/Worker');
const { sendSMS } = require('../utils/smsService');

// ─── GET /api/payments/today/:siteId ─────────────────────
router.get('/today/:siteId', async (req, res) => {
  try {
    const todayStr = new Date().toISOString().slice(0, 10);
    const tomorrowDate = new Date();
    tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
    const tomorrowStr = tomorrowDate.toISOString().slice(0, 10);

    const wages = await Wages.find({
      siteId: req.params.siteId,
      date: { $gte: todayStr, $lt: tomorrowStr },
      paymentStatus: 'pending',
    });

    const enriched = await Promise.all(wages.map(async (w) => {
      const worker = await Worker.findOne({ workerId: w.workerId });
      return {
        receiptId:    w.receiptId,
        workerId:     w.workerId,
        workerName:   worker?.name || 'Unknown',
        workerUPI:    worker?.upiId || null,
        workerPhone:  worker?.phone ? 'XXXXXX' + worker.phone.slice(-4) : null,
        hoursWorked:  w.hoursWorked,
        netPay:       w.netPay,
        paymentStatus: w.paymentStatus,
        date:         w.date,
      };
    }));

    const totalDue = enriched.reduce((sum, w) => sum + w.netPay, 0);

    res.json({
      success: true,
      siteId: req.params.siteId,
      date: todayStr,
      payments: enriched,
      totalDue,
      count: enriched.length,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── POST /api/payments/pay ───────────────────────────────
router.post('/pay', async (req, res) => {
  try {
    const { wageReceiptId, workerId, amount } = req.body;

    const wage = await Wages.findOne({ receiptId: wageReceiptId });
    if (!wage) {
      return res.status(404).json({ success: false, error: 'Receipt not found' });
    }

    wage.paymentStatus = 'paid';
    wage.paidAt = new Date();
    await wage.save();

    const worker = await Worker.findOne({ workerId });

    // SMS to worker
    await sendSMS(
      worker?.phone,
      `₹${amount} aapke account mein aa gaya. Paychit: ${wageReceiptId} — LaborLink`
    );

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.emit('payment:confirmed', { workerId, amount, receiptId: wageReceiptId });
    }

    // UPI deep link
    const upiDeepLink = worker?.upiId
      ? `upi://pay?pa=${worker.upiId}&am=${amount}&tn=LaborLink ${wageReceiptId}&cu=INR`
      : null;

    res.json({
      success: true,
      message: 'Payment marked as paid',
      upiDeepLink,
      receiptId: wageReceiptId,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── POST /api/payments/hold ──────────────────────────────
router.post('/hold', async (req, res) => {
  try {
    const { wageReceiptId, workerId, holdReason } = req.body;

    const wage = await Wages.findOne({ receiptId: wageReceiptId });
    if (!wage) {
      return res.status(404).json({ success: false, error: 'Receipt not found' });
    }

    wage.paymentStatus = 'held';
    wage.holdReason = holdReason;
    await wage.save();

    const worker = await Worker.findOne({ workerId });
    await sendSMS(
      worker?.phone,
      `Aapka payment ${holdReason} ki wajah se hold hua. Kal subah tak milega. — LaborLink`
    );

    res.json({ success: true, message: 'Payment held', holdReason });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/payments/invoice/:siteId/:date ─────────────
router.get('/invoice/:siteId/:date', async (req, res) => {
  try {
    const date = new Date(req.params.date + 'T00:00:00.000Z');
    const nextDay = new Date(date);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);

    const dateStr    = date.toISOString().slice(0, 10);
    const nextDayStr = nextDay.toISOString().slice(0, 10);

    const wages = await Wages.find({
      siteId: req.params.siteId,
      date: { $gte: dateStr, $lt: nextDayStr },
      paymentStatus: 'paid',
    });

    const enriched = await Promise.all(wages.map(async (w) => {
      const worker = await Worker.findOne({ workerId: w.workerId });
      return {
        workerName: worker?.name || 'Unknown',
        skill:      worker?.skills?.[0] || 'General',
        hoursWorked: w.hoursWorked,
        netPay:     w.netPay,
      };
    }));

    const subtotal = enriched.reduce((s, w) => s + w.netPay, 0);
    const cgst = subtotal * 0.09;
    const sgst = subtotal * 0.09;
    const total = subtotal + cgst + sgst;

    res.json({
      success: true,
      invoiceData: {
        siteId: req.params.siteId,
        date: req.params.date,
        workers: enriched,
        subtotal: Math.round(subtotal),
        cgst: Math.round(cgst),
        sgst: Math.round(sgst),
        total: Math.round(total),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
