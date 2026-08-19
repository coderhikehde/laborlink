const express = require('express');
const router = express.Router();
const Worker = require('../models/Worker');
const Site = require('../models/Site');
const Contractor = require('../models/Contractor');
const Wages = require('../models/Wages');
const Dispute = require('../models/Dispute');

// ─── Auth middleware ──────────────────────────────────────
function govtAuth(req, res, next) {
  const token = req.headers['x-govt-token'] || req.query.token;
  if (!token || token !== (process.env.ADMIN_PASSWORD || 'govtadmin2024')) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }
  next();
}
router.use(govtAuth);

// ─── GET /api/govt/overview ───────────────────────────────
router.get('/overview', async (req, res) => {
  try {
    const [
      totalWorkers,
      activeSites,
      activeContractors,
      wagesData,
      disputeStats,
    ] = await Promise.all([
      Worker.countDocuments({ isActive: { $ne: false } }),
      Site.countDocuments({ isActive: true }),
      Contractor.countDocuments({ isBlacklisted: { $ne: true } }),
      Wages.aggregate([{ $group: { _id: null, total: { $sum: '$netPay' } } }]),
      Dispute.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);

    const totalWagesProcessed = wagesData[0]?.total || 0;
    const disputeMap = {};
    disputeStats.forEach(d => { disputeMap[d._id] = d.count; });

    const disputesFiled = Object.values(disputeMap).reduce((a, b) => a + b, 0);
    const disputesResolved = (disputeMap['auto_resolved'] || 0) +
      (disputeMap['supervisor_resolved'] || 0) +
      (disputeMap['manager_resolved'] || 0);
    const disputesGovtEscalated = disputeMap['govt_escalated'] || 0;

    res.json({
      success: true,
      totalWorkers,
      activeSites,
      activeContractors,
      totalWagesProcessed: Math.round(totalWagesProcessed),
      disputesFiled,
      disputesResolved,
      disputesGovtEscalated,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/govt/workers/by-district ───────────────────
router.get('/workers/by-district', async (req, res) => {
  try {
    const data = await Worker.aggregate([
      {
        $group: {
          _id: { state: '$state', district: '$district' },
          count: { $sum: 1 },
          bocwEligible: { $sum: { $cond: [{ $gte: ['$bocwDays', 90] }, 1, 0] } },
          bocwEnrolled: { $sum: { $cond: ['$bocwEnrolled', 1, 0] } },
        },
      },
      { $sort: { count: -1 } },
    ]);

    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/govt/bocw/funnel ────────────────────────────
router.get('/bocw/funnel', async (req, res) => {
  try {
    const [totalEligible, totalEnrolled, trend] = await Promise.all([
      Worker.countDocuments({ bocwDays: { $gte: 90 } }),
      Worker.countDocuments({ bocwEnrolled: true }),
      Worker.aggregate([
        { $match: { bocwDays: { $gte: 90 } } },
        {
          $group: {
            _id: {
              month: { $month: '$registeredAt' },
              year:  { $year: '$registeredAt' },
            },
            eligible: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 6 },
      ]),
    ]);

    const conversionRate = totalEligible > 0
      ? ((totalEnrolled / totalEligible) * 100).toFixed(1)
      : '0.0';

    res.json({ success: true, totalEligible, totalEnrolled, conversionRate, trend });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/govt/disputes/by-contractor ─────────────────
router.get('/disputes/by-contractor', async (req, res) => {
  try {
    const data = await Dispute.aggregate([
      {
        $group: {
          _id: '$contractorId',
          total: { $sum: 1 },
          upheld: {
            $sum: {
              $cond: [
                { $in: ['$status', ['auto_resolved', 'supervisor_resolved', 'manager_resolved']] },
                1, 0,
              ],
            },
          },
          govtEscalated: {
            $sum: { $cond: [{ $eq: ['$status', 'govt_escalated'] }, 1, 0] },
          },
        },
      },
      { $sort: { govtEscalated: -1, total: -1 } },
      { $limit: 20 },
    ]);

    const enriched = await Promise.all(data.map(async (d) => {
      const contractor = await Contractor.findOne({ contractorId: d._id });
      return {
        contractorId:  d._id,
        businessName:  contractor?.businessName || d._id,
        isBlacklisted: contractor?.isBlacklisted || false,
        total:         d.total,
        upheld:        d.upheld,
        govtEscalated: d.govtEscalated,
      };
    }));

    res.json({ success: true, data: enriched });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/govt/sites/active ───────────────────────────
router.get('/sites/active', async (req, res) => {
  try {
    const sites = await Site.find({ isActive: true })
      .select('siteId name gpsCoordinates district state assignedWorkers heatAlertActive auditFlags');

    const enriched = await Promise.all(sites.map(async (site) => {
      const workerCount = await Worker.countDocuments({
        workerId: { $in: site.assignedWorkers || [] },
        isActive: true,
      });
      return {
        siteId:         site.siteId,
        name:           site.name,
        gpsCoordinates: site.gpsCoordinates,
        district:       site.district,
        state:          site.state,
        workerCount,
        hasAuditFlags:  (site.auditFlags?.length > 0) || site.heatAlertActive || false,
      };
    }));

    res.json({ success: true, sites: enriched });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/govt/schemes/enrollment ────────────────────
router.get('/schemes/enrollment', async (req, res) => {
  try {
    const totalWorkers    = await Worker.countDocuments({ isActive: { $ne: false } });
    const bocwEligible    = await Worker.countDocuments({ bocwDays: { $gte: 90 } });
    const bocwEnrolled    = await Worker.countDocuments({ bocwEnrolled: true });
    const femaleWorkers   = await Worker.countDocuments({ gender: 'female', isActive: { $ne: false } });
    const noBankAccount   = await Worker.countDocuments({ hasBankAccount: { $ne: true } });

    res.json({
      success: true,
      schemes: [
        { scheme: 'BOCW',           eligible: bocwEligible,                   enrolled: bocwEnrolled, gap: bocwEligible - bocwEnrolled },
        { scheme: 'Jan Dhan',       eligible: noBankAccount,                  enrolled: 0,            gap: noBankAccount },
        { scheme: 'PM Vishwakarma', eligible: Math.floor(totalWorkers * 0.4), enrolled: 0,            gap: Math.floor(totalWorkers * 0.4) },
        { scheme: 'PM Ujjwala',     eligible: femaleWorkers,                  enrolled: 0,            gap: femaleWorkers },
      ],
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/govt/export/csv ─────────────────────────────
router.get('/export/csv', async (req, res) => {
  try {
    const data = await Worker.aggregate([
      {
        $group: {
          _id: { state: '$state', district: '$district' },
          workers: { $sum: 1 },
          bocwEligible: { $sum: { $cond: [{ $gte: ['$bocwDays', 90] }, 1, 0] } },
          bocwEnrolled: { $sum: { $cond: ['$bocwEnrolled', 1, 0] } },
        },
      },
      { $sort: { workers: -1 } },
    ]);

    let csv = 'District,State,Workers,BOCW Eligible,BOCW Enrolled\n';
    data.forEach(row => {
      csv += `${row._id.district || 'Unknown'},${row._id.state || 'Unknown'},`;
      csv += `${row.workers},${row.bocwEligible},${row.bocwEnrolled}\n`;
    });

    res.set('Content-Type', 'text/csv');
    res.set('Content-Disposition', 'attachment; filename=laborlink-export.csv');
    res.send(csv);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
