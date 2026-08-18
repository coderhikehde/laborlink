const Dispute = require('../models/Dispute');
const Wages = require('../models/Wages');
const Worker = require('../models/Worker');
const Site = require('../models/Site');
const { sendSMS } = require('../utils/smsService');

// ─── Re-run wage calculation ──────────────────────────────
function calculateWage({
  agreedDailyRate,
  hoursWorked,
  consecutiveDaysWorked,
  advanceDeducted,
  checkInTime,
  checkOutTime,
}) {
  const STANDARD_HOURS = 8;
  const OVERTIME_RATE = 1.5;
  const NIGHT_START = 22;
  const NIGHT_END = 6;

  // Base pay
  const hourlyRate = agreedDailyRate / STANDARD_HOURS;
  const regularHours = Math.min(hoursWorked, STANDARD_HOURS);
  const overtimeHours = Math.max(0, hoursWorked - STANDARD_HOURS);

  const basePay = Math.round(hourlyRate * regularHours);
  const overtimePay = Math.round(hourlyRate * OVERTIME_RATE * overtimeHours);

  // Night differential
  let nightDiff = 0;
  if (checkInTime && checkOutTime) {
    const checkIn = new Date(checkInTime);
    const hour = checkIn.getHours();
    if (hour >= NIGHT_START || hour < NIGHT_END) {
      nightDiff = Math.round(agreedDailyRate * 0.1);
    }
  }

  // Rest day bonus (7th consecutive day)
  const restDayBonus = consecutiveDaysWorked >= 7 ? agreedDailyRate : 0;

  const grossPay = basePay + overtimePay + nightDiff + restDayBonus;
  const netPay = Math.max(0, grossPay - (advanceDeducted || 0));

  return { basePay, overtimePay, nightDiff, restDayBonus, grossPay, netPay };
}

// ─── Auto Review Dispute ──────────────────────────────────
async function autoReviewDispute(disputeId) {
  console.log(`🔍 Auto-reviewing dispute: ${disputeId}`);

  try {
    const dispute = await Dispute.findOne({ disputeId });
    if (!dispute) return console.error(`❌ Dispute ${disputeId} not found`);

    // Get original receipt
    const receipt = await Wages.findOne({ receiptId: dispute.receiptId });
    if (!receipt) return console.error(`❌ Receipt ${dispute.receiptId} not found`);

    // Get worker
    const worker = await Worker.findOne({ workerId: dispute.workerId });
    const site = await Site.findOne({ siteId: dispute.siteId });

    // Re-calculate wage with original stored inputs
    const recalculated = calculateWage({
      agreedDailyRate: receipt.agreedDailyRate,
      hoursWorked: receipt.hoursWorked,
      consecutiveDaysWorked: receipt.consecutiveDaysWorked,
      advanceDeducted: receipt.advanceDeducted,
      checkInTime: receipt.checkInTime,
      checkOutTime: receipt.checkOutTime,
    });

    const storedNetPay = receipt.netPay;
    const recalcNetPay = recalculated.netPay;
    const difference = recalcNetPay - storedNetPay;

    console.log(`📊 Stored: ₹${storedNetPay} | Recalculated: ₹${recalcNetPay} | Diff: ₹${difference}`);

    if (Math.abs(difference) <= 1) {
      // ── No discrepancy → escalate to supervisor ──────────
      const deadline = new Date(Date.now() + 4 * 60 * 60 * 1000); // 4 hours

      dispute.status = 'pending_supervisor';
      dispute.currentDeadline = deadline;
      dispute.escalationHistory.push({
        level: 'supervisor',
        startedAt: new Date(),
        deadline,
      });
      await dispute.save();

      // SMS to worker
      if (worker) {
        await sendSMS(worker.phone,
          `System ne jaanch ki. Koi galti nahi mili. ` +
          `Supervisor ko bhej diya. 4 ghante mein jawab milega. — LaborLink`
        );
      }

      // SMS to supervisor
      if (site && site.supervisorPhone) {
        await sendSMS(site.supervisorPhone,
          `Vivad ${disputeId} aaya hai. 4 ghante mein jawab do. ` +
          `Dashboard check karein. — LaborLink`
        );
      }

      // Emit socket event
      console.log(`📤 Dispute ${disputeId} escalated to supervisor`);

    } else {
      // ── Discrepancy found → auto resolve ─────────────────
      const now = new Date();

      // Create supplemental wage record instead of modifying original
      const supplemental = new Wages({
        receiptId: `${receipt.receiptId}-SUPP`,
        workerId: receipt.workerId,
        siteId: receipt.siteId,
        contractorId: receipt.contractorId,
        attendanceId: receipt.attendanceId,
        date: receipt.date,
        checkInTime: receipt.checkInTime,
        checkOutTime: receipt.checkOutTime,
        agreedDailyRate: receipt.agreedDailyRate,
        consecutiveDaysWorked: receipt.consecutiveDaysWorked,
        hoursWorked: receipt.hoursWorked,
        basePay: 0,
        overtimePay: 0,
        nightDiff: 0,
        restDayBonus: 0,
        grossPay: difference,
        advanceDeducted: 0,
        netPay: difference,
        paymentStatus: 'pending',
        holdReason: `Supplemental payment for dispute ${disputeId}`,
      });
      await supplemental.save();

      dispute.status = 'auto_resolved';
      dispute.resolvedAmount = difference;
      dispute.escalationHistory.push({
        level: 'auto_review',
        result: 'discrepancy_found',
        difference,
        resolvedAt: now,
      });
      await dispute.save();

      // SMS to worker
      if (worker) {
        await sendSMS(worker.phone,
          `System ne ₹${difference} ki galti pakdi. ` +
          `Correction ho raha hai. Jald milega. — LaborLink`
        );
      }

      // SMS to contractor
      if (receipt.contractorId) {
        const Contractor = require('../models/Contractor');
        const contractor = await Contractor.findOne({ contractorId: receipt.contractorId });
        if (contractor && contractor.phone) {
          await sendSMS(contractor.phone,
            `Vivad ${disputeId}: ₹${difference} ki galti mili. ` +
            `Worker ko payment arrange karein. — LaborLink`
          );
        }
      }

      console.log(`✅ Dispute ${disputeId} auto-resolved. Difference: ₹${difference}`);
    }

  } catch (err) {
    console.error(`❌ autoReviewDispute error:`, err);
  }
}

module.exports = { autoReviewDispute, calculateWage };
