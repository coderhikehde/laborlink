const express = require('express');
const router = express.Router();
const Advance = require('../models/Advance');
const Wages = require('../models/Wages');
const Worker = require('../models/Worker');
const { sendSMS } = require('../utils/smsService');

// ─── Helper: Eligibility Check ────────────────────────────
async function getEligibility(workerId) {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  // Total earned this month
  const wages = await Wages.find({
    workerId,
    date: {
      $gte: startOfMonth.toISOString().slice(0, 10),
      $lte: endOfMonth.toISOString().slice(0, 10),
    },
    paymentStatus: { $in: ['pending', 'paid'] },
  });
  const totalEarned = wages.reduce((sum, w) => sum + (w.netPay || 0), 0);

  // Existing pending advances
  const advances = await Advance.find({
    workerId,
    status: 'pending_deduction',
  });
  const existingAdvance = advances.reduce((sum, a) => sum + (a.amount || 0), 0);

  const maxAllowed = Math.floor(totalEarned * 0.5) - existingAdvance;

  return {
    totalEarned,
    existingAdvance,
    maxAllowed: Math.max(0, maxAllowed),
    canRequest: maxAllowed > 0,
  };
}

// ─── GET /api/advance/:workerId/eligible ──────────────────
router.get('/:workerId/eligible', async (req, res) => {
  try {
    const eligibility = await getEligibility(req.params.workerId);
    res.json({ success: true, ...eligibility });
  } catch (err) {
    console.error('❌ Eligibility check error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── POST /api/advance/request ────────────────────────────
router.post('/request', async (req, res) => {
  try {
    const { workerId, amount, requestMethod } = req.body;

    if (!workerId || !amount) {
      return res.status(400).json({ success: false, error: 'workerId and amount required' });
    }

    // Get worker
    const worker = await Worker.findOne({ workerId });
    if (!worker) {
      return res.status(404).json({ success: false, error: 'Worker not found' });
    }

    // Run eligibility check
    const eligibility = await getEligibility(workerId);

    // Check existing advance
    if (eligibility.existingAdvance > 0) {
      return res.status(400).json({
        success: false,
        message: `Pehle ka advance ₹${eligibility.existingAdvance} abhi tak pending hai`,
      });
    }

    // Check amount limit
    if (amount > eligibility.maxAllowed) {
      return res.status(400).json({
        success: false,
        message: `Maximum ₹${eligibility.maxAllowed} le sakte hain`,
      });
    }

    if (amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Amount must be greater than 0',
      });
    }

    // Generate advance ID
    const advanceId = await Advance.generateAdvanceId();

    // Check if worker has UPI ID
    const requiresCSC = !worker.upiId;

    // Generate UPI deep link
    let upiDeepLink = null;
    if (worker.upiId) {
      upiDeepLink = `upi://pay?pa=${worker.upiId}&am=${amount}&tn=LaborLink+Advance+${advanceId}&cu=INR`;
    }

    // Create advance record
    // NOTE: interest is always 0 — never accept from request body
    const advance = new Advance({
      advanceId,
      workerId,
      siteId: worker.currentSiteId || 'DEMO-SITE-001',
      contractorId: worker.contractorId || 'DEMO-CONT-001',
      amount,
      interest: 0,
      requestMethod: requestMethod || 'app',
      status: 'pending_deduction',
      upiDeepLink,
      requiresCSC,
    });

    await advance.save();

    // Send SMS
    if (requiresCSC) {
      await sendSMS(worker.phone,
        `Aapka ₹${amount} advance request mila. ` +
        `CSC agent 30 minute mein aapse contact karenge. — LaborLink`
      );
      console.log(`📋 CSC callback needed for worker ${workerId}`);
    } else {
      await sendSMS(worker.phone,
        `₹${amount} advance aapke UPI pe bheja gaya. ` +
        `Kuch minton mein aayega. ` +
        `Agle payment mein ₹${amount} kata jayega. — LaborLink`
      );
    }

    console.log(`💰 Advance ${advanceId} created for ${workerId}: ₹${amount}`);

    res.json({
      success: true,
      advanceId,
      upiDeepLink,
      requiresCSC,
      amount,
      message: requiresCSC
        ? 'CSC agent aapse contact karenge 30 minute mein'
        : `₹${amount} aapke UPI pe bheja gaya`,
    });

  } catch (err) {
    console.error('❌ Advance request error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/advance/:workerId/history ──────────────────
router.get('/:workerId/history', async (req, res) => {
  try {
    const advances = await Advance.find({ workerId: req.params.workerId })
      .sort({ createdAt: -1 });
    res.json({ success: true, advances });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
