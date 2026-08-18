const cron       = require('node-cron');
const Wages      = require('../models/Wages');
const Dispute    = require('../models/Dispute');
const Worker     = require('../models/Worker');
const Contractor = require('../models/Contractor');
const { sendSMS } = require('../utils/smsService');

let ioInstance = null;

async function checkUnpaidWorkers() {
  try {
    console.log('⏰ Running 6 PM payment reminder check...');
    const today = new Date().toISOString().slice(0, 10);

    const unpaidWages = await Wages.find({
      paymentStatus:   'pending',
      date:            today,
      reminderSent6pm: false,
    }).lean();

    if (unpaidWages.length === 0) {
      console.log('✅ No unpaid wages today.');
      return { count: 0 };
    }

    const byContractor = {};
    for (const wage of unpaidWages) {
      if (!byContractor[wage.contractorId]) byContractor[wage.contractorId] = [];
      byContractor[wage.contractorId].push(wage);
    }

    for (const [contractorId, wages] of Object.entries(byContractor)) {
      const contractor = await Contractor.findOne({ contractorId }).lean();
      if (!contractor) continue;

      const total      = wages.reduce((sum, w) => sum + w.netPay, 0);
      const workerList = [];

      for (const wage of wages) {
        const worker = await Worker.findOne({ workerId: wage.workerId }).lean();
        if (worker) workerList.push(`${worker.name} Rs${wage.netPay}`);
      }

      const sms =
`LaborLink: ${wages.length} workers ka payment pending hai aaj.
Workers: ${workerList.slice(0, 3).join(', ')}${workerList.length > 3 ? '...' : ''}
Kul: Rs${total}
Aaj raat tak pay karein.
— LaborLink`;

      await sendSMS(contractor.phone, sms);
      console.log(`📱 Reminder sent to contractor ${contractorId}`);

      const wageIds = wages.map((w) => w._id);
      await Wages.updateMany({ _id: { $in: wageIds } }, { reminderSent6pm: true });

      if (ioInstance) {
        ioInstance.emit('payment:reminder', {
          contractorId, unpaidCount: wages.length, totalAmount: total,
        });
      }
    }

    console.log(`✅ Payment reminders sent for ${unpaidWages.length} workers`);
    return { count: unpaidWages.length };
  } catch (err) {
    console.error('Payment reminder error:', err.message);
    return { error: err.message };
  }
}

async function checkOverduePayments() {
  try {
    console.log('⏰ Running overdue payment check...');

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().slice(0, 10);

    const overdueWages = await Wages.find({
      paymentStatus:    'pending',
      date:             { $lte: yesterdayStr },
      autoDisputeFiled: { $ne: true },
    }).lean();

    if (overdueWages.length === 0) {
      console.log('✅ No overdue payments.');
      return { count: 0 };
    }

    for (const wage of overdueWages) {
      const worker = await Worker.findOne({ workerId: wage.workerId }).lean();
      if (!worker) continue;

      const disputeId = `DISP-AUTO-${wage.receiptId}`;
      const existing  = await Dispute.findOne({ disputeId });
      if (existing) continue;

      await Dispute.create({
        disputeId,
        receiptId:    wage.receiptId,
        workerId:     wage.workerId,
        workerHash:   `auto_${wage.workerId}`,
        siteId:       wage.siteId,
        contractorId: wage.contractorId,
        anonymous:    false,
        filingMethod: 'auto_filed',
        reason:       'payment_not_received',
        status:       'pending_auto_review',
        escalationHistory: [{
          level:     'auto_review',
          startedAt: new Date(),
          deadline:  new Date(Date.now() + 2 * 60 * 60 * 1000),
        }],
      });

      await sendSMS(worker.phone,
        `Aapki ${wage.date} ki payment nahi mili. Humne aapki taraf se vivad darj kar diya. Reference: ${disputeId} — LaborLink`
      );

      await Wages.updateOne({ _id: wage._id }, { autoDisputeFiled: true });
      console.log(`⚠️  Auto dispute filed: ${disputeId} for ${worker.name}`);
    }

    console.log(`✅ Overdue check complete. ${overdueWages.length} processed.`);
    return { count: overdueWages.length };
  } catch (err) {
    console.error('Overdue check error:', err.message);
    return { error: err.message };
  }
}

function startPaymentReminderCron(io) {
  ioInstance = io;

  cron.schedule('0 18 * * *', () => {
    console.log('🕕 6 PM — Running payment reminder...');
    checkUnpaidWorkers();
  });

  cron.schedule('0 9 * * *', () => {
    console.log('🕘 9 AM — Running overdue payment check...');
    checkOverduePayments();
  });

  console.log('✅ Payment reminder crons scheduled');
}

module.exports = { checkUnpaidWorkers, checkOverduePayments, startPaymentReminderCron };
