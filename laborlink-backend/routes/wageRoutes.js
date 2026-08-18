const express    = require('express');
const router     = express.Router();
const Wages      = require('../models/Wages');
const Site       = require('../models/Site');
const Contractor = require('../models/Contractor');
const Attendance = require('../models/Attendance');
const Advance    = require('../models/Advance');

// ─── GET /api/wages/:workerId ─────────────────────────────────────────────────
router.get('/:workerId', async (req, res) => {
  try {
    const { workerId } = req.params;
    const page  = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip  = (page - 1) * limit;

    const wages = await Wages.find({ workerId })
      .sort({ date: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Join site names
    const siteIds   = [...new Set(wages.map((w) => w.siteId))];
    const sites     = await Site.find({ siteId: { $in: siteIds } }).lean();
    const siteMap   = {};
    sites.forEach((s) => { siteMap[s.siteId] = s.siteName; });

    const enriched = wages.map((w) => ({
      ...w,
      siteName: siteMap[w.siteId] || w.siteId,
    }));

    const total = await Wages.countDocuments({ workerId });

    return res.json({
      success: true,
      wages:   enriched,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ─── GET /api/wages/receipt/:receiptId ───────────────────────────────────────
router.get('/receipt/:receiptId', async (req, res) => {
  try {
    const wage = await Wages.findOne({ receiptId: req.params.receiptId }).lean();
    if (!wage) return res.status(404).json({ success: false, message: 'Receipt not found' });

    const site       = await Site.findOne({ siteId: wage.siteId }).lean();
    const contractor = await Contractor.findOne({ contractorId: wage.contractorId }).lean();

    return res.json({
      success: true,
      receipt: {
        ...wage,
        siteName:       site?.siteName || wage.siteId,
        contractorName: contractor?.businessName || wage.contractorId,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ─── GET /api/wages/:workerId/earned-today ────────────────────────────────────
router.get('/:workerId/earned-today', async (req, res) => {
  try {
    const { workerId } = req.params;
    const now   = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
    const end   = now.toISOString().slice(0, 10);

    const wages = await Wages.find({
      workerId,
      date: { $gte: start, $lte: end },
      paymentStatus: { $in: ['pending', 'paid'] },
    }).lean();

    const totalEarned = wages.reduce((sum, w) => sum + (w.netPay || 0), 0);

    const advances = await Advance.find({
      workerId,
      status: 'pending_deduction',
    }).lean();

    const pendingAdvance = advances.reduce((sum, a) => sum + (a.amount || 0), 0);
    const availableForAdvance = Math.max(0, Math.floor(totalEarned * 0.5) - pendingAdvance);

    return res.json({
      success: true,
      totalEarned,
      pendingAdvance,
      availableForAdvance,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
