const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const Rating = require('../models/Rating');
const Contractor = require('../models/Contractor');
const Worker = require('../models/Worker');
const Site = require('../models/Site');
const { sendSMS } = require('../utils/smsService');
const { calculateTrustScore } = require('../utils/calculateTrustScore');

// ─── Helper: Recalculate Contractor Ratings ───────────────
async function recalculateContractorRatings(contractorId) {
  const ratings = await Rating.find({ contractorId });
  if (ratings.length === 0) return;

  const avg = (field) => {
    const vals = ratings.map(r => r[field]).filter(v => v != null);
    return vals.length > 0
      ? parseFloat((vals.reduce((s, v) => s + v, 0) / vals.length).toFixed(1))
      : 0;
  };

  const paymentTimeliness   = avg('paymentTimeliness');
  const siteSafety          = avg('siteSafety');
  const supervisorBehavior  = avg('supervisorBehavior');

  // Weighted composite
  const composite = parseFloat((
    (paymentTimeliness  * 0.50) +
    (siteSafety         * 0.25) +
    (supervisorBehavior * 0.25)
  ).toFixed(1));

  const contractor = await Contractor.findOne({ contractorId });
  if (!contractor) return;

  // Update ratings
  contractor.workerRating = {
    paymentTimeliness: { avg: paymentTimeliness },
    siteSafety:        { avg: siteSafety },
    supervisorBehavior:{ avg: supervisorBehavior },
    composite,
    totalRatings: ratings.length,
  };

  // Check if rating has been below 2.5 for 90 days
  if (composite < 2.5 && ratings.length > 10) {
    if (!contractor.lowRatingSince) {
      contractor.lowRatingSince = new Date();
    } else {
      const daysBelowRating = Math.floor(
        (Date.now() - contractor.lowRatingSince) / (1000 * 60 * 60 * 24)
      );
      if (daysBelowRating >= 90) {
        contractor.jobPostingBlocked = true;
        contractor.jobPostingBlockedReason = 'Rating bahut kam hai. Support se contact karein.';
        console.log(`🚫 Contractor ${contractorId} job posting blocked — low rating`);
      }
    }
  } else {
    contractor.lowRatingSince = null;
  }

  // Check blacklist threshold
  if ((contractor.upheldDisputes || 0) >= 5 && !contractor.isBlacklisted) {
    contractor.isBlacklisted = true;
    console.log(`🚫 Contractor ${contractorId} BLACKLISTED — 5+ upheld disputes`);

    // Notify workers on active sites
    const activeSites = await Site.find({ contractorId });
    for (const site of activeSites) {
      const workers = await Worker.find({ workerId: { $in: site.assignedWorkers || [] } });
      for (const worker of workers) {
        await sendSMS(worker.phone,
          `LaborLink alert: Aapke contractor ko blacklist kiya gaya hai. ` +
          `Wages ke liye helpline call karein: 1800-XXX-XXXX — LaborLink`
        );
      }
    }
  }

  // Recalculate trust score
  contractor.trustScore = calculateTrustScore(contractor);

  await contractor.save();

  console.log(`📊 Contractor ${contractorId} ratings updated:`, {
    composite,
    trustScore: contractor.trustScore,
    totalRatings: ratings.length,
  });

  return composite;
}

// ─── POST /api/ratings/submit ─────────────────────────────
router.post('/submit', async (req, res) => {
  try {
    const {
      contractorId,
      siteId,
      workerId,
      paymentTimeliness,
      siteSafety,
      supervisorBehavior,
    } = req.body;

    // Validate ratings 1-5
    for (const [key, val] of Object.entries({ paymentTimeliness, siteSafety, supervisorBehavior })) {
      if (val < 1 || val > 5) {
        return res.status(400).json({
          success: false,
          error: `${key} must be between 1 and 5`,
        });
      }
    }

    // Hash worker ID for anonymity
    const workerHash = crypto
      .createHash('sha256')
      .update(`${workerId}${siteId}${contractorId}`)
      .digest('hex');

    // Check if already rated
    const existing = await Rating.findOne({ workerHash, contractorId });
    if (existing) {
      return res.status(400).json({
        success: false,
        error: 'Aapne pehle hi rating de di hai',
      });
    }

    // Create rating
    const rating = new Rating({
      contractorId,
      siteId,
      workerHash,
      paymentTimeliness,
      siteSafety,
      supervisorBehavior,
      timestamp: new Date(),
    });
    await rating.save();

    // Recalculate contractor ratings
    const newCompositeRating = await recalculateContractorRatings(contractorId);

    res.json({
      success: true,
      newCompositeRating,
      message: 'Rating submit ho gayi. Shukriya!',
    });

  } catch (err) {
    console.error('❌ Rating submit error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/ratings/contractor/:contractorId ────────────
router.get('/contractor/:contractorId', async (req, res) => {
  try {
    const contractor = await Contractor.findOne({
      contractorId: req.params.contractorId,
    });
    if (!contractor) {
      return res.status(404).json({ success: false, error: 'Contractor not found' });
    }

    // Get monthly trend (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const ratings = await Rating.find({
      contractorId: req.params.contractorId,
      timestamp: { $gte: sixMonthsAgo },
    }).sort({ ratedAt: 1 });

    // Group by month
    const monthlyTrend = {};
    ratings.forEach(r => {
      const month = new Date(r.timestamp).toLocaleDateString('en-IN', {
        month: 'short', year: 'numeric'
      });
      if (!monthlyTrend[month]) {
        monthlyTrend[month] = { total: 0, count: 0 };
      }
      monthlyTrend[month].total += r.paymentTimeliness + r.siteSafety + r.supervisorBehavior;
      monthlyTrend[month].count += 3;
    });

    const trend = Object.entries(monthlyTrend).map(([month, data]) => ({
      month,
      avg: parseFloat((data.total / data.count).toFixed(1)),
    }));

    res.json({
      success: true,
      contractorId: contractor.contractorId,
      name: contractor.name,
      workerRating: contractor.workerRating || {},
      trustScore: contractor.trustScore || 3.0,
      gstinVerified: contractor.gstinVerified || false,
      licenseVerified: contractor.licenseVerified || false,
      upheldDisputes: contractor.upheldDisputes || 0,
      govtEscalations: contractor.govtEscalations || 0,
      isBlacklisted: contractor.isBlacklisted || false,
      jobPostingBlocked: contractor.jobPostingBlocked || false,
      trend,
    });

  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/ratings/leaderboard ────────────────────────
router.get('/leaderboard', async (req, res) => {
  try {
    const contractors = await Contractor.find()
      .sort({ 'workerRating.composite': -1 })
      .limit(20);

    const leaderboard = contractors.map(c => ({
      contractorId: c.contractorId,
      name: c.name,
      composite: c.workerRating?.composite || 0,
      trustScore: c.trustScore || 3.0,
      totalRatings: c.workerRating?.totalRatings || 0,
      isBlacklisted: c.isBlacklisted || false,
      jobPostingBlocked: c.jobPostingBlocked || false,
    }));

    res.json({ success: true, leaderboard });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
module.exports.recalculateContractorRatings = recalculateContractorRatings;
