const cron = require('node-cron');
const Worker = require('../models/Worker');
const Attendance = require('../models/Attendance');
const { sendSMS } = require('../utils/smsService');
const { triggerSOS } = require('../services/sosService');

// Temporary in-memory map for safety check tracking
// { phone: { workerId, checkSentAt, responded } }
const safetyCheckMap = new Map();

// ─── Run Women Safety Check ───────────────────────────────
async function runWomenSafetyCheck(io) {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);

  console.log(`👩 Running women safety check at ${now.toLocaleTimeString('en-IN')}`);

  try {
    // Find all active female workers
    const femaleWorkers = await Worker.find({
      gender: 'female',
      isActive: { $ne: false },
    });

    for (const worker of femaleWorkers) {
      // Check if already sent today
      if (safetyCheckMap.has(worker.phone)) {
        console.log(`⏭️ Safety check already sent to ${worker.name}`);
        continue;
      }

      // Check if checked in today but NOT checked out
      const attendance = await Attendance.findOne({
        workerId: worker.workerId,
        date: today,
      });

      if (!attendance) continue;
      if (!attendance.checkIn) continue;
      if (attendance.checkOut) continue; // Already checked out safely

      // Past 8 PM and still checked in → send safety check
      const hour = now.getHours();
      if (hour >= 20) {
        await sendSMS(worker.phone,
          `LaborLink suraksha jaanch: Kya aap surakshit hain? ` +
          `Haan ke liye 1 SMS karein 56767 pe. ` +
          `Madad chahiye toh 2 SMS karein. ` +
          `Koi jawab nahi hua toh madad bhej di jayegi. — LaborLink`
        );

        safetyCheckMap.set(worker.phone, {
          workerId: worker.workerId,
          workerName: worker.name,
          checkSentAt: now,
          responded: false,
        });

        console.log(`📱 Safety check SMS sent to ${worker.name} (${worker.phone})`);
      }
    }

  } catch (err) {
    console.error('❌ Women safety check error:', err);
  }
}

// ─── Check Safety Replies ─────────────────────────────────
async function checkSafetyReplies(io) {
  const now = new Date();
  const thirtyMinutesAgo = new Date(now - 30 * 60 * 1000);

  console.log(`🔍 Checking safety replies...`);

  for (const [phone, data] of safetyCheckMap.entries()) {
    if (data.responded) continue;
    if (data.checkSentAt > thirtyMinutesAgo) continue;

    // No response in 30 minutes → trigger SOS
    console.log(`🚨 No safety reply from ${data.workerName} — triggering SOS`);

    try {
      await triggerSOS(
        data.workerId,
        'automatic_safety_check_no_response',
        null,
        io
      );

      // Mark as responded to prevent multiple triggers
      safetyCheckMap.set(phone, { ...data, responded: true });

    } catch (err) {
      console.error(`❌ Auto SOS error for ${data.workerName}:`, err);
    }
  }
}

// ─── Handle Incoming SMS Reply ────────────────────────────
async function handleSafetyReply(phone, message, io) {
  const data = safetyCheckMap.get(phone);
  if (!data) return false; // Not in safety check window

  const msg = message.trim();

  if (msg === '1') {
    // Safe!
    safetyCheckMap.set(phone, { ...data, responded: true });
    await sendSMS(phone, 'Thank you. Safe rehiye. — LaborLink');
    console.log(`✅ SAFETY_CHECK_OK — ${data.workerName} is safe`);
    return true;
  }

  if (msg === '2') {
    // Emergency!
    safetyCheckMap.set(phone, { ...data, responded: true });
    await sendSMS(phone, 'Madad aa rahi hai. — LaborLink');
    await triggerSOS(data.workerId, 'sms_reply_2', null, io);
    console.log(`🚨 SAFETY_CHECK_SOS — ${data.workerName} needs help!`);
    return true;
  }

  return false;
}

// ─── Get Safety Check Map (for SMS router) ───────────────
function getSafetyCheckMap() {
  return safetyCheckMap;
}

// ─── Start Crons ─────────────────────────────────────────
function startWomenSafetyCheckCron(io) {
  // Safety check SMS: every 30 minutes after 8 PM
  cron.schedule('*/30 20-23 * * *', () => runWomenSafetyCheck(io));

  // Reply checker: every 15 minutes after 8:30 PM
  cron.schedule('*/15 20-23 * * *', () => checkSafetyReplies(io));

  console.log('👩 Women safety check cron started (8PM - 11PM)');
}

module.exports = {
  startWomenSafetyCheckCron,
  runWomenSafetyCheck,
  checkSafetyReplies,
  handleSafetyReply,
  getSafetyCheckMap,
};
