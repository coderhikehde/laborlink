const express = require('express');
const router = express.Router();
const Worker = require('../models/Worker');
const Dispute = require('../models/Dispute');
const { sendSMS } = require('../utils/smsService');
const { triggerSOS } = require('../services/sosService');
const { handleSafetyReply } = require('../cron/womenSafetyCheck');
const schemeRules = require('../utils/schemeRules');

// ─── Pending Context Map ──────────────────────────────────
// Tracks what each worker is waiting to respond to
// { phone: { type: 'job_offer'|'advance'|'dispute_reason', jobId, workerId, ... } }
const pendingContext = new Map();

function setPending(phone, context) {
  pendingContext.set(phone, { ...context, setAt: new Date() });
}

function getPending(phone) {
  const ctx = pendingContext.get(phone);
  if (!ctx) return null;
  // Expire after 30 minutes
  const thirtyMin = 30 * 60 * 1000;
  if (Date.now() - new Date(ctx.setAt).getTime() > thirtyMin) {
    pendingContext.delete(phone);
    return null;
  }
  return ctx;
}

function clearPending(phone) {
  pendingContext.delete(phone);
}

// ─── POST /api/sms/incoming ───────────────────────────────
router.post('/incoming', async (req, res) => {
  try {
    // Twilio sends From and Body
    const from = (req.body.From || req.body.phone || '').replace('+91', '').replace('+', '');
    const rawMessage = (req.body.Body || req.body.message || '').trim();
    const message = rawMessage.toUpperCase();

    console.log(`\n📨 Incoming SMS from ${from}: "${rawMessage}"`);

    // Find worker by phone
    const worker = await Worker.findOne({ phone: from });

    // ── VIVAD [receiptId] ───────────────────────────────
    if (message.startsWith('VIVAD ')) {
      const receiptId = rawMessage.split(' ')[1]?.trim();
      if (!receiptId || !worker) {
        await sendSMS(from, 'Worker ya receipt nahi mila. — LaborLink');
        return res.send('OK');
      }

      try {
        const Wages = require('../models/Wages');
        const receipt = await Wages.findOne({ receiptId });
        if (!receipt) {
          await sendSMS(from, `Receipt ${receiptId} nahi mila. — LaborLink`);
          return res.send('OK');
        }

        const disputeId = await require('../models/Dispute').generateDisputeId(
          worker.state?.slice(0, 2).toUpperCase() || 'KA'
        );

        const dispute = new (require('../models/Dispute'))({
          disputeId,
          workerId: worker.workerId,
          workerHash: require('crypto').createHash('sha256')
            .update(worker.workerId + receiptId).digest('hex'),
          anonymous: false,
          receiptId,
          siteId: receipt.siteId,
          contractorId: receipt.contractorId,
          stateCode: worker.state?.slice(0, 2).toUpperCase() || 'KA',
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

        await sendSMS(from,
          `Vivad darj. Reference: ${disputeId}. ` +
          `2 ghante mein system jaanch karega. — LaborLink`
        );
      } catch (err) {
        await sendSMS(from, 'Vivad darj karne mein dikkat. Dobara try karein. — LaborLink');
      }
      return res.send('OK');
    }

    // ── STATUS [disputeId] ──────────────────────────────
    if (message.startsWith('STATUS ')) {
      const disputeId = rawMessage.split(' ')[1]?.trim().toUpperCase();
      const dispute = await Dispute.findOne({ disputeId });

      if (!dispute) {
        await sendSMS(from, `Vivad ${disputeId} nahi mila. — LaborLink`);
        return res.send('OK');
      }

      const now = Date.now();
      const timeRemaining = dispute.currentDeadline
        ? Math.max(0, Math.round((dispute.currentDeadline - now) / 60000))
        : null;

      const statusMap = {
        pending_auto_review: 'Auto review chal raha hai',
        pending_supervisor:  'Supervisor ke paas hai',
        pending_manager:     'Manager ke paas hai',
        govt_escalated:      'Govt ko bheja gaya',
        supervisor_resolved: 'Resolved',
        auto_resolved:       'Auto resolved',
      };

      const statusText = statusMap[dispute.status] || dispute.status;
      const timeText = timeRemaining !== null
        ? `${timeRemaining} minute mein next update`
        : 'Update pending';

      await sendSMS(from,
        `Vivad ${disputeId}: ${statusText}. ${timeText}. — LaborLink`
      );
      return res.send('OK');
    }

    // ── STOP ────────────────────────────────────────────
    if (message === 'STOP') {
      if (worker) {
        worker.schemeNudgeOptOut = true;
        await worker.save();
      }
      await sendSMS(from, 'SMS nudges band kar diye. — LaborLink');
      return res.send('OK');
    }

    // ── DELETE ──────────────────────────────────────────
    if (message === 'DELETE') {
      if (worker) {
        worker.deletionRequested = true;
        worker.deletionRequestedAt = new Date();
        await worker.save();
      }
      await sendSMS(from,
        'Deletion request darj. 30 din mein hoga. ' +
        'Data ke liye: 1800-XXX-XXXX. — LaborLink'
      );
      return res.send('OK');
    }

    // ── SKILL ───────────────────────────────────────────
    if (message === 'SKILL') {
      const nsdcRule = schemeRules.find(r => r.id === 'nsdc');
      const smsText = worker
        ? nsdcRule.sms(worker)
        : 'Free skill training ke liye: 56767 pe SKILL SMS karein. — LaborLink';
      await sendSMS(from, smsText);
      return res.send('OK');
    }

    // ── 1 — Context dependent ───────────────────────────
    if (message === '1') {
      // Check women safety reply first
      if (worker) {
        const handled = await handleSafetyReply(
          from, '1', req.app.get('io')
        );
        if (handled) return res.send('OK');
      }

      // Check pending context
      const ctx = getPending(from);

      if (ctx?.type === 'job_offer') {
        // Accept job
        const { acceptJob } = require('./jobRoutes');
        await acceptJob(worker.workerId, ctx.jobId);
        clearPending(from);
        await sendSMS(from, `Kaam accept kar liya! Job ${ctx.jobId}. — LaborLink`);
        return res.send('OK');
      }

      if (ctx?.type === 'advance_confirm') {
        // Confirm advance
        const Advance = require('../models/Advance');
        const advance = await Advance.findOne({
          workerId: worker.workerId,
          status: 'pending_deduction',
        }).sort({ createdAt: -1 });

        if (advance) {
          await sendSMS(from,
            `Advance ₹${advance.amount} confirm. Jald milega. — LaborLink`
          );
        }
        clearPending(from);
        return res.send('OK');
      }

      // Default — show help
      await sendSMS(from,
        'Kya confirm karna chahte hain? ' +
        'Job accept ke liye: 1 JOBID bhejein. — LaborLink'
      );
      return res.send('OK');
    }

    // ── 2 — Context dependent ───────────────────────────
    if (message === '2') {
      // Check women safety reply first
      if (worker) {
        const handled = await handleSafetyReply(
          from, '2', req.app.get('io')
        );
        if (handled) return res.send('OK');
      }

      // Check pending context
      const ctx = getPending(from);

      if (ctx?.type === 'job_offer') {
        // Decline job — ask for reason
        setPending(from, { ...ctx, type: 'decline_reason' });
        await sendSMS(from,
          'Kyon decline kiya? ' +
          '1: Tankhwah kam hai ' +
          '2: Door hai ' +
          '3: Pehle se kaam hai ' +
          '4: Koi aur wajah — LaborLink'
        );
        return res.send('OK');
      }

      // Default SOS trigger
      if (worker) {
        await triggerSOS(
          worker.workerId,
          'sms_reply_2',
          null,
          req.app.get('io')
        );
        await sendSMS(from, 'Madad aa rahi hai. — LaborLink');
      }
      return res.send('OK');
    }

    // ── Decline reason (1-4) ────────────────────────────
    if (['1', '2', '3', '4'].includes(message)) {
      const ctx = getPending(from);
      if (ctx?.type === 'decline_reason') {
        const reasons = {
          '1': 'Tankhwah kam hai',
          '2': 'Door hai',
          '3': 'Pehle se kaam hai',
          '4': 'Koi aur wajah',
        };
        console.log(`📋 Job decline reason from ${from}: ${reasons[message]}`);
        clearPending(from);
        await sendSMS(from,
          `Feedback mila. Dhanyavaad. ` +
          `Doosra kaam milne par batayenge. — LaborLink`
        );
        return res.send('OK');
      }
    }

    // ── Rating reply handler
    const { handleRatingReply, getRatingState } = require("../cron/ratingTrigger");
    const ratingHandled = await handleRatingReply(from, rawMessage);
    if (ratingHandled) return res.send("OK");

    // ── Unknown message ─────────────────────────────────
    await sendSMS(from,
      'LaborLink: ' +
      'VIVAD [ID], ' +
      'STATUS [ID], ' +
      'STOP, SKILL, ' +
      'ya 1800-XXX-XXXX pe call karein.'
    );

    return res.send('OK');

  } catch (err) {
    console.error('❌ SMS incoming error:', err);
    res.status(500).send('Error');
  }
});

// Export pending context helpers for use in other routes
module.exports = router;
module.exports.setPending = setPending;
module.exports.getPending = getPending;
module.exports.clearPending = clearPending;

// Note: Rating reply handler is integrated via ratingTrigger
// Import and use in the incoming SMS handler
