const express = require('express');
const router = express.Router();
const Contractor = require('../models/Contractor');
const Site = require('../models/Site');
const Worker = require('../models/Worker');
const Wages = require('../models/Wages');
const Dispute = require('../models/Dispute');
const AuditFlag = require('../models/AuditFlag');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');

// Multer setup for license upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `license-${Date.now()}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.jpg', '.jpeg', '.png'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error('Only PDF, JPG, PNG allowed'));
  },
});

// ─── POST /api/contractor/register ───────────────────────
router.post('/register', async (req, res) => {
  try {
    const { businessName, ownerName, gstin, phone, email, password } = req.body;

    const existing = await Contractor.findOne({ phone });
    if (existing) {
      return res.status(400).json({ success: false, error: 'Phone already registered' });
    }

    const count = await Contractor.countDocuments();
    const contractorId = `CONT-${Date.now()}-${String(count + 1).padStart(4, '0')}`;

    const hashedPassword = await bcrypt.hash(password, 10);

    const contractor = new Contractor({
      contractorId,
      businessName,
      ownerName,
      gstin,
      phone,
      email,
      passwordHash: hashedPassword,
      trustScore: 3.0,
      gstinVerified: false,
      isBlacklisted: false,
      jobPostingBlocked: false,
    });
    await contractor.save();

    const token = jwt.sign(
      { contractorId, phone },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({ success: true, contractorId, token, contractor: {
      contractorId, businessName, ownerName, gstin, phone, email,
      trustScore: contractor.trustScore,
    }});
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── POST /api/contractor/login ───────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { phone, email, password } = req.body;
    const contractor = await Contractor.findOne(
      phone ? { phone } : { email }
    );
    if (!contractor) {
      return res.status(404).json({ success: false, error: 'Contractor not found' });
    }

    const valid = await bcrypt.compare(password, contractor.passwordHash || '');
    if (!valid) {
      return res.status(401).json({ success: false, error: 'Wrong password' });
    }

    const token = jwt.sign(
      { contractorId: contractor.contractorId, phone },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({
      success: true,
      token,
      contractor: {
        contractorId: contractor.contractorId,
        businessName: contractor.businessName,
        ownerName: contractor.ownerName,
        trustScore: contractor.trustScore,
        gstinVerified: contractor.gstinVerified,
        jobPostingBlocked: contractor.jobPostingBlocked,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/contractor/verify-gstin/:gstin ─────────────
router.get('/verify-gstin/:gstin', async (req, res) => {
  try {
    const { gstin } = req.params;
    // REPLACE WITH REAL GSTN SANDBOX API IN PRODUCTION
    const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    const isValid = gstinRegex.test(gstin);

    if (!isValid) {
      return res.json({
        verified: false,
        message: 'Invalid GSTIN format',
      });
    }

    // Update contractor record if found
    const contractor = await Contractor.findOne({ gstin });
    if (contractor) {
      contractor.gstinVerified = true;
      contractor.gstinVerifiedAt = new Date();
      // Recalculate trust score
      contractor.trustScore = Math.min(5, (contractor.trustScore || 3) + 0.3);
      await contractor.save();
    }

    res.json({
      verified: true,
      businessName: contractor?.businessName || 'Format Valid — Sandbox',
      message: 'GSTIN format valid (Sandbox mode — replace with GSTN API)',
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── POST /api/contractor/license/upload ─────────────────
router.post('/license/upload', upload.single('license'), async (req, res) => {
  try {
    const { contractorId } = req.body;
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No file uploaded' });
    }

    const fileUrl = `/uploads/${req.file.filename}`;
    const contractor = await Contractor.findOne({ contractorId });
    if (!contractor) {
      return res.status(404).json({ success: false, error: 'Contractor not found' });
    }

    contractor.licenseFileUrl = fileUrl;
    contractor.licenseUploaded = true;
    // +0.5 for uploading even before verification
    contractor.trustScore = Math.min(5, (contractor.trustScore || 3) + 0.5);
    await contractor.save();

    res.json({
      success: true,
      fileUrl,
      message: 'License uploaded. Admin review pending.',
      newTrustScore: contractor.trustScore,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/contractor/dashboard/:contractorId ─────────
router.get('/dashboard/:contractorId', async (req, res) => {
  try {
    const contractor = await Contractor.findOne({
      contractorId: req.params.contractorId,
    });
    if (!contractor) {
      return res.status(404).json({ success: false, error: 'Contractor not found' });
    }

    const sites = await Site.find({ contractorId: req.params.contractorId, isActive: true });
    const siteIds = sites.map(s => s.siteId);

    const todayStr = new Date().toISOString().slice(0, 10);
    const tomorrowDate = new Date();
    tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
    const tomorrowStr = tomorrowDate.toISOString().slice(0, 10);

    // Today's wage bill
    const todayWages = await Wages.find({
      siteId: { $in: siteIds },
      date: { $gte: todayStr, $lt: tomorrowStr },
    });
    const todayWageBill = todayWages.reduce((s, w) => s + (w.netPay || 0), 0);

    // Open disputes
    const openDisputes = await Dispute.countDocuments({
      contractorId: req.params.contractorId,
      status: { $in: ['pending', 'supervisor_review', 'manager_review'] },
    });

    // Audit flags
    const auditFlags = await AuditFlag.find({
      contractorId: req.params.contractorId,
      resolved: { $ne: true },
    });

    // Worker count
    const assignedIds = [...new Set(sites.flatMap(s => s.assignedWorkers || []))];
    const workerCount = await Worker.countDocuments({
      workerId: { $in: assignedIds },
      isActive: true,
    });

    res.json({
      success: true,
      contractor: {
        contractorId: contractor.contractorId,
        businessName: contractor.businessName,
        ownerName: contractor.ownerName,
        trustScore: contractor.trustScore || 0,
        workerRating: contractor.workerRating || 0,
        gstinVerified: contractor.gstinVerified || false,
        licenseUploaded: contractor.licenseUploaded || false,
        jobPostingBlocked: contractor.jobPostingBlocked || false,
        isBlacklisted: contractor.isBlacklisted || false,
      },
      stats: {
        activeSites: sites.length,
        activeWorkers: workerCount,
        todayWageBill: Math.round(todayWageBill),
        openDisputes,
        auditFlagCount: auditFlags.length,
      },
      auditAlerts: auditFlags.slice(0, 3).map(f => ({
        type: f.type,
        description: f.description,
        detectedAt: f.detectedAt,
      })),
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/contractor/audit-flags/:contractorId ───────
router.get('/audit-flags/:contractorId', async (req, res) => {
  try {
    const flags = await AuditFlag.find({
      contractorId: req.params.contractorId,
    }).sort({ createdAt: -1 });

    const contractor = await Contractor.findOne({
      contractorId: req.params.contractorId,
    });

    const enriched = await Promise.all(flags.map(async (flag) => {
      const site = flag.siteId ? await Site.findOne({ siteId: flag.siteId }) : null;
      return {
        flagId:      flag._id,
        type:        flag.type,
        typeLabel:   flagTypeLabel(flag.type),
        siteId:      flag.siteId,
        siteName:    site?.name || flag.siteId || 'N/A',
        workerId:    flag.workerId,
        description: flag.description,
        detectedAt:  flag.detectedAt || flag.createdAt,
        resolved:    flag.resolved || false,
        resolvedAt:  flag.resolvedAt,
        resolution:  flag.resolution,
        resolvedBy:  flag.resolvedBy,
      };
    }));

    res.json({
      success: true,
      contractorId: req.params.contractorId,
      jobPostingBlocked: contractor?.jobPostingBlocked || false,
      jobPostingBlockedReason: contractor?.jobPostingBlockedReason || null,
      flags: enriched,
      unresolvedCount: enriched.filter(f => !f.resolved).length,
      totalCount: enriched.length,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── PUT /api/contractor/audit-flags/:flagId/resolve ─────
router.put('/audit-flags/:flagId/resolve', async (req, res) => {
  try {
    const { resolution, resolvedBy } = req.body;
    if (!resolution) {
      return res.status(400).json({ success: false, error: 'Resolution text required' });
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

    const unresolvedFlags = await AuditFlag.find({
      contractorId: flag.contractorId,
      resolved: { $ne: true },
    });

    const contractor = await Contractor.findOne({ contractorId: flag.contractorId });
    if (unresolvedFlags.length === 0 && contractor) {
      contractor.jobPostingBlocked = false;
      contractor.jobPostingBlockedReason = null;
      await contractor.save();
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
    const { runGhostWorkerAudit } = require('../cron/ghostWorkerAudit');
    const io = req.app.get('io');
    const flagsCreated = await runGhostWorkerAudit(io);
    res.json({ success: true, flagsCreated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

function flagTypeLabel(type) {
  const map = {
    zero_self_engagement:        '👻 Zero Self Engagement',
    consent_never_confirmed:     '📋 Consent Never Confirmed',
    site_zero_worker_engagement: '🏚️ Site Zero Worker Engagement',
    low_rating:                  '⭐ Low Rating',
    govt_escalation:             '🏛️ Govt Escalation',
    manual:                      '📝 Manual Flag',
  };
  return map[type] || type;
}

module.exports = router;
