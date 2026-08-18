const express = require('express');
const router = express.Router();
const AuditFlag = require('../models/AuditFlag');
const Contractor = require('../models/Contractor');
const Site = require('../models/Site');
const { sendSMS } = require('../utils/smsService');
const { runGhostWorkerAudit } = require('../cron/ghostWorkerAudit');

function flagTypeLabel(type) {
  const map = {
    zero_self_engagement:        '👻 Zero Self Engagement',
    consent_never_confirmed:     '📋 Consent Never Confirmed',
    site_zero_worker_engagement: '🏚️ Site Zero Worker Engagement',
    low_rating:                  '⭐ Low Rating',
    govt_escalation:             '🏛️ Govt Escalation',
    cell_tower_anomaly:          '📡 Cell Tower Anomaly',
  };
  return map[type] || type;
}

// ─── GET /api/contractor/audit-flags/:contractorId ────────
router.get('/audit-flags/:contractorId', async (req, res) => {
  try {
    const flags = await AuditFlag.find({
      contractorId: req.params.contractorId,
    }).sort({ createdAt: -1 });

    const contractor = await Contractor.findOne({
      contractorId: req.params.contractorId,
    });

    const enriched = await Promise.all(flags.map(async (flag) => {
      const site = await Site.findOne({ siteId: flag.siteId });
      return {
        flagId:      flag._id,
        type:        flag.type,
        typeLabel:   flagTypeLabel(flag.type),
        siteId:      flag.siteId,
        siteName:    site?.name || flag.siteId,
        workerId:    flag.workerId,
        description: flag.description,
        detectedAt:  flag.detectedAt || flag.createdAt,
        resolved:    flag.resolved || false,
        resolvedAt:  flag.resolvedAt,
        resolution:  flag.resolution,
        resolvedBy:  flag.resolvedBy,
      };
    }));

    const unresolvedCount = enriched.filter(f => !f.resolved).length;

    res.json({
      success: true,
      contractorId: req.params.contractorId,
      jobPostingBlocked: contractor?.jobPostingBlocked || false,
      jobPostingBlockedReason: contractor?.jobPostingBlockedReason || null,
      flags: enriched,
      unresolvedCount,
      totalCount: enriched.length,
    });

  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── PUT /api/contractor/audit-flags/:flagId/resolve ──────
router.put('/audit-flags/:flagId/resolve', async (req, res) => {
  try {
    const { resolution, resolvedBy } = req.body;

    if (!resolution) {
      return res.status(400).json({
        success: false,
        error: 'Resolution text required',
      });
    }

    const flag = await AuditFlag.findById(req.params.flagId);
    if (!flag) {
      return res.status(404).json({ success: false, error: 'Flag not found' });
    }

    flag.resolved   = true;
    flag.resolvedAt = new Date();
    flag.resolution = resolution;
    flag.resolvedBy = resolvedBy || 'admin';
    await flag.save();

    console.log(`✅ AuditFlag resolved: ${flag.type} for ${flag.contractorId}`);

    // Check remaining unresolved flags
    const unresolvedFlags = await AuditFlag.find({
      contractorId: flag.contractorId,
      resolved: { $ne: true },
    });

    const contractor = await Contractor.findOne({
      contractorId: flag.contractorId,
    });

    if (unresolvedFlags.length === 0 && contractor) {
      contractor.jobPostingBlocked = false;
      contractor.jobPostingBlockedReason = null;
      await contractor.save();

      if (contractor.phone) {
        await sendSMS(contractor.phone,
          'Audit flag resolve ho gaya. ' +
          'Ab aap jobs post kar sakte hain. — LaborLink'
        );
      }
      console.log(`✅ Contractor ${flag.contractorId} unblocked`);
    }

    res.json({
      success: true,
      flag,
      contractorUnblocked: unresolvedFlags.length === 0,
      remainingFlags: unresolvedFlags.length,
    });

  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── POST /api/contractor/ghost-audit ────────────────────
router.post('/ghost-audit', async (req, res) => {
  try {
    const io = req.app.get('io');
    const flagsCreated = await runGhostWorkerAudit(io);
    res.json({ success: true, flagsCreated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/contractor/all-flags ───────────────────────
router.get('/all-flags', async (req, res) => {
  try {
    const flags = await AuditFlag.find()
      .sort({ createdAt: -1 })
      .limit(50);

    const enriched = await Promise.all(flags.map(async (flag) => {
      const site = await Site.findOne({ siteId: flag.siteId });
      return {
        flagId:       flag._id,
        type:         flag.type,
        typeLabel:    flagTypeLabel(flag.type),
        contractorId: flag.contractorId,
        siteId:       flag.siteId,
        siteName:     site?.name || flag.siteId,
        workerId:     flag.workerId,
        description:  flag.description,
        detectedAt:   flag.detectedAt || flag.createdAt,
        resolved:     flag.resolved || false,
      };
    }));

    res.json({ success: true, flags: enriched });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
