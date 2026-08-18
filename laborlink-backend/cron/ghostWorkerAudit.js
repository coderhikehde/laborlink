const cron = require('node-cron');
const Contractor = require('../models/Contractor');
const Site = require('../models/Site');
const Worker = require('../models/Worker');
const Attendance = require('../models/Attendance');
const AuditFlag = require('../models/AuditFlag');
const { sendSMS } = require('../utils/smsService');

// ─── Human readable flag descriptions ────────────────────
function getFlagDescription(type, siteName, workerName) {
  const map = {
    zero_self_engagement:
      `Worker ${workerName} ki attendance sirf supervisor ne mark ki hai. ` +
      `Koi missed call ya QR scan nahi mila pichle 7 din mein.`,
    consent_never_confirmed:
      `Worker ${workerName} ne kabhi consent confirm nahi kiya.`,
    site_zero_worker_engagement:
      `Site ${siteName} pe pichle 5 din mein koi missed call ya QR attendance nahi mili. ` +
      `Sab attendance supervisor-marked hai.`,
  };
  return map[type] || type;
}

// ─── Create Audit Flag ────────────────────────────────────
async function createAuditFlag({
  contractorId,
  siteId,
  workerId,
  type,
  description,
  io,
}) {
  // Check if same flag already exists and unresolved
  const existing = await AuditFlag.findOne({
    contractorId,
    siteId,
    workerId: workerId || null,
    type,
    resolved: { $ne: true },
  });

  if (existing) {
    console.log(`⚠️ Flag already exists: ${type} for ${workerId || siteId}`);
    return null;
  }

  // Create flag
  const flagCount = await AuditFlag.countDocuments();
  const flag = new AuditFlag({
    flagId: `FLAG-${new Date().getFullYear()}-${String(flagCount + 1).padStart(6, "0")}`,
    contractorId,
    siteId,
    workerId: workerId || null,
    type,
    description,
    detectedAt: new Date(),
    resolved: false,
  });
  await flag.save();

  console.log(`🚩 AuditFlag created: ${type} | Site: ${siteId} | Worker: ${workerId || 'N/A'}`);

  // Block contractor job posting
  const contractor = await Contractor.findOne({ contractorId });
  if (contractor) {
    contractor.jobPostingBlocked = true;
    contractor.jobPostingBlockedReason = `Audit flag raised: ${type}`;
    await contractor.save();

    // SMS to contractor
    const site = await Site.findOne({ siteId });
    if (contractor.phone) {
      await sendSMS(contractor.phone,
        `LaborLink audit: ${site?.name || siteId} pe worker engagement anomaly mili. ` +
        `Naye jobs post karna band kar diya gaya. ` +
        `Dashboard check karein. — LaborLink`
      );
    }
  }

  // Emit socket event
  if (io) {
    io.emit('audit:flag', {
      flagId: flag._id,
      type,
      contractorId,
      siteId,
      workerId,
      description,
      detectedAt: flag.detectedAt,
    });
  }

  return flag;
}

// ─── Main Audit Function ──────────────────────────────────
async function runGhostWorkerAudit(io) {
  console.log('\n👻 Running Ghost Worker Audit...');

  const now = new Date();
  const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
  const fiveDaysAgo  = new Date(now - 5 * 24 * 60 * 60 * 1000);

  let flagsCreated = 0;

  try {
    // Get all active sites
    const sites = await Site.find({ isActive: { $ne: false } });

    for (const site of sites) {
      const contractorId = site.contractorId;
      if (!contractorId) continue;

      // Get all workers on this site
      const workers = await Worker.find({
        currentSiteId: site.siteId,
        isActive: { $ne: false },
      });

      // ── Flag C: Site-level zero worker engagement ────
      const siteAttendanceLast5 = await Attendance.find({
        siteId: site.siteId,
        createdAt: { $gte: fiveDaysAgo },
        verificationMethod: { $in: ['missed_call', 'qr'] },
      });

      const allSiteAttendance = await Attendance.find({
        siteId: site.siteId,
        createdAt: { $gte: fiveDaysAgo },
      });

      if (
        allSiteAttendance.length >= 5 &&
        siteAttendanceLast5.length === 0
      ) {
        const flag = await createAuditFlag({
          contractorId,
          siteId: site.siteId,
          workerId: null,
          type: 'site_zero_worker_engagement',
          description: getFlagDescription(
            'site_zero_worker_engagement',
            site.name,
            null
          ),
          io,
        });
        if (flag) flagsCreated++;
      }

      // ── Per-worker flags ─────────────────────────────
      for (const worker of workers) {
        // Get last 7 days attendance for this worker on this site
        const attendance = await Attendance.find({
          workerId: worker.workerId,
          siteId: site.siteId,
          createdAt: { $gte: sevenDaysAgo },
        });

        if (attendance.length === 0) continue;

        // ── Flag A: Zero self engagement ────────────
        const selfEngaged = attendance.filter(a =>
          ['missed_call', 'qr'].includes(a.verificationMethod)
        );
        const supervisorOnly = attendance.filter(a =>
          a.verificationMethod === 'supervisor_marked'
        );

        if (
          attendance.length >= 3 &&
          selfEngaged.length === 0 &&
          supervisorOnly.length >= 3
        ) {
          const flag = await createAuditFlag({
            contractorId,
            siteId: site.siteId,
            workerId: worker.workerId,
            type: 'zero_self_engagement',
            description: getFlagDescription(
              'zero_self_engagement',
              site.name,
              worker.name
            ),
            io,
          });
          if (flag) flagsCreated++;
        }

        // ── Flag B: Consent never confirmed ─────────
        const consentNeverConfirmed =
          !worker.consentRecord ||
          worker.consentRecord.method === 'never_answered';

        if (consentNeverConfirmed && attendance.length >= 1) {
          const flag = await createAuditFlag({
            contractorId,
            siteId: site.siteId,
            workerId: worker.workerId,
            type: 'consent_never_confirmed',
            description: getFlagDescription(
              'consent_never_confirmed',
              site.name,
              worker.name
            ),
            io,
          });
          if (flag) flagsCreated++;
        }
      }
    }

    console.log(`✅ Ghost audit done. Flags created: ${flagsCreated}`);
    return flagsCreated;

  } catch (err) {
    console.error('❌ Ghost audit error:', err);
    throw err;
  }
}

// ─── Start Cron — 1 AM Daily ─────────────────────────────
function startGhostWorkerAuditCron(io) {
  cron.schedule('0 1 * * *', () => runGhostWorkerAudit(io));
  console.log('👻 Ghost worker audit cron started (daily at 1 AM)');
}

module.exports = {
  startGhostWorkerAuditCron,
  runGhostWorkerAudit,
};
