const Worker       = require('../models/Worker');
const Site         = require('../models/Site');
const Attendance   = require('../models/Attendance');
const Job          = require('../models/Job');
const Advance      = require('../models/Advance');
const Wages        = require('../models/Wages');
const { sendSMS, sendWageReceiptSMS } = require('../utils/smsService');
const { checkBOCWMilestone } = require('../services/bocwService');
const calculateWage = require('../utils/calculateWage');

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function formatTime(date) {
  return new Date(date).toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata'
  });
}

function extractPhone(req) {
  const body  = req.body  || {};
  const query = req.query || {};
  console.log('Query params:', JSON.stringify(query));
  console.log('Body params:', JSON.stringify(body));

  const raw =
    body.From   || query.From   ||
    body.from   || query.from   ||
    body.phone  || query.phone  ||
    body.number || query.number ||
    body.caller || query.caller ||
    Object.values(query)[0] ||
    Object.values(body)[0]  ||
    '';

  console.log('Raw phone value:', JSON.stringify(raw));
  const cleaned = String(raw).replace(/\D/g, '').slice(-10);
  console.log('Cleaned phone:', cleaned);
  return cleaned;
}

// ─── Get consecutive days worked ──────────────────────────────────────────────
async function getConsecutiveDays(workerId) {
  try {
    const records = await Attendance.find({
      workerId,
      status: { $in: ['present', 'late'] },
      checkIn: { $exists: true },
    }).sort({ date: -1 }).lean();

    if (!records.length) return 0;

    let consecutive = 0;
    let checkDate   = new Date();
    checkDate.setHours(0, 0, 0, 0);

    for (const record of records) {
      const recDate = new Date(record.date);
      recDate.setHours(0, 0, 0, 0);
      const diffDays = Math.round((checkDate - recDate) / (1000 * 60 * 60 * 24));

      if (diffDays <= 1) {
        consecutive++;
        checkDate = recDate;
      } else {
        break;
      }
    }
    return consecutive;
  } catch {
    return 0;
  }
}

// ─── Get agreed daily rate ─────────────────────────────────────────────────────
async function getAgreedRate(workerId, siteId) {
  try {
    const job = await Job.findOne({
      siteId,
      'matchedWorkers.workerId': workerId,
      'matchedWorkers.status':   'accepted',
      status: { $in: ['active', 'filled'] },
    }).lean();

    if (job) return job.dailyWage;
    console.warn(`⚠️  No job found for worker ${workerId} on site ${siteId}. Using default ₹480.`);
    return 480;
  } catch {
    return 480;
  }
}

// ─── Generate receipt ID ──────────────────────────────────────────────────────
function generateReceiptId(workerId) {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `LL${date}${workerId.slice(-6)}-${suffix}`;
}

