const express = require('express');
const router = express.Router();
const Job = require('../models/Job');
const Worker = require('../models/Worker');
const Site = require('../models/Site');
const Contractor = require('../models/Contractor');
const WageRate = require('../models/WageRate');
const { matchWorkersForJob } = require('../utils/matchWorkers');
const { sendSMS } = require('../utils/smsService');

// ─── Helper: Fair Wage Label ──────────────────────────────
function getFairWageLabel(offered, average) {
  if (!average) return { label: 'Fair wage data nahi hai', color: 'grey' };
  const ratio = offered / average;
  if (ratio >= 1.0)  return { label: '🟢 Fair wage hai!', color: 'green' };
  if (ratio >= 0.90) return { label: '🟡 Average ke barabar', color: 'yellow' };
  return { label: '🔴 Average se kam hai — sochein.', color: 'red' };
}

// ─── Generate Job ID ──────────────────────────────────────
async function generateJobId() {
  const count = await Job.countDocuments();
  const year = new Date().getFullYear();
  return `JOB-${year}-${String(count + 1).padStart(6, '0')}`;
}

// ─── POST /api/jobs/post ──────────────────────────────────
router.post('/post', async (req, res) => {
  try {
    const {
      contractorId, siteId, skill, slots,
      dailyWage, duration, startDate,
    } = req.body;

    // Check contractor blocked
    const contractor = await Contractor.findOne({ contractorId });
    if (contractor?.jobPostingBlocked) {
      return res.status(403).json({
        success: false,
        error: `Job posting blocked: ${contractor.jobPostingBlockedReason || 'Policy violation'}`,
      });
    }

    // Get site
    const site = await Site.findOne({ siteId });
    if (!site) return res.status(404).json({ success: false, error: 'Site not found' });

    // Get fair wage data
    const district = site.district || 'bangalore';
    const wageRate = await WageRate.findOne({
      district: { $regex: district, $options: 'i' },
      skill:    { $regex: skill,    $options: 'i' },
    });

    const fairWageData = {
      minimumWage: wageRate?.minimumWage || 400,
      averageWage: wageRate?.averageWage || 550,
      district,
      skill,
    };

    const wageFair = getFairWageLabel(dailyWage, fairWageData.averageWage);

    // Generate job ID
    const jobId = await generateJobId();

    // Create Job — using correct enum values from model
    const job = new Job({
      jobId,
      contractorId,
      siteId,
      skill: skill.toLowerCase(),
      slots,
      filledSlots: 0,
      dailyWage,
      duration,
      startDate: startDate ? new Date(startDate) : new Date(),
      status: 'active', // ✅ correct enum value
      matchedWorkers: [],
    });

    await job.save();

    // Run matching engine
    const availableWorkers = await Worker.find({
      isActive: { $ne: false },
    });

    const matched = await matchWorkersForJob(job, availableWorkers, site);

    // Send SMS offers
    const offersSent = [];

    for (const { worker, scoreBreakdown } of matched) {
      const offerSMS =
        `Kaam ka offer: ${site.district || site.name}, ` +
        `${duration} din, ${skill}, Rs${dailyWage}/din. ` +
        `Area avg: Rs${fairWageData.averageWage}. ` +
        `${wageFair.label}. ` +
        `Contractor rating: ${contractor?.rating || 'N/A'}/5. ` +
        `Accept: 1 SMS karein, decline: 2 SMS karein. ` +
        `Job ID: ${jobId} — LaborLink`;

      await sendSMS(worker.phone, offerSMS);

      // ✅ Use correct field names from model (matchScore not score)
      job.matchedWorkers.push({
        workerId: worker.workerId,
        matchScore: scoreBreakdown.finalScore,
        scoreBreakdown: {
          skillMatch:    scoreBreakdown.skillMatch,
          distanceScore: scoreBreakdown.distanceScore,
          attendScore:   scoreBreakdown.attendScore,
          streakBonus:   scoreBreakdown.streakBonus,
          bocwPriority:  scoreBreakdown.bocwPriority,
        },
        status: 'pending',
        callAttempts: 1,
      });

      offersSent.push({
        workerId: worker.workerId,
        name: worker.name,
        score: scoreBreakdown.finalScore,
      });
    }

    await job.save();

    console.log(`✅ Job ${jobId} posted. ${offersSent.length} offers sent.`);

    res.json({
      success: true,
      jobId,
      matchedWorkers: offersSent.length,
      fairWageData,
      wageFairLabel: wageFair.label,
      offersSent,
    });

  } catch (err) {
    console.error('❌ Job post error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/jobs/match/:workerId ────────────────────────
router.get('/match/:workerId', async (req, res) => {
  try {
    const worker = await Worker.findOne({ workerId: req.params.workerId });
    if (!worker) return res.status(404).json({ success: false, error: 'Worker not found' });

    // Get active jobs
    const openJobs = await Job.find({ status: 'active' });

    const results = [];

    for (const job of openJobs) {
      const site = await Site.findOne({ siteId: job.siteId });
      const contractor = await Contractor.findOne({ contractorId: job.contractorId });

      // Check if already matched
      const alreadyMatched = job.matchedWorkers?.find(
        m => m.workerId === req.params.workerId
      );

      // Get fair wage data
      const wageRate = await WageRate.findOne({
        skill: { $regex: job.skill, $options: 'i' },
      });

      const averageWage = wageRate?.averageWage || 550;
      const wageFair = getFairWageLabel(job.dailyWage, averageWage);

      results.push({
        jobId:          job.jobId,
        skill:          job.skill,
        duration:       job.duration,
        dailyWage:      job.dailyWage,
        averageWage,
        wageFairLabel:  wageFair.label,
        wageFairColor:  wageFair.color,
        slotsLeft:      job.slots - (job.filledSlots || 0),
        startDate:      job.startDate,
        siteName:       site?.name || job.siteId,
        siteDistrict:   site?.district || 'Unknown',
        siteAddress:    site?.address || '',
        contractorRating: contractor?.rating || null,
        alreadyApplied: !!alreadyMatched,
        myStatus:       alreadyMatched?.status || null,
        score:          alreadyMatched?.matchScore || null,
      });
    }

    // Sort by score
    results.sort((a, b) => (b.score || 0) - (a.score || 0));

    res.json({ success: true, jobs: results });

  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── POST /api/jobs/accept ────────────────────────────────
router.post('/accept', async (req, res) => {
  try {
    const { workerId, jobId } = req.body;
    await acceptJob(workerId, jobId);
    res.json({ success: true, message: 'Job accepted!' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── Accept Job Function ──────────────────────────────────
async function acceptJob(workerId, jobId) {
  const job = await Job.findOne({ jobId });
  if (!job) throw new Error('Job not found');

  const worker = await Worker.findOne({ workerId });
  const site   = await Site.findOne({ siteId: job.siteId });
  const contractor = await Contractor.findOne({ contractorId: job.contractorId });

  // Update matched worker status
  const matchedEntry = job.matchedWorkers?.find(m => m.workerId === workerId);
  if (matchedEntry) {
    matchedEntry.status = 'accepted';
    matchedEntry.respondedAt = new Date();
  } else {
    job.matchedWorkers.push({
      workerId,
      matchScore: 0,
      status: 'accepted',
      callAttempts: 0,
      respondedAt: new Date(),
    });
  }

  job.filledSlots = (job.filledSlots || 0) + 1;

  // Check if all slots filled
  if (job.filledSlots >= job.slots) {
    job.status = 'filled';
    if (contractor?.phone) {
      await sendSMS(contractor.phone,
        `Sab slots fill ho gaye! ${job.skill} ke liye — LaborLink`
      );
    }
  }

  await job.save();

  // Confirmation SMS to worker
  const startDate = job.startDate
    ? new Date(job.startDate).toLocaleDateString('en-IN')
    : 'Jald hi';

  if (worker?.phone) {
    await sendSMS(worker.phone,
      `Kaam confirm! ` +
      `Site: ${site?.address || job.siteId}. ` +
      `Reporting: ${startDate}. ` +
      `Site Code: ${job.siteId} — LaborLink`
    );
  }

  console.log(`✅ Job ${jobId} accepted by ${workerId}`);
}

// ─── GET /api/jobs/fair-rate/:district/:skill ─────────────
router.get('/fair-rate/:district/:skill', async (req, res) => {
  try {
    const wageRate = await WageRate.findOne({
      district: { $regex: req.params.district, $options: 'i' },
      skill:    { $regex: req.params.skill,    $options: 'i' },
    });

    if (!wageRate) {
      return res.json({
        success: true,
        minimumWage: 400,
        averageWage: 550,
        district: req.params.district,
        skill: req.params.skill,
        isDefault: true,
      });
    }

    res.json({
      success: true,
      minimumWage: wageRate.minimumWage,
      averageWage: wageRate.averageWage,
      district: wageRate.district,
      skill: wageRate.skill,
      isDefault: false,
    });

  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/jobs/:jobId ─────────────────────────────────
router.get('/:jobId', async (req, res) => {
  try {
    const job = await Job.findOne({ jobId: req.params.jobId });
    if (!job) return res.status(404).json({ success: false, error: 'Job not found' });
    res.json({ success: true, job });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/jobs ────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const jobs = await Job.find().sort({ createdAt: -1 }).limit(20);
    res.json({ success: true, jobs });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
module.exports.acceptJob = acceptJob;
