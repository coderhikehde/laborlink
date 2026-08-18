const cron = require('node-cron');
const Worker = require('../models/Worker');
const { sendSMS } = require('../utils/smsService');
const schemeRules = require('../utils/schemeRules');

// ─── Run Scheme Matching For All Workers ─────────────────
async function runSchemeMatchingForAll() {
  console.log('🏛️ Running scheme matching for all workers...');

  try {
    const workers = await Worker.find({ schemeNudgeOptOut: { $ne: true } });
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    let nudgedCount = 0;

    for (const worker of workers) {
      // Skip if already nudged this week
      if (worker.lastNudgeDate && worker.lastNudgeDate > oneWeekAgo) {
        console.log(`⏭️ Skipping ${worker.name} — nudged recently`);
        continue;
      }

      // Initialize arrays if missing
      if (!worker.schemeNudgeHistory) worker.schemeNudgeHistory = [];

      // Check each rule
      for (const rule of schemeRules) {
        const alreadySent = worker.schemeNudgeHistory.some(
          h => h.schemeId === rule.id
        );

        if (alreadySent) continue;

        if (rule.check(worker)) {
          // Send SMS nudge
          await sendSMS(worker.phone, rule.sms(worker));

          worker.schemeNudgeHistory.push({
            schemeId: rule.id,
            sentAt: new Date(),
          });
          worker.lastNudgeDate = new Date();

          console.log(`📱 Scheme nudge sent to ${worker.name}: ${rule.name}`);
          nudgedCount++;

          // Only 1 nudge per worker per run
          break;
        }
      }

      await worker.save();
    }

    console.log(`✅ Scheme matching done. Nudged: ${nudgedCount} workers`);
    return nudgedCount;

  } catch (err) {
    console.error('❌ Scheme matching error:', err);
  }
}

// ─── Start Cron — Midnight Every Day ─────────────────────
function startSchemeMatchingCron() {
  cron.schedule('0 0 * * *', runSchemeMatchingForAll);
  console.log('🏛️ Scheme matching cron started (every midnight)');
}

module.exports = { runSchemeMatchingForAll, startSchemeMatchingCron };