// ─── Process checkout with wage calculation ───────────────────────────────────
async function processCheckout(worker, site, existing, io) {
  const checkOutTime = new Date();
  const hoursWorked  = parseFloat(((checkOutTime - existing.checkIn) / 3600000).toFixed(2));

  existing.checkOut    = checkOutTime;
  existing.hoursWorked = hoursWorked;
  await existing.save();

  // Get wage inputs
  const agreedDailyRate  = await getAgreedRate(worker.workerId, site.siteId);
  const consecutiveDays  = await getConsecutiveDays(worker.workerId);

  // Get pending advances
  const advances = await Advance.find({
    workerId: worker.workerId,
    status:   'pending_deduction',
  }).lean();
  const advanceDeducted = advances.reduce((sum, a) => sum + a.amount, 0);

  // Calculate wage
  const rawWage = calculateWage(
    existing.checkIn, checkOutTime,
    agreedDailyRate, advanceDeducted, consecutiveDays
  );

  // Cap advance deduction at gross pay so netPay never goes negative.
  // Un-deducted advance stays pending for future days.
  const cappedDeduction = Math.min(rawWage.advanceDeducted, rawWage.grossPay);
  const wage = {
    ...rawWage,
    advanceDeducted: cappedDeduction,
    netPay:          rawWage.grossPay - cappedDeduction,
  };

  // Create wage receipt
  const receiptId = generateReceiptId(worker.workerId);
  const today     = todayStr();

  await Wages.create({
    receiptId,
    workerId:             worker.workerId,
    siteId:               site.siteId,
    contractorId:         site.contractorId,
    attendanceId:         existing._id.toString(),
    date:                 today,
    checkInTime:          existing.checkIn,
    checkOutTime,
    agreedDailyRate,
    consecutiveDaysWorked:consecutiveDays,
    hoursWorked:          wage.hoursWorked,
    basePay:              wage.basePay,
    overtimePay:          wage.overtimePay,
    nightDiff:            wage.nightDiff,
    restDayBonus:         wage.restDayBonus,
    grossPay:             wage.grossPay,
    advanceDeducted:      wage.advanceDeducted,
    netPay:               wage.netPay,
    paymentStatus:        'pending',
    smsDelivered:         false,
    reminderSent6pm:      false,
  });

  // Mark advances as deducted (only the amount actually deducted this day)
  let remainingCapacity = wage.netPay;
  if (advances.length > 0) {
    for (const advance of advances) {
      if (remainingCapacity <= 0) break;
      const deductible = Math.min(advance.amount, remainingCapacity);
      remainingCapacity -= deductible;
      if (deductible >= advance.amount) {
        await Advance.updateOne(
          { _id: advance._id },
          { status: 'deducted', deductedFromReceiptId: receiptId, deductedAt: new Date() }
        );
      }
    }
  }

  console.log(`💰 Wage calculated: ₹${wage.netPay} for ${worker.name}`);

  // Send itemized wage receipt SMS
  const wageDoc = await Wages.findOne({ receiptId });
  const smsResult = await sendWageReceiptSMS(worker, wageDoc, site);
  if (smsResult.success) {
    await Wages.updateOne({ receiptId }, { smsDelivered: true });
  }

  if (io) {
    io.emit('attendance:update', {
      workerId:           worker.workerId,
      workerName:         worker.name,
      siteId:             site.siteId,
      status:             'checked_out',
      timestamp:          checkOutTime,
      hoursWorked:        wage.hoursWorked,
      netPay:             wage.netPay,
      verificationMethod: 'missed_call',
    });
  }

  return { wage, receiptId };
}

