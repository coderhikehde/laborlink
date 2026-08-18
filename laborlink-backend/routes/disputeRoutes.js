const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const Dispute = require('../models/Dispute');
const Wages = require('../models/Wages');
const Worker = require('../models/Worker');
const Site = require('../models/Site');
const { sendSMS } = require('../utils/smsService');
const { autoReviewDispute } = require('../services/disputeService');

// ─── Helper ──────────────────────────────────────────────
function sha256(str) {
  return crypto.createHash('sha256').update(str).digest('hex');
}

function reasonToHindi(reason) {
  const map = {
    wrong_amount:         'Amount galat hai',
    payment_not_received: 'Payment nahi mili',
    wrong_deduction:      'Deduction galat tha',
    overtime_missing:     'Overtime nahi mila',
    night_bonus_missing:  'Raat ka bonus nahi mila',
    other:                'Anya kaaran',
  };
  return map[reason] || reason;
}

// ─── POST /api/disputes/create ────────────────────────────
router.post('/create', async (req, res) => {
  try {
    const { receiptId, workerId, reason, anonymous, voiceNoteUrl } = req.body;

    // Validate receipt exists and belongs to worker
    const receipt = await Wages.findOne({ receiptId });
    if (!receipt) {
      return res.status(404).json({ success: false, error: 'Receipt not found' });
    }
    if (receipt.workerId !== workerId) {
      return res.status(403).json({ success: false, error: 'Receipt does not belong to this worker' });
    }

    // Get worker details
    const worker = await Worker.findOne({ workerId });
    if (!worker) {
      return res.status(404).json({ success: false, error: 'Worker not found' });
    }

    // Get site details
    const site = await Site.findOne({ siteId: receipt.siteId });
    const stateCode = worker.state ? worker.state.slice(0, 2).toUpperCase() : 'KA';

    // Generate disputeId
    const disputeId = await Dispute.generateDisputeId(stateCode);

    // Generate workerHash for anonymous disputes
    // NOTE: workerHash is shared with contractors. workerId is stored internally only.
    const workerHash = sha256(workerId + receiptId);

    // Create dispute
    const dispute = new Dispute({
      disputeId,
      workerId: workerId,          // internal use only
      workerHash,                  // shared with contractors
      anonymous: anonymous || false,
      receiptId,
      siteId: receipt.siteId,
      contractorId: receipt.contractorId,
      stateCode,
      reason,
      voiceNoteUrl: voiceNoteUrl || null,
      status: 'pending_auto_review',
      disputedAmount: receipt.netPay,
      currentDeadline: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours
      escalationHistory: [{
        level: 'filed',
        startedAt: new Date(),
      }],
    });

    await dispute.save();

    // SMS to worker
    const workerMsg =
      `Vivad darj ho gaya. Reference: ${disputeId}. ` +
      `2 ghante mein system jaanch karega. ` +
      `Status jaanne ke liye SMS karein: STATUS ${disputeId} 56767 pe. — LaborLink`;
    await sendSMS(worker.phone, workerMsg);

    // Schedule auto-review in 2 hours
    // For demo: also expose a manual trigger
    setTimeout(() => autoReviewDispute(disputeId), 2 * 60 * 60 * 1000);
    console.log(`📋 Dispute ${disputeId} filed. Auto-review scheduled in 2 hours.`);

    res.json({ success: true, disputeId });

  } catch (err) {
    console.error('❌ Dispute create error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/disputes/:disputeId ────────────────────────
router.get('/:disputeId', async (req, res) => {
  try {
    const dispute = await Dispute.findOne({ disputeId: req.params.disputeId });
    if (!dispute) return res.status(404).json({ success: false, error: 'Dispute not found' });

    const now = Date.now();
    const timeRemaining = dispute.currentDeadline
      ? Math.max(0, Math.round((dispute.currentDeadline - now) / 60000))
      : null;

    res.json({ success: true, dispute, timeRemaining });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/disputes/worker/:workerId ──────────────────
router.get('/worker/:workerId', async (req, res) => {
  try {
    const disputes = await Dispute.find({ workerId: req.params.workerId })
      .sort({ createdAt: -1 });
    res.json({ success: true, disputes });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/disputes/site/:siteId ──────────────────────
router.get('/site/:siteId', async (req, res) => {
  try {
    const disputes = await Dispute.find({
      siteId: req.params.siteId,
      status: { $nin: ['closed', 'auto_resolved', 'supervisor_resolved'] }
    }).sort({ currentDeadline: 1 });

    const now = Date.now();
    const disputesWithTime = disputes.map(d => ({
      ...d.toObject(),
      timeRemaining: d.currentDeadline
        ? Math.max(0, Math.round((d.currentDeadline - now) / 60000))
        : null,
    }));

    res.json({ success: true, disputes: disputesWithTime });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── PUT /api/disputes/:disputeId/respond ────────────────
router.put('/:disputeId/respond', async (req, res) => {
  try {
    const { action, reason, evidence, notes } = req.body;
    const dispute = await Dispute.findOne({ disputeId: req.params.disputeId });
    if (!dispute) return res.status(404).json({ success: false, error: 'Dispute not found' });

    const worker = await Worker.findOne({ workerId: dispute.workerId });
    const now = new Date();

    if (action === 'approved') {
      dispute.status = 'supervisor_resolved';
      dispute.escalationHistory.push({
        level: 'supervisor_resolved',
        startedAt: now,
        resolvedAt: now,
        result: 'approved',
        notes: notes || '',
      });

      if (worker) {
        await sendSMS(worker.phone,
          `Aapka vivad ${dispute.disputeId} supervisor ne approve kiya. ` +
          `Payment jald milegi. — LaborLink`
        );
      }

    } else if (action === 'rejected') {
      if (!reason) {
        return res.status(400).json({ success: false, error: 'Reason required for rejection' });
      }
      dispute.escalationHistory.push({
        level: 'supervisor',
        startedAt: now,
        result: 'rejected',
        response: reason,
      });

      if (worker) {
        await sendSMS(worker.phone,
          `Aapka vivad ${dispute.disputeId} reject hua. Kaaran: ${reason}. ` +
          `Aage appeal kar sakte hain. — LaborLink`
        );
      }

    } else if (action === 'evidence_added') {
      dispute.escalationHistory.push({
        level: 'supervisor',
        startedAt: now,
        result: 'evidence_added',
        evidence: evidence || '',
      });
    }

    await dispute.save();

    // Emit socket event
    const io = req.app.get('io');
    if (io) io.emit('dispute:updated', { disputeId: dispute.disputeId, status: dispute.status });

    res.json({ success: true, dispute });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── POST /api/disputes/demo/advance-clock ───────────────
router.post('/demo/advance-clock', async (req, res) => {
  try {
    const { disputeId } = req.body;
    const dispute = await Dispute.findOne({ disputeId });
    if (!dispute) return res.status(404).json({ success: false, error: 'Dispute not found' });

    // Move deadline to 1 minute ago
    dispute.currentDeadline = new Date(Date.now() - 60000);
    await dispute.save();

    // Immediately run escalation
    const { checkDisputeEscalations } = require('../cron/disputeEscalation');
    await checkDisputeEscalations();

    res.json({ success: true, message: 'Clock advanced. Escalation triggered.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
