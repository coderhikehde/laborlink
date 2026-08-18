const express = require('express');
const router = express.Router();
const { triggerSOS } = require('../services/sosService');
const SOSIncident = require('../models/SOSIncident');

// ⛔ NEVER ADD UPDATE OR DELETE ROUTES FOR SOSIncidents
// This collection is a permanent legal record

// ─── POST /api/sos/trigger ────────────────────────────────
router.post('/trigger', async (req, res) => {
  try {
    const { workerId, workerGPS, triggerMethod } = req.body;

    if (!workerId) {
      return res.status(400).json({ success: false, error: 'workerId required' });
    }

    const io = req.app.get('io');
    const result = await triggerSOS(
      workerId,
      triggerMethod || 'manual_button',
      workerGPS || null,
      io
    );

    res.json(result);

  } catch (err) {
    console.error('❌ SOS route error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/sos/log/:workerId ───────────────────────────
// READ ONLY — permanent legal record
router.get('/log/:workerId', async (req, res) => {
  try {
    const incidents = await SOSIncident.find({
      workerId: req.params.workerId,
    }).sort({ createdAt: -1 });

    res.json({ success: true, incidents });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/sos/site/:siteId ────────────────────────────
// READ ONLY — for supervisor dashboard
router.get('/site/:siteId', async (req, res) => {
  try {
    const incidents = await SOSIncident.find({
      siteId: req.params.siteId,
    }).sort({ createdAt: -1 }).limit(20);

    res.json({ success: true, incidents });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
