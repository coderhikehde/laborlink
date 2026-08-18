const Attendance = require('../models/Attendance');
const { haversineDistance } = require('./haversine');

// ─── Related Skills Map ───────────────────────────────────
const RELATED_SKILLS = {
  mason:       ['helper', 'construction'],
  helper:      ['mason', 'construction'],
  electrician: ['plumber', 'wireman'],
  plumber:     ['electrician', 'fitter'],
  carpenter:   ['welder', 'fabricator'],
  welder:      ['carpenter', 'fabricator'],
  painter:     ['helper', 'construction'],
  driver:      ['operator'],
  operator:    ['driver'],
};

// ─── District GPS Approximations ─────────────────────────
const DISTRICT_GPS = {
  'bangalore': { lat: 12.9716, lng: 77.5946 },
  'mysore':    { lat: 12.2958, lng: 76.6394 },
  'hubli':     { lat: 15.3647, lng: 75.1240 },
  'mangalore': { lat: 12.9141, lng: 74.8560 },
  'bellary':   { lat: 15.1394, lng: 76.9214 },
  'default':   { lat: 12.9716, lng: 77.5946 },
};

// ─── Get Consecutive Days ─────────────────────────────────
async function getConsecutiveDays(workerId) {
  const records = await Attendance.find({ workerId, checkIn: { $exists: true } })
    .sort({ date: -1 })
    .limit(30);

  if (records.length === 0) return 0;

  let streak = 0;
  let prevDate = null;

  for (const r of records) {
    const curr = new Date(r.date);
    if (!prevDate) {
      streak = 1;
      prevDate = curr;
      continue;
    }
    const diff = (prevDate - curr) / (1000 * 60 * 60 * 24);
    if (diff <= 1.5) {
      streak++;
      prevDate = curr;
    } else {
      break;
    }
  }
  return streak;
}

// ─── Calculate Skill Match ────────────────────────────────
function getSkillMatch(worker, requiredSkill) {
  const workerSkills = (worker.skills || []).map(s => s.toLowerCase());
  const required = requiredSkill.toLowerCase();

  // Exact match
  if (workerSkills.includes(required)) return 1.0;

  // Related skill match
  const related = RELATED_SKILLS[required] || [];
  if (workerSkills.some(s => related.includes(s))) return 0.5;

  return 0.0;
}

// ─── Calculate Distance Score ─────────────────────────────
function getDistanceScore(worker, site, travelRadius) {
  const workerDistrict = (worker.district || worker.city || 'default').toLowerCase();
  const workerGPS = DISTRICT_GPS[workerDistrict] || DISTRICT_GPS['default'];

  const siteGPS = {
    lat: site?.gpsCoordinates?.lat || 12.9716,
    lng: site?.gpsCoordinates?.lng || 77.5946,
  };

  const distKm = haversineDistance(
    workerGPS.lat, workerGPS.lng,
    siteGPS.lat, siteGPS.lng
  );

  const maxRadius = travelRadius || worker.travelRadius || 20;
  if (distKm > maxRadius) return 0.0;
  if (distKm < 2)  return 1.0;
  if (distKm < 5)  return 0.8;
  if (distKm < 10) return 0.5;
  if (distKm < 20) return 0.2;
  return 0.0;
}

// ─── Calculate Attendance Score ───────────────────────────
async function getAttendScore(workerId) {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const records = await Attendance.find({
    workerId,
    createdAt: { $gte: thirtyDaysAgo },
  });

  const daysAssigned = records.length;
  const daysAttended = records.filter(r => r.checkIn).length;

  if (daysAssigned === 0) return 0.5; // Unknown
  return daysAttended / daysAssigned;
}

// ─── Calculate Streak Bonus ───────────────────────────────
async function getStreakBonus(workerId) {
  const streak = await getConsecutiveDays(workerId);
  if (streak >= 10) return 1.0;
  if (streak >= 5)  return 0.6;
  if (streak >= 1)  return 0.3;
  return 0.0;
}

// ─── Calculate BOCW Priority ──────────────────────────────
function getBOCWPriority(worker) {
  const days = worker.bocwDays || 0;
  if (days >= 80 && days <= 89) return 1.0;
  if (days >= 60 && days <= 79) return 0.5;
  return 0.0;
}

// ─── Main Match Function ──────────────────────────────────
async function matchWorkersForJob(job, availableWorkers, site) {
  console.log(`\n🔍 Matching workers for job: ${job.jobId || job._id}`);
  console.log(`   Skill: ${job.skill} | Slots: ${job.slots} | Site: ${site?.name}`);

  const scored = [];

  for (const worker of availableWorkers) {
    const skillMatch    = getSkillMatch(worker, job.skill);
    const distanceScore = getDistanceScore(worker, site, job.travelRadius);
    const attendScore   = await getAttendScore(worker.workerId);
    const streakBonus   = await getStreakBonus(worker.workerId);
    const bocwPriority  = getBOCWPriority(worker);

    const finalScore =
      (skillMatch    * 0.40) +
      (distanceScore * 0.30) +
      (attendScore   * 0.15) +
      (streakBonus   * 0.10) +
      (bocwPriority  * 0.05);

    const scoreBreakdown = {
      skillMatch,
      distanceScore,
      attendScore,
      streakBonus,
      bocwPriority,
      finalScore: Math.round(finalScore * 100) / 100,
    };

    console.log(
      `   👷 ${worker.name} scored ${finalScore.toFixed(2)} ` +
      `| skill=${skillMatch}, dist=${distanceScore}, ` +
      `attend=${attendScore.toFixed(2)}, streak=${streakBonus}, bocw=${bocwPriority}`
    );

    scored.push({ worker, scoreBreakdown });
  }

  // Sort by finalScore descending
  scored.sort((a, b) => b.scoreBreakdown.finalScore - a.scoreBreakdown.finalScore);

  const topN = job.slots * 3;
  const topWorkers = scored.slice(0, topN);

  console.log(`\n✅ Top ${topWorkers.length} matched workers:`);
  topWorkers.forEach((w, i) => {
    console.log(`   ${i + 1}. ${w.worker.name} — ${w.scoreBreakdown.finalScore}`);
  });

  return topWorkers;
}

module.exports = { matchWorkersForJob };
