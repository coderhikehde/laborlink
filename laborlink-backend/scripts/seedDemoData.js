require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const Worker      = require('../models/Worker');
const Contractor  = require('../models/Contractor');
const Site        = require('../models/Site');
const Attendance  = require('../models/Attendance');
const Wages       = require('../models/Wages');
const Dispute     = require('../models/Dispute');
const WageRate    = require('../models/WageRate');

const RESET = process.argv.includes('--reset');

const CONTRACTOR_ID = 'DEMO-CONT-001';
const SITE_ID       = 'DEMO-SITE-001';

const WORKERS = [
  {
    workerId: 'LL-KA-BLR-000001',
    phone: '9000000001',
    name: 'Ramesh Kumar',
    language: 'hindi',
    skills: ['mason'],
    primarySkill: 'mason',
    experienceLevel: 'expert',
    bocwDays: 87,
    bocwEnrolled: false,
    bocwMilestonesTriggered: [1, 30, 60, 80],
    gender: 'male',
    upiId: 'ramesh@upi',
    district: 'bangalore',
    state: 'karnataka',
    emergencyContact1: { name: 'Sunita Kumar', phone: '9000000099' },
    consentRecord: { timestamp: new Date(), language: 'hindi', method: 'agent_confirmed' },
    bankAccountVerified: true,
    travelRadius: 10,
  },
  {
    workerId: 'LL-KA-BLR-000002',
    phone: '9000000002',
    name: 'Priya Sundaram',
    language: 'tamil',
    skills: ['helper', 'painter'],
    primarySkill: 'helper',
    experienceLevel: 'beginner',
    bocwDays: 45,
    bocwEnrolled: false,
    gender: 'female',
    upiId: 'priya@upi',
    district: 'bangalore',
    state: 'karnataka',
    emergencyContact1: { name: 'Meena S', phone: '9000000098' },
    consentRecord: { timestamp: new Date(), language: 'tamil', method: 'keypress' },
    bankAccountVerified: true,
    travelRadius: 10,
  },
  {
    workerId: 'LL-KA-BLR-000003',
    phone: '9000000003',
    name: 'Suresh Yadav',
    language: 'hindi',
    skills: ['electrician'],
    primarySkill: 'electrician',
    experienceLevel: 'intermediate',
    bocwDays: 91,
    bocwEnrolled: false,
    gender: 'male',
    upiId: 'suresh@upi',
    district: 'bangalore',
    state: 'karnataka',
    emergencyContact1: { name: 'Ramkali Yadav', phone: '9000000097' },
    consentRecord: { timestamp: new Date(), language: 'hindi', method: 'keypress' },
    bankAccountVerified: false,
    travelRadius: 20,
  },
];

const DUMMY_WORKERS = [
  { workerId: 'LL-KA-BLR-000004', phone: '9000000004', name: 'Arun Singh',   primarySkill: 'helper',     language: 'hindi', skills: ['helper'],     experienceLevel: 'beginner', gender: 'male',   district: 'bangalore', state: 'karnataka', bocwDays: 10, emergencyContact1: { name: 'EC4', phone: '9100000004' } },
  { workerId: 'LL-KA-BLR-000005', phone: '9000000005', name: 'Kavitha R',    primarySkill: 'painter',    language: 'tamil', skills: ['painter'],    experienceLevel: 'intermediate', gender: 'female', district: 'bangalore', state: 'karnataka', bocwDays: 20, emergencyContact1: { name: 'EC5', phone: '9100000005' } },
  { workerId: 'LL-KA-BLR-000006', phone: '9000000006', name: 'Mahesh Babu',  primarySkill: 'mason',      language: 'telugu', skills: ['mason'],     experienceLevel: 'expert',  gender: 'male',   district: 'bangalore', state: 'karnataka', bocwDays: 55, emergencyContact1: { name: 'EC6', phone: '9100000006' } },
  { workerId: 'LL-KA-BLR-000007', phone: '9000000007', name: 'Lakshmi D',    primarySkill: 'helper',     language: 'kannada', skills: ['helper'],   experienceLevel: 'beginner', gender: 'female', district: 'bangalore', state: 'karnataka', bocwDays: 5,  emergencyContact1: { name: 'EC7', phone: '9100000007' } },
  { workerId: 'LL-KA-BLR-000008', phone: '9000000008', name: 'Dinesh Patel', primarySkill: 'carpenter',  language: 'gujarati', skills: ['carpenter'], experienceLevel: 'intermediate', gender: 'male', district: 'bangalore', state: 'karnataka', bocwDays: 33, emergencyContact1: { name: 'EC8', phone: '9100000008' } },
];

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function receiptId(workerId, date) {
  return `LL${date.replace(/-/g, '')}${workerId.slice(-6)}`;
}

