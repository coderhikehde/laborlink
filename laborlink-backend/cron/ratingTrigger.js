const cron = require('node-cron');
const Job = require('../models/Job');
const Worker = require('../models/Worker');
const Site = require('../models/Site');
const { sendSMS } = require('../utils/smsService');

// In-memory rating state map
// { phone: { jobId, contractorId, siteId, workerId, step, answers: [] } }
const ratingStateMap = new Map();

function setRatingState(phone, state) {
  ratingStateMap.set(phone, { ...state, setAt: new Date() });
}

function getRatingState(phone) {
  const state = ratingStateMap.get(phone);
  if (!state) return null;
  // Expire after 1 hour
  if (Date.now() - new Date(state.setAt).getTime() > 60 * 60 * 1000) {
    ratingStateMap.delete(phone);
    return null;
  }
  return state;
}

function clearRatingState(phone) {
  ratingStateMap.delete(phone);
}

// ─── Handle Rating SMS Reply ──────────────────────────────
async function handleRatingReply(phone, message) {
  const state = getRatingState(phone);
  if (!state) return false;

  const rating = parseInt(message);
  if (isNaN(rating) || rating < 1 || rating > 5) {
    await sendSMS(phone,
      '1 se 5 ke beech number bhejiye. — LaborLink'
    );
    return true;
  }

  state.answers.push(rating);

  if (state.step === 1) {
    // Payment timelines answered — ask site safety
    setRatingState(phone, { ...state, step: 2 });
    await sendSMS(phone,
      `Site safety kaisi thi? 1 (bahut bura) se 5 (bahut acha). ` +
      `Job: ${state.jobId} — LaborLink`
    );
    return true;
  }

  if (state.step === 2) {
    // Site safety answered — ask supervisor behavior
    setRatingState(phone, { ...state, step: 3 });
    await sendSMS(phone,
      `Supervisor ka behavior kaisa tha? 1 (bahut bura) se 5 (bahut acha). ` +
      `Job: ${state.jobId} — LaborLink`
    );
    return true;
  }

  if (state.step === 3) {
    // All answers collected — submit rating
    clearRatingState(phone);

    try {
      const axios = require('axios');
      await axios.post('http://localhost:5000/api/ratings/submit', {
        contractorId:       state.contractorId,
        siteId:             state.siteId,
        workerId:           state.workerId,
        paymentTimeliness:  state.answers[0],
        siteSafety:         state.answers[1],
        supervisorBehavior: state.answers[2],
      });

      await sendSMS(phone,
        'Rating submit ho gayi. Shukriya! ' +
        'Aapki feedback se mazdooron ko faayda hoga. — LaborLink'
      );
    } catch (err) {
      console.error('Rating submit error:', err.message);
      await sendSMS(phone, 'Rating save karne mein dikkat. — LaborLink');
    }
    return true;
  }

  return false;
}

// ─── Run Rating Trigger ───────────────────────────────────
async function runRatingTrigger() {
  console.log('⭐ Running rating trigger cron...');

  try {
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);

    // Find completed jobs
    const completedJobs = await Job.find({
      status: 'completed',
      endDate: { $lt: yesterday },
    });

    let triggered = 0;

    for (const job of completedJobs) {
      const site = await Site.findOne({ siteId: job.siteId });

      for (const matched of job.matchedWorkers) {
        if (matched.status !== 'accepted') continue;
        if (matched.ratingRequested) continue;

        const worker = await Worker.findOne({ workerId: matched.workerId });
        if (!worker) continue;

        // Send rating request SMS
        await sendSMS(worker.phone,
          `LaborLink rating: ${site?.name || job.siteId} ke liye 3 sawaal. ` +
          `Payment time pe mili? 1 (bilkul nahi) se 5 (haan, time pe) ` +
          `SMS karein 56767 pe. Job ID: ${job.jobId} — LaborLink`
        );

        // Set rating state
        setRatingState(worker.phone, {
          jobId:        job.jobId,
          contractorId: job.contractorId,
          siteId:       job.siteId,
          workerId:     worker.workerId,
          step:         1,
          answers:      [],
        });

        // Mark rating requested
        matched.ratingRequested = true;
        triggered++;

        console.log(`⭐ Rating requested from ${worker.name} for job ${job.jobId}`);
      }

      await job.save();
    }

    console.log(`✅ Rating trigger done. Triggered: ${triggered}`);

  } catch (err) {
    console.error('❌ Rating trigger error:', err);
  }
}

// ─── Start Cron — Daily at 9 PM ───────────────────────────
function startRatingTriggerCron() {
  cron.schedule('0 21 * * *', runRatingTrigger);
  console.log('⭐ Rating trigger cron started (daily at 9 PM)');
}

module.exports = {
  startRatingTriggerCron,
  runRatingTrigger,
  handleRatingReply,
  getRatingState,
  setRatingState,
  clearRatingState,
};
