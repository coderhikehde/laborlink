const express = require('express');
const router = express.Router();
const Worker = require('../models/Worker');
const { sendSMS } = require('../utils/smsService');
const schemeRules = require('../utils/schemeRules');
const { runSchemeMatchingForAll } = require('../services/schemeMatchingService');

// ─── GET /api/schemes/eligible/:workerId ─────────────────
router.get('/eligible/:workerId', async (req, res) => {
  try {
    const worker = await Worker.findOne({ workerId: req.params.workerId });
    if (!worker) {
      return res.status(404).json({ success: false, error: 'Worker not found' });
    }

    const results = schemeRules.map(rule => ({
      schemeId: rule.id,
      name: rule.name,
      eligible: rule.check(worker),
      whatYouGet: rule.whatYouGet,
      nextStep: rule.nextStep,
      reason: rule.reason,
      alreadyNudged: (worker.schemeNudgeHistory || []).some(h => h.schemeId === rule.id),
    }));

    const eligibleCount = results.filter(r => r.eligible).length;

    res.json({
      success: true,
      workerId: worker.workerId,
      workerName: worker.name,
      eligibleCount,
      schemes: results,
    });

  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── POST /api/schemes/optout/:workerId ──────────────────
router.post('/optout/:workerId', async (req, res) => {
  try {
    const worker = await Worker.findOne({ workerId: req.params.workerId });
    if (!worker) {
      return res.status(404).json({ success: false, error: 'Worker not found' });
    }

    worker.schemeNudgeOptOut = true;
    await worker.save();

    await sendSMS(worker.phone, 'SMS nudges band kar diye. — LaborLink');

    res.json({ success: true, message: 'Opted out successfully' });

  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── POST /api/schemes/run-check ─────────────────────────
router.post('/run-check', async (req, res) => {
  try {
    const nudgedCount = await runSchemeMatchingForAll();
    res.json({ success: true, nudgedCount });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
