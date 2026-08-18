const express = require('express');
const router = express.Router();
const Worker = require('../models/Worker');
const Wages = require('../models/Wages');
const Advance = require('../models/Advance');
const { triggerSOS } = require('../services/sosService');
const { sendSMS } = require('../utils/smsService');

// ─── Helper: TwiML Response ───────────────────────────────
function twiml(content) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  ${content}
</Response>`;
}

function say(text, action = null) {
  const gather = action
    ? `<Gather numDigits="1" action="${action}" method="POST">`
    : '';
  const gatherClose = action ? '</Gather>' : '';
  return `${gather}<Say language="hi-IN" voice="Polly.Aditi">${text}</Say>${gatherClose}`;
}

// ─── POST /api/ivr/incoming ───────────────────────────────
router.post('/incoming', async (req, res) => {
  res.set('Content-Type', 'text/xml');

  const from = (req.body.From || '').replace('+91', '').replace('+', '');
  console.log(`📞 IVR call from: ${from}`);

  // Find worker
  const worker = await Worker.findOne({ phone: from });
  const greeting = worker
    ? `Namaste ${worker.name.split(' ')[0]} bhai.`
    : 'Namaste.';

  res.send(twiml(`
    <Gather numDigits="1" action="/api/ivr/keypress" method="POST">
      <Say language="hi-IN" voice="Polly.Aditi">
        ${greeting} LaborLink helpline mein swagat hai.
        Kaam ka hisaab ke liye 1 dabaye.
        BOCW status ke liye 2 dabaye.
        Vivad ke liye 3 dabaye.
        Advance ke liye 4 dabaye.
        Emergency ke liye 5 dabaye.
        Agent se baat ke liye 6 dabaye.
      </Say>
    </Gather>
    <Say language="hi-IN" voice="Polly.Aditi">
      Koi jawab nahi mila. Phir try karein.
    </Say>
  `));
});

// ─── POST /api/ivr/keypress ───────────────────────────────
router.post('/keypress', async (req, res) => {
  res.set('Content-Type', 'text/xml');

  const digit = req.body.Digits;
  const from  = (req.body.From || '').replace('+91', '').replace('+', '');
  const worker = await Worker.findOne({ phone: from });

  console.log(`📞 IVR keypress: ${digit} from ${from}`);

  // ── 1: Kaam ka hisaab ──────────────────────────────
  if (digit === '1') {
    if (!worker) {
      return res.send(twiml(
        say('Aapka number register nahi hai. CSC agent se miliye.')
      ));
    }

    const wages = await Wages.find({ workerId: worker.workerId })
      .sort({ date: -1 })
      .limit(5);

    const totalEarned = wages.reduce((s, w) => s + (w.netPay || 0), 0);
    const lastWage = wages[0];

    const speech = worker
      ? `Aapne ab tak ${wages.length} din kaam kiya. ` +
        `Kul kamai: ${totalEarned} rupaye. ` +
        `Aakhri payment: ${lastWage ? lastWage.netPay + ' rupaye, ' + lastWage.date : 'koi nahi'}.`
      : 'Koi kamai record nahi mili.';

    return res.send(twiml(say(speech)));
  }

  // ── 2: BOCW Status ─────────────────────────────────
  if (digit === '2') {
    if (!worker) {
      return res.send(twiml(say('Aapka number register nahi hai.')));
    }

    const days = worker.bocwDays || 0;
    const left = Math.max(0, 90 - days);
    const enrolled = worker.bocwEnrolled;

    let speech;
    if (enrolled) {
      speech = `${worker.name.split(' ')[0]} bhai, aap BOCW mein enrolled hain. Badhai ho!`;
    } else if (days >= 90) {
      speech = `${worker.name.split(' ')[0]} bhai, aap BOCW ke liye eligible hain! ` +
        `CSC centre jaiye aur enroll kariye.`;
    } else {
      speech = `${worker.name.split(' ')[0]} bhai, aapne ${days} din kaam kiya. ` +
        `Sirf ${left} din aur chahiye BOCW ke liye.`;
    }

    return res.send(twiml(say(speech)));
  }

  // ── 3: Vivad ───────────────────────────────────────
  if (digit === '3') {
    if (!worker) {
      return res.send(twiml(say('Aapka number register nahi hai.')));
    }

    return res.send(twiml(`
      <Gather numDigits="12" action="/api/ivr/dispute" method="POST" finishOnKey="#">
        <Say language="hi-IN" voice="Polly.Aditi">
          Apna receipt number daliye aur hash dabaye.
        </Say>
      </Gather>
    `));
  }

  // ── 4: Advance ─────────────────────────────────────
  if (digit === '4') {
    if (!worker) {
      return res.send(twiml(say('Aapka number register nahi hai.')));
    }

    try {
      // Get eligibility
      const Wages = require('../models/Wages');
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const wages = await Wages.find({
        workerId: worker.workerId,
        date: { $gte: startOfMonth.toISOString().slice(0, 10) },
      });
      const totalEarned = wages.reduce((s, w) => s + (w.netPay || 0), 0);
      const maxAllowed  = Math.floor(totalEarned * 0.5);

      if (maxAllowed <= 0) {
        return res.send(twiml(
          say('Abhi advance ke liye eligible nahi hain. Is mahine kamai kam hai.')
        ));
      }

      return res.send(twiml(
        say(
          `Aapki is mahine ki kamai ${totalEarned} rupaye hai. ` +
          `Maximum advance ${maxAllowed} rupaye mil sakta hai. ` +
          `Advance ke liye apne phone se LaborLink app use karein.`
        )
      ));
    } catch (err) {
      return res.send(twiml(say('Advance check mein dikkat aayi.')));
    }
  }

  // ── 5: Emergency SOS ───────────────────────────────
  if (digit === '5') {
    if (worker) {
      const io = req.app.get('io');
      await triggerSOS(worker.workerId, 'ivr', null, io);
    } else {
      console.log(`🚨 IVR SOS from unregistered number: ${from}`);
    }

    return res.send(twiml(
      say('Madad aa rahi hai. Jahaan hain waheen rahiye. Help raste mein hai.')
    ));
  }

  // ── 6: Agent callback ──────────────────────────────
  if (digit === '6') {
    if (worker) {
      // Store callback request
      try {
        const CallbackRequest = require('../models/CallbackRequest').catch(() => null);
        // Log it even if model doesn't exist
        console.log(`📞 Callback requested by ${worker.name} (${from})`);
        await sendSMS(from,
          '30 minute mein callback milegi. — LaborLink'
        );
      } catch (err) {
        console.log(`📞 Callback requested from ${from}`);
      }
    }

    return res.send(twiml(
      say('Aapki callback request darj ho gayi. 30 minute mein agent call karega.')
    ));
  }

  // ── Unknown digit ───────────────────────────────────
  return res.send(twiml(
    say('Galat number daba gaya. Phir se try karein.')
  ));
});

// ─── POST /api/ivr/dispute ────────────────────────────────
router.post('/dispute', async (req, res) => {
  res.set('Content-Type', 'text/xml');

  const from      = (req.body.From || '').replace('+91', '').replace('+', '');
  const receiptId = req.body.Digits;
  const worker    = await Worker.findOne({ phone: from });

  if (!worker || !receiptId) {
    return res.send(twiml(
      say('Worker ya receipt nahi mila. Phir try karein.')
    ));
  }

  try {
    const Wages = require('../models/Wages');
    const Dispute = require('../models/Dispute');
    const crypto = require('crypto');

    const receipt = await Wages.findOne({ receiptId });
    if (!receipt) {
      return res.send(twiml(say(`Receipt ${receiptId} nahi mila.`)));
    }

    const stateCode = worker.state?.slice(0, 2).toUpperCase() || 'KA';
    const disputeId = await Dispute.generateDisputeId(stateCode);

    const dispute = new Dispute({
      disputeId,
      workerId: worker.workerId,
      workerHash: crypto.createHash('sha256')
        .update(worker.workerId + receiptId).digest('hex'),
      anonymous: false,
      receiptId,
      siteId: receipt.siteId,
      contractorId: receipt.contractorId,
      stateCode,
      reason: 'wrong_amount',
      status: 'pending_auto_review',
      disputedAmount: receipt.netPay,
      currentDeadline: new Date(Date.now() + 2 * 60 * 60 * 1000),
      escalationHistory: [{ level: 'filed', startedAt: new Date() }],
    });
    await dispute.save();

    setTimeout(() => {
      require('../services/disputeService').autoReviewDispute(disputeId);
    }, 2 * 60 * 60 * 1000);

    return res.send(twiml(
      say(
        `Aapka vivad darj ho gaya. Reference number hai: ${disputeId
          .split('').join(' ')}. ` +
        `2 ghante mein SMS milega.`
      )
    ));

  } catch (err) {
    console.error('IVR dispute error:', err);
    return res.send(twiml(say('Vivad darj karne mein dikkat aayi.')));
  }
});

module.exports = router;
