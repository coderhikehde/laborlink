const cron = require('node-cron');
const Dispute = require('../models/Dispute');
const Worker = require('../models/Worker');
const Site = require('../models/Site');
const Contractor = require('../models/Contractor');
const { sendSMS } = require('../utils/smsService');
const { autoReviewDispute } = require('../services/disputeService');

async function checkDisputeEscalations() {
  console.log('⚖️ Running dispute escalation check...');
  const now = new Date();

  try {
    // ── Step 0: pending_auto_review → auto-review → supervisor ──
    const autoReviewDisputes = await Dispute.find({
      status: 'pending_auto_review',
      currentDeadline: { $lt: now },
    });

    for (const dispute of autoReviewDisputes) {
      await autoReviewDispute(dispute.disputeId);
    }

    // ── Step 1: pending_supervisor → pending_manager ──────
    const supervisorDisputes = await Dispute.find({
      status: 'pending_supervisor',
      currentDeadline: { $lt: now },
    });

    for (const dispute of supervisorDisputes) {
      const deadline = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
      dispute.status = 'pending_manager';
      dispute.currentDeadline = deadline;
      dispute.escalationHistory.push({
        level: 'manager',
        startedAt: now,
        deadline,
      });
      await dispute.save();

      const worker = await Worker.findOne({ workerId: dispute.workerId });
      const site = await Site.findOne({ siteId: dispute.siteId });

      // SMS to project manager
      if (site && site.projectManagerPhone) {
        await sendSMS(site.projectManagerPhone,
          `Vivad ${dispute.disputeId} escalate hua. 24 ghante mein resolve karein. ` +
          `Worker: ${worker ? worker.name : 'Unknown'}, Amount: ₹${dispute.disputedAmount}. — LaborLink`
        );
      }

      // SMS to worker
      if (worker) {
        await sendSMS(worker.phone,
          `Aapka vivad ${dispute.disputeId} Project Manager ko bheja gaya. ` +
          `24 ghante mein jawab milega. — LaborLink`
        );
      }

      console.log(`📈 Dispute ${dispute.disputeId} escalated to manager`);
    }

    // ── Step 2: pending_manager → govt_escalated ──────────
    const managerDisputes = await Dispute.find({
      status: 'pending_manager',
      currentDeadline: { $lt: now },
    });

    for (const dispute of managerDisputes) {
      const year = new Date().getFullYear();
      const count = await Dispute.countDocuments({ status: 'govt_escalated' });
      const govtReference = `LD-${dispute.stateCode}-${year}-${String(count + 1).padStart(6, '0')}`;

      dispute.status = 'govt_escalated';
      dispute.govtReference = govtReference;
      dispute.escalationHistory.push({
        level: 'govt_escalated',
        startedAt: now,
        result: govtReference,
      });
      await dispute.save();

      // Update contractor trust score
      if (dispute.contractorId) {
        const contractor = await Contractor.findOne({ contractorId: dispute.contractorId });
        if (contractor) {
          contractor.govtEscalations = (contractor.govtEscalations || 0) + 1;
          // Reduce trust score
          contractor.trustScore = Math.max(0, (contractor.trustScore || 100) - 10);
          await contractor.save();

          // Add audit flag if 3+ escalations
          if (contractor.govtEscalations >= 3) {
            const AuditFlag = require('../models/AuditFlag');
            await AuditFlag.create({
              entityType: 'contractor',
              entityId: dispute.contractorId,
              reason: `${contractor.govtEscalations} govt escalations`,
              severity: 'high',
            });
            console.log(`🚨 Audit flag added for contractor ${dispute.contractorId}`);
          }
        }
      }

      // SMS to worker
      const worker = await Worker.findOne({ workerId: dispute.workerId });
      if (worker) {
        await sendSMS(worker.phone,
          `Aapki shikayat Labour Department ko bheji gayi. ` +
          `Reference: ${govtReference}. ` +
          `Status jaanne ke liye: 1800-XXX-XXXX pe call karein. — LaborLink`
        );
      }

      console.log(`🏛️ Dispute ${dispute.disputeId} escalated to govt. Ref: ${govtReference}`);
    }

    console.log(`✅ Escalation check done. Auto-review: ${autoReviewDisputes.length}, Supervisor: ${supervisorDisputes.length}, Manager: ${managerDisputes.length}`);

  } catch (err) {
    console.error('❌ Escalation cron error:', err);
  }
}

// Run every 30 minutes
function startDisputeEscalationCron() {
  cron.schedule('*/30 * * * *', checkDisputeEscalations);
  console.log('⚖️ Dispute escalation cron started (every 30 minutes)');
}

module.exports = { checkDisputeEscalations, startDisputeEscalationCron };