async function missedCallAttendance(req, res) {
  try {
    const phone = extractPhone(req);
    console.log(`📞 Missed call from: ${phone}`);

    if (!phone || phone.length < 10) {
      console.log('❌ Invalid phone number');
      return res.status(200).send('Invalid phone');
    }

    const worker = await Worker.findOne({ phone });
    if (!worker) {
      console.log(`CHECK 1 FAIL: ${phone} not registered`);
      await sendSMS(phone, 'Number registered nahi hai. CSC agent se milein. — LaborLink');
      return res.status(200).send('Unregistered');
    }
    console.log(`CHECK 1 PASS: ${worker.name}`);

    const site = await Site.findOne({ assignedWorkers: worker.workerId, isActive: true });
    if (!site) {
      console.log(`CHECK 2 FAIL: No active site`);
      await sendSMS(phone, `${worker.name} bhai, aaj koi active assignment nahi mili. — LaborLink`);
      return res.status(200).send('No site');
    }
    console.log(`CHECK 2 PASS: ${site.siteName}`);

    const today    = todayStr();
    const existing = await Attendance.findOne({ workerId: worker.workerId, date: today });

    if (existing && existing.checkIn && existing.checkOut) {
      console.log('Already complete today');
      await sendSMS(phone, `${worker.name} bhai, aaj ki haaziri pehle se complete hai. — LaborLink`);
      return res.status(200).send('Already complete');
    }

    const io = req.app.get('io');

    if (existing && existing.checkIn && !existing.checkOut) {
      await processCheckout(worker, site, existing, io);
      return res.status(200).send('Checked out');
    }

    // CHECKIN
    const checkInTime = new Date();
    await Attendance.create({
      workerId:           worker.workerId,
      siteId:             site.siteId,
      contractorId:       site.contractorId,
      date:               today,
      checkIn:            checkInTime,
      status:             'present',
      isLate:             false,
      verificationMethod: 'missed_call',
      cellTowerMatch:     true,
      supervisorVerified: false,
      otpVerified:        false,
      dualVerified:       false,
      bocwQualifying:     site.bocwRegistered,
      fraudFlags:         [],
      recordedOffline:    false,
      serverSyncedAt:     new Date(),
    });

    const timeStr = formatTime(checkInTime);
    await sendSMS(phone,
      `${worker.name} bhai, aapki haaziri ${timeStr} baje darj ho gayi.\nAaj ka kaam shuru. — LaborLink`
    );
    console.log(`✅ CHECK-IN: ${worker.name} at ${timeStr}`);

    if (site.bocwRegistered) {
      const updatedWorker = await Worker.findOneAndUpdate(
        { workerId: worker.workerId },
        { $inc: { bocwDays: 1 } },
        { new: true }
      );
      if (!updatedWorker.bocwMilestonesTriggered) updatedWorker.bocwMilestonesTriggered = [];
      await checkBOCWMilestone(updatedWorker, io);
      await updatedWorker.save();
    }

    if (io) {
      io.emit('attendance:update', {
        workerId:           worker.workerId,
        workerName:         worker.name,
        siteId:             site.siteId,
        status:             'checked_in',
        timestamp:          checkInTime,
        verificationMethod: 'missed_call',
        isLate:             false,
      });
    }

    return res.status(200).send('Checked in');

  } catch (err) {
    console.error('Attendance error:', err);
    return res.status(500).send('Error');
  }
}

async function simulateMissedCall(req, res) {
  try {
    const { workerId } = req.body;
    const worker = await Worker.findOne({ workerId });
    if (!worker) return res.status(404).json({ success: false, message: 'Worker not found' });

    const fakeReq = {
      body:  {},
      query: { From: worker.phone },
      app:   req.app,
    };

    let simResult = '';
    let simError  = null;
    const fakeRes = {
      status: (code) => ({
        send: (msg) => {
          if (code >= 400) simError = msg;
          simResult = msg;
        },
      }),
      send:   (msg) => { simResult = msg; },
      set:    () => {},
    };

    await missedCallAttendance(fakeReq, fakeRes);
    if (simError) throw new Error(`Simulation failed: ${simError}`);

    const attendance = await Attendance.findOne({
      workerId: worker.workerId,
      date: todayStr(),
    });

    const wage = await Wages.findOne({
      workerId: worker.workerId,
      date: todayStr(),
    });

    return res.json({
      success: true,
      message: `Simulated missed call for ${worker.name} (${simResult})`,
      worker:  { name: worker.name, phone: worker.phone },
      attendance,
      wage,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── Demo checkout: process the day's wage for a worker ────────────────────────
async function simulateCheckout(req, res) {
  try {
    const { workerId } = req.body;
    const worker = await Worker.findOne({ workerId });
    if (!worker) return res.status(404).json({ success: false, message: 'Worker not found' });

    const site = await Site.findOne({ assignedWorkers: worker.workerId, isActive: true });
    if (!site) return res.status(400).json({ success: false, message: 'No active site assignment found' });

    const existing = await Attendance.findOne({ workerId: worker.workerId, date: todayStr() });
    if (!existing || !existing.checkIn) {
      return res.status(400).json({ success: false, message: 'Worker has not checked in today. Run Missed Call first.' });
    }
    if (existing.checkOut) {
      return res.status(400).json({ success: false, message: 'Checkout already done for today. Wages already calculated.' });
    }

    const io = req.app.get('io');
    const { wage } = await processCheckout(worker, site, existing, io);

    return res.json({
      success: true,
      message: `Checkout done for ${worker.name}. Net pay: ₹${wage.netPay}`,
      netPay: wage.netPay,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

module.exports = { missedCallAttendance, simulateMissedCall, simulateCheckout };
