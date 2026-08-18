const Worker = require('../models/Worker');
const Site = require('../models/Site');
const { sendSMS } = require('../utils/smsService');

// ─── Milestone Messages ───────────────────────────────────
function getMilestoneMessage(worker, milestone) {
  const name = worker.name.split(' ')[0];
  const messages = {
    1: `${name} bhai, LaborLink pe pehla din! BOCW counter shuru ho gaya. 90 din kaam karo — accident insurance, health card, bachhon ki scholarship milegi! — LaborLink`,
    30: `${name} bhai, 30 din kaam kar liya! Bahut badhiya! 60 din aur karo. BOCW ka bada labh aane wala hai. — LaborLink`,
    60: `${name} bhai, 60 din ho gaye! Sirf 30 din aur. Apna Aadhaar card aur ek photo abhi se taiyaar rakhna. — LaborLink`,
    80: `${name} bhai, sirf 10 din aur! Documents taiyaar rakhein: Aadhaar, passport photo, bank passbook, site certificate. 10 din baad CSC agent se milna hai. — LaborLink`,
    90: `BADHAI HO ${name} bhai! 90 din pura! Ab aapko milega: ✓ Rs2 lakh accident insurance ✓ Family health card ✓ Bachhon ki scholarship ✓ Rs2000 tool allowance. Kal CSC jaiye. Saath: Aadhaar, photo, bank passbook. — LaborLink`,
  };
  return messages[milestone] || '';
}

// ─── Trigger Day 90 Celebration ──────────────────────────
async function triggerDay90Celebration(worker, io) {
  const name = worker.name.split(' ')[0];

  // Send special SMS
  await sendSMS(worker.phone, getMilestoneMessage(worker, 90));

  // Emit socket event to supervisor dashboard
  if (io) {
    io.emit('bocw:milestone90', {
      workerId: worker.workerId,
      workerName: worker.name,
      message: `🎉 ${worker.name} ne 90 din pura kiya! BOCW eligible!`,
    });
  }

  // Log IVR script for demo audio playback
  console.log('\n🎙️ IVR SCRIPT FOR DAY 90:');
  console.log('─'.repeat(50));
  console.log(`Namaste ${name} bhai!`);
  console.log(`Aapne LaborLink pe 90 din ka kaam pura kar liya hai.`);
  console.log(`Ab aap BOCW ke liye eligible hain.`);
  console.log(`Aapko milega:`);
  console.log(`  Ek — Do lakh rupaye ka accident insurance`);
  console.log(`  Do — Puri family ka health card`);
  console.log(`  Teen — Bachhon ki scholarship`);
  console.log(`  Chaar — Do hazaar rupaye ka tool allowance`);
  console.log(`Kal apne najdeeki CSC centre jaiye.`);
  console.log(`Saath mein le jaiye: Aadhaar card, passport photo, bank passbook.`);
  console.log(`LaborLink ki taraf se bahut bahut badhai!`);
  console.log('─'.repeat(50));
}

// ─── Check BOCW Milestone ─────────────────────────────────
async function checkBOCWMilestone(worker, io) {
  const milestones = [1, 30, 60, 80, 90];

  for (const milestone of milestones) {
    if (
      worker.bocwDays === milestone &&
      !worker.bocwMilestonesTriggered.includes(milestone)
    ) {
      console.log(`🏆 BOCW Milestone ${milestone} reached for ${worker.name}`);

      if (milestone === 90) {
        await triggerDay90Celebration(worker, io);
      } else {
        await sendSMS(worker.phone, getMilestoneMessage(worker, milestone));
      }

      worker.bocwMilestonesTriggered.push(milestone);
    }
  }
}

// ─── Update BOCW Counter ──────────────────────────────────
async function updateBOCWCounter(workerId, siteId, attendanceRecord, io) {
  try {
    // Get site
    const site = await Site.findOne({ siteId });
    if (!site) {
      console.log(`⚠️ BOCW: Site ${siteId} not found`);
      return;
    }

    // Check site is BOCW registered
    if (!site.bocwRegistered) {
      console.log(`ℹ️ Not counting for BOCW: Site ${siteId} not BOCW registered`);
      return;
    }

    // Check attendance is verified
    const isVerified =
      attendanceRecord.dualVerified === true ||
      attendanceRecord.supervisorVerified === true;

    if (!isVerified) {
      console.log(`ℹ️ Not counting for BOCW: Attendance not verified (dualVerified or supervisorVerified required)`);
      return;
    }

    // Get worker
    const worker = await Worker.findOne({ workerId });
    if (!worker) {
      console.log(`⚠️ BOCW: Worker ${workerId} not found`);
      return;
    }

    // Initialize fields if missing
    if (!worker.bocwMilestonesTriggered) worker.bocwMilestonesTriggered = [];
    if (!worker.bocwDays) worker.bocwDays = 0;

    // Increment
    worker.bocwDays += 1;
    console.log(`📅 BOCW: ${worker.name} — Day ${worker.bocwDays}/90`);

    // Check milestones
    await checkBOCWMilestone(worker, io);

    // Save
    await worker.save();

    return worker.bocwDays;

  } catch (err) {
    console.error('❌ BOCW counter error:', err);
  }
}

module.exports = {
  updateBOCWCounter,
  checkBOCWMilestone,
  triggerDay90Celebration,
  getMilestoneMessage,
};