function pastDateStr(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

function shiftCheckIn(dateStr, hour = 7, min = 0) {
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  d.setUTCHours(hour - 5, min - 30, 0, 0);
  return d;
}

function shiftCheckOut(dateStr, hour = 17, min = 0) {
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  d.setUTCHours(hour - 5, min - 30, 0, 0);
  return d;
}

function buildWage(workerId, dateStr, dayIndex, agreedRate) {
  const ci = shiftCheckIn(dateStr);
  const co = shiftCheckOut(dateStr);
  const hoursWorked = 10;
  const hourlyRate = agreedRate / 8;
  const basePay = Math.round(8 * hourlyRate);
  const overtimePay = Math.round(2 * hourlyRate * 1.5);
  const nightDiff = 0;
  const restDayBonus = dayIndex >= 7 && dayIndex % 7 === 0 ? agreedRate : 0;
  const grossPay = basePay + overtimePay + nightDiff + restDayBonus;
  const advanceDeducted = 0;
  const netPay = grossPay - advanceDeducted;
  return {
    receiptId: receiptId(workerId, dateStr),
    workerId,
    siteId: SITE_ID,
    contractorId: CONTRACTOR_ID,
    attendanceId: `ATT-${workerId}-${dateStr}`,
    date: dateStr,
    checkInTime: ci,
    checkOutTime: co,
    agreedDailyRate: agreedRate,
    consecutiveDaysWorked: dayIndex,
    hoursWorked,
    basePay,
    overtimePay,
    nightDiff,
    restDayBonus,
    grossPay,
    advanceDeducted,
    netPay,
    paymentStatus: 'paid',
    paidAt: co,
    smsDelivered: true,
    reminderSent6pm: false,
  };
}

async function deleteExisting() {
  console.log('🗑  Resetting demo data...');
  const allWorkerIds = [...WORKERS, ...DUMMY_WORKERS].map((w) => w.workerId);
  await Worker.deleteMany({ workerId: { $in: allWorkerIds } });
  await Contractor.deleteMany({ contractorId: CONTRACTOR_ID });
  await Site.deleteMany({ siteId: SITE_ID });
  await Attendance.deleteMany({ siteId: SITE_ID });
  await Wages.deleteMany({ siteId: SITE_ID });
  await Dispute.deleteMany({ siteId: SITE_ID });
  await WageRate.deleteMany({ state: 'karnataka', district: 'bangalore' });
  console.log('✅ Reset complete');
}

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('🔌 Connected to MongoDB');

  if (RESET) await deleteExisting();

  // ── 1. Contractor ──────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('demo1234', 12);
  const contractor = await Contractor.findOneAndUpdate(
    { contractorId: CONTRACTOR_ID },
    {
      contractorId: CONTRACTOR_ID,
      businessName: 'Sharma Construction Pvt Ltd',
      ownerName: 'Rajesh Sharma',
      gstin: '27AABCS1429B1Z1',
      gstinVerified: true,
      gstinVerifiedAt: new Date(),
      phone: '9800000001',
      email: 'rajesh@sharmaconstruction.in',
      trustScore: 4.2,
      trustScoreBreakdown: {
        gstinVerified: 0.5,
        licenseVerified: 0.3,
        completedProjects: 0.3,
        cleanDisputeRecord: 0.2,
      },
      completedProjectsCount: 12,
      workerRating: {
        composite: 4.1,
        paymentTimeliness:  { avg: 4.2, count: 47 },
        siteSafety:         { avg: 3.8, count: 47 },
        supervisorBehavior: { avg: 4.3, count: 47 },
        totalRatings: 47,
      },
      totalDisputes: 3,
      upheldDisputes: 1,
      govtEscalations: 0,
      dpdpConsent: true,
      consentTimestamp: new Date(),
      passwordHash,
    },
    { upsert: true, new: true, runValidators: true }
  );
  console.log(`✅ Contractor: ${contractor.businessName}`);

  // ── 2. All workers ─────────────────────────────────────────────────────────
  const allWorkerDefs = [...WORKERS, ...DUMMY_WORKERS];
  for (const w of allWorkerDefs) {
    await Worker.findOneAndUpdate(
      { workerId: w.workerId },
      {
        ...w,
        consentRecord: w.consentRecord || {
          timestamp: new Date(),
          language: w.language,
          method: 'agent_confirmed',
        },
        travelRadius: w.travelRadius || 10,
        bocwMilestonesTriggered: w.bocwMilestonesTriggered || [],
        schemeNudgeHistory: [],
        schemeNudgeOptOut: false,
        registrationPath: 'csc',
        currentSiteId: SITE_ID,
        isActive: true,
      },
      { upsert: true, new: true, runValidators: false }
    );
    console.log(`✅ Worker: ${w.name} (${w.workerId})`);
  }

  // ── 3. Site ────────────────────────────────────────────────────────────────
  const allWorkerIds = allWorkerDefs.map((w) => w.workerId);
  const site = await Site.findOneAndUpdate(
    { siteId: SITE_ID },
    {
      siteId: SITE_ID,
      siteName: 'Hackathon Demo Site',
      contractorId: CONTRACTOR_ID,
      supervisorId: 'DEMO-SUP-001',
      projectManagerPhone: '9800000002',
      gpsCoordinates: { lat: 12.9716, lng: 77.5946 },
      geofenceRadius: 100,
      address: '123 Demo Road, Koramangala, Bangalore',
      district: 'bangalore',
      state: 'karnataka',
      shiftStart: '06:00',
      shiftEnd: '22:00',
      isActive: true,
      isPaused: false,
      bocwRegistered: true,
      assignedWorkers: allWorkerIds,
      requiredWorkers: { mason: 3, helper: 3, electrician: 2 },
      projectStart: new Date('2024-01-01'),
      projectEnd: new Date('2025-12-31'),
      heatAlertActive: false,
    },
    { upsert: true, new: true, runValidators: false }
  );
  console.log(`✅ Site: ${site.siteName}`);

  // ── 4. Past 5 days of attendance + wages for 3 main workers ───────────────
  const rateMap = { 'LL-KA-BLR-000001': 650, 'LL-KA-BLR-000002': 480, 'LL-KA-BLR-000003': 700 };
  for (const w of WORKERS) {
    for (let i = 5; i >= 1; i--) {
      const dateStr = pastDateStr(i);
      const ci = shiftCheckIn(dateStr);
      const co = shiftCheckOut(dateStr);
      const attId = `ATT-${w.workerId}-${dateStr}`;

      await Attendance.findOneAndUpdate(
        { workerId: w.workerId, date: dateStr },
        {
          workerId: w.workerId,
          siteId: SITE_ID,
          contractorId: CONTRACTOR_ID,
          date: dateStr,
          checkIn: ci,
          checkOut: co,
          hoursWorked: 10,
          status: 'present',
          isLate: false,
          verificationMethod: 'missed_call',
          supervisorVerified: true,
          otpVerified: true,
          dualVerified: true,
          cellTowerMatch: true,
          bocwQualifying: true,
          fraudFlags: [],
          recordedOffline: false,
          serverSyncedAt: new Date(),
        },
        { upsert: true, new: true, runValidators: false }
      );

      const wageData = buildWage(w.workerId, dateStr, 6 - i, rateMap[w.workerId]);
      wageData.attendanceId = attId;
      await Wages.findOneAndUpdate(
        { receiptId: wageData.receiptId },
        wageData,
        { upsert: true, new: true, runValidators: false }
      );
    }
    console.log(`✅ 5-day history seeded: ${w.name}`);
  }

  // ── 5. Today's attendance ──────────────────────────────────────────────────
  const today = todayStr();

  // Ramesh — NOT checked in (grey dot, for missed call demo)
  await Attendance.deleteMany({ workerId: 'LL-KA-BLR-000001', date: today });
  console.log('✅ Ramesh: no check-in today (grey dot ready for demo)');

  // Priya — checked in 7:02 AM (green dot)
  await Attendance.findOneAndUpdate(
    { workerId: 'LL-KA-BLR-000002', date: today },
    {
      workerId: 'LL-KA-BLR-000002',
      siteId: SITE_ID,
      contractorId: CONTRACTOR_ID,
      date: today,
      checkIn: shiftCheckIn(today, 7, 2),
      hoursWorked: 0,
      status: 'present',
      isLate: false,
      verificationMethod: 'missed_call',
      supervisorVerified: false,
      otpVerified: false,
      dualVerified: false,
      cellTowerMatch: true,
      bocwQualifying: false,
      fraudFlags: [],
      recordedOffline: false,
      serverSyncedAt: new Date(),
    },
    { upsert: true, new: true, runValidators: false }
  );
  console.log('✅ Priya: checked in 07:02 (green dot)');

  // Suresh — checked in 7:30 AM, late (yellow dot)
  await Attendance.findOneAndUpdate(
    { workerId: 'LL-KA-BLR-000003', date: today },
    {
      workerId: 'LL-KA-BLR-000003',
      siteId: SITE_ID,
      contractorId: CONTRACTOR_ID,
      date: today,
      checkIn: shiftCheckIn(today, 7, 30),
      hoursWorked: 0,
      status: 'late',
      isLate: true,
      verificationMethod: 'missed_call',
      supervisorVerified: false,
      otpVerified: false,
      dualVerified: false,
      cellTowerMatch: true,
      bocwQualifying: false,
      fraudFlags: [],
      recordedOffline: false,
      serverSyncedAt: new Date(),
    },
    { upsert: true, new: true, runValidators: false }
  );
  console.log('✅ Suresh: checked in 07:30 late (yellow dot)');

  // Dummy workers — 3 present (green), 2 absent (red)
  const dummyStatuses = [
    { id: 'LL-KA-BLR-000004', present: true,  hour: 6, min: 55 },
    { id: 'LL-KA-BLR-000005', present: true,  hour: 7, min: 10 },
    { id: 'LL-KA-BLR-000006', present: true,  hour: 7, min: 0  },
    { id: 'LL-KA-BLR-000007', present: false },
    { id: 'LL-KA-BLR-000008', present: false },
  ];

  for (const d of dummyStatuses) {
    if (d.present) {
      await Attendance.findOneAndUpdate(
        { workerId: d.id, date: today },
        {
          workerId: d.id, siteId: SITE_ID, contractorId: CONTRACTOR_ID,
          date: today, checkIn: shiftCheckIn(today, d.hour, d.min),
          hoursWorked: 0, status: 'present', isLate: false,
          verificationMethod: 'missed_call', cellTowerMatch: true,
          supervisorVerified: false, otpVerified: false, dualVerified: false,
          bocwQualifying: false, fraudFlags: [], recordedOffline: false,
          serverSyncedAt: new Date(),
        },
        { upsert: true, new: true, runValidators: false }
      );
    } else {
      await Attendance.deleteMany({ workerId: d.id, date: today });
    }
  }
  console.log('✅ Dummy workers: 3 green, 2 absent (red)');

  // ── 6. Active dispute for Priya ────────────────────────────────────────────
  const disputeDeadline = new Date(Date.now() + 2 * 60 * 60 * 1000);
  const priyaReceiptId  = receiptId('LL-KA-BLR-000002', pastDateStr(1));

  await Dispute.findOneAndUpdate(
    { disputeId: 'DEMO-DISP-001' },
    {
      disputeId:    'DEMO-DISP-001',
      receiptId:    priyaReceiptId,
      workerId:     'LL-KA-BLR-000002',
      workerHash:   'demo_hash_priya_001',
      siteId:       SITE_ID,
      contractorId: CONTRACTOR_ID,
      anonymous:    false,
      filingMethod: 'app',
      reason:       'wrong_amount',
      status:       'pending_supervisor',
      escalationHistory: [
        {
          level:       'auto_review',
          startedAt:   new Date(Date.now() - 2 * 60 * 60 * 1000),
          deadline:    new Date(Date.now() - 30 * 60 * 1000),
          completedAt: new Date(Date.now() - 30 * 60 * 1000),
          result:      'no_discrepancy_found',
          response:    'Formula matched. Escalated to supervisor.',
        },
        {
          level:     'supervisor',
          startedAt: new Date(Date.now() - 30 * 60 * 1000),
          deadline:  disputeDeadline,
          completedAt: null,
          result:    null,
          response:  null,
        },
      ],
    },
    { upsert: true, new: true, runValidators: false }
  );
  console.log('✅ Dispute: DEMO-DISP-001 (pending_supervisor, 2hr deadline)');

  // ── 7. Wage rates ──────────────────────────────────────────────────────────
  const wageRates = [
    { state: 'karnataka', district: 'bangalore', skill: 'mason',       minimumWage: 580, averageWage: 650, sampleSize: 120 },
    { state: 'karnataka', district: 'bangalore', skill: 'helper',      minimumWage: 420, averageWage: 480, sampleSize: 200 },
    { state: 'karnataka', district: 'bangalore', skill: 'electrician', minimumWage: 620, averageWage: 700, sampleSize: 80  },
  ];
  for (const wr of wageRates) {
    await WageRate.findOneAndUpdate(
      { state: wr.state, district: wr.district, skill: wr.skill },
      { ...wr, lastUpdated: new Date(), source: 'seed_demo' },
      { upsert: true, new: true, runValidators: true }
    );
  }
  console.log('✅ WageRates: mason / helper / electrician (Bangalore)');

  console.log('\n🎉 Demo seed complete!\n');
  console.log('  Contractor login → demo1234');
  console.log('  Site             → DEMO-SITE-001');
  console.log('  Ramesh (grey)    → 9000000001  BOCW day 87');
  console.log('  Priya  (green)   → 9000000002  Active dispute');
  console.log('  Suresh (yellow)  → 9000000003  BOCW eligible, no bank');
  console.log('  Dummy absent     → 9000000007, 9000000008\n');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err.message);
  process.exit(1);
});
