const Worker           = require('../models/Worker');
const generateWorkerId = require('../utils/generateWorkerId');

function isValidPhone(phone) {
  return /^[6-9]\d{9}$/.test(String(phone).trim());
}

function isValidAadhaarLast4(val) {
  return /^\d{4}$/.test(String(val).trim());
}

// ─── POST /api/workers/register ───────────────────────────────────────────────
async function registerWorker(req, res) {
  try {
    const {
      name, phone, aadhaarLast4, gender, skills, experienceLevel,
      language, district, state, emergencyContact1, emergencyContact2,
      upiId, bankAccount, travelRadius, registeredBy, consentRecord,
    } = req.body;

    const errors = {};

    if (!name || String(name).trim().length < 2)
      errors.name = 'Name is required and must be at least 2 characters.';

    if (!phone || !isValidPhone(phone))
      errors.phone = 'Phone must be a valid 10-digit Indian mobile number.';
    else {
      const existing = await Worker.findOne({ phone: String(phone).trim() });
      if (existing)
        errors.phone = `Phone ${phone} is already registered (Worker ID: ${existing.workerId}).`;
    }

    if (!aadhaarLast4 || !isValidAadhaarLast4(aadhaarLast4))
      errors.aadhaarLast4 = 'Aadhaar last 4 digits must be exactly 4 numeric digits.';

    if (!skills || !Array.isArray(skills) || skills.length === 0)
      errors.skills = 'At least one skill is required.';

    if (!emergencyContact1 || !emergencyContact1.phone)
      errors.emergencyContact1 = 'Emergency contact 1 phone is required.';
    else if (!isValidPhone(emergencyContact1.phone))
      errors.emergencyContact1 = 'Emergency contact 1 must be a valid 10-digit number.';
    else if (String(emergencyContact1.phone).trim() === String(phone).trim())
      errors.emergencyContact1 = 'Emergency contact phone must be different from worker phone.';

    if (!emergencyContact1 || !emergencyContact1.name)
      errors.emergencyContact1Name = 'Emergency contact 1 name is required.';

    if (!state || String(state).trim().length < 2)
      errors.state = 'State is required.';

    if (!district || String(district).trim().length < 2)
      errors.district = 'District is required.';

    if (Object.keys(errors).length > 0)
      return res.status(400).json({ success: false, errors });

    const workerId = await generateWorkerId(state, district);

    const worker = await Worker.create({
      workerId,
      name:            String(name).trim(),
      phone:           String(phone).trim(),
      aadhaarLast4:    String(aadhaarLast4).trim(),
      gender:          gender || null,
      skills:          skills.map((s) => String(s).trim().toLowerCase()),
      primarySkill:    skills[0] ? String(skills[0]).trim().toLowerCase() : null,
      experienceLevel: experienceLevel || null,
      language:        language || 'hindi',
      district:        String(district).trim().toLowerCase(),
      state:           String(state).trim().toLowerCase(),
      homeDistrict:    String(district).trim(),
      homeState:       String(state).trim(),
      emergencyContact1: {
        name:  String(emergencyContact1.name).trim(),
        phone: String(emergencyContact1.phone).trim(),
      },
      emergencyContact2: emergencyContact2?.phone
        ? { name: String(emergencyContact2.name || '').trim(), phone: String(emergencyContact2.phone).trim() }
        : undefined,
      upiId:             upiId ? String(upiId).trim() : null,
      bankAccountNumber: bankAccount ? String(bankAccount).trim() : null,
      travelRadius:      travelRadius ? Number(travelRadius) : 10,
      registrationPath:  registeredBy === 'self' ? 'self' : 'csc',
      consentRecord: {
        timestamp: consentRecord?.timestamp ? new Date(consentRecord.timestamp) : new Date(),
        language:  consentRecord?.language || language || 'hindi',
        method:    consentRecord?.method || 'agent_confirmed',
      },
      bocwDays: 0, bocwEnrolled: false, bocwMilestonesTriggered: [],
      schemeNudgeHistory: [], schemeNudgeOptOut: false, isActive: true,
    });

    return res.status(201).json({ success: true, workerId: worker.workerId, worker });
  } catch (err) {
    console.error('registerWorker error:', err);
    return res.status(500).json({ success: false, message: 'Server error during registration.', error: err.message });
  }
}

// ─── GET /api/workers/phone/:phone ────────────────────────────────────────────
async function getWorkerByPhone(req, res) {
  try {
    const { phone } = req.params;
    if (!isValidPhone(phone))
      return res.status(400).json({ success: false, message: 'Invalid phone number format.' });

    const worker = await Worker.findOne({ phone: String(phone).trim() }).lean();
    if (!worker)
      return res.status(404).json({ success: false, message: `No worker found with phone ${phone}.` });

    return res.json({ success: true, worker });
  } catch (err) {
    console.error('getWorkerByPhone error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── GET /api/workers/:workerId ───────────────────────────────────────────────
async function getWorkerById(req, res) {
  try {
    const { workerId } = req.params;
    const worker = await Worker.findOne({ workerId: String(workerId).trim().toUpperCase() }).lean();
    if (!worker)
      return res.status(404).json({ success: false, message: `No worker found with ID ${workerId}.` });

    return res.json({ success: true, worker });
  } catch (err) {
    console.error('getWorkerById error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── GET /api/workers/:workerId/public ────────────────────────────────────────
async function getWorkerPublicProfile(req, res) {
  try {
    const { workerId } = req.params;
    const worker = await Worker.findOne({ workerId: String(workerId).trim().toUpperCase() }).lean();
    if (!worker)
      return res.status(404).json({ success: false, message: `No worker found with ID ${workerId}.` });

    const yearsExperience = Math.floor(
      (Date.now() - new Date(worker.createdAt).getTime()) / (365.25 * 24 * 60 * 60 * 1000)
    );

    return res.json({
      success: true,
      worker: {
        name:            worker.name,
        workerId:        worker.workerId,
        skills:          worker.skills || [],
        primarySkill:    worker.primarySkill || null,
        experienceLevel: worker.experienceLevel || null,
        yearsExperience: Math.max(yearsExperience, 0),
      },
    });
  } catch (err) {
    console.error('getWorkerPublicProfile error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── PUT /api/workers/:workerId/phone ─────────────────────────────────────────
async function updateWorkerPhone(req, res) {
  try {
    const { workerId } = req.params;
    const { newPhone, aadhaarLast4, emergencyContactPhone } = req.body;

    const errors = {};
    if (!newPhone || !isValidPhone(newPhone))
      errors.newPhone = 'newPhone must be a valid 10-digit Indian mobile number.';
    if (!aadhaarLast4 || !isValidAadhaarLast4(aadhaarLast4))
      errors.aadhaarLast4 = 'aadhaarLast4 must be exactly 4 numeric digits.';
    if (!emergencyContactPhone || !isValidPhone(emergencyContactPhone))
      errors.emergencyContactPhone = 'emergencyContactPhone must be a valid 10-digit number.';

    if (Object.keys(errors).length > 0)
      return res.status(400).json({ success: false, errors });

    const worker = await Worker.findOne({ workerId: String(workerId).trim().toUpperCase() });
    if (!worker)
      return res.status(404).json({ success: false, message: `Worker ${workerId} not found.` });

    if (worker.aadhaarLast4 !== String(aadhaarLast4).trim())
      return res.status(403).json({ success: false, message: 'Aadhaar last 4 digits do not match our records.' });

    if (worker.emergencyContact1?.phone !== String(emergencyContactPhone).trim())
      return res.status(403).json({ success: false, message: 'Emergency contact phone does not match our records.' });

    const taken = await Worker.findOne({ phone: String(newPhone).trim(), workerId: { $ne: worker.workerId } });
    if (taken)
      return res.status(409).json({ success: false, message: `Phone ${newPhone} is already registered to another worker.` });

    if (!worker.phoneHistory) worker.phoneHistory = [];
    worker.phoneHistory.push({ oldPhone: worker.phone, changedAt: new Date(), changedBy: req.cscAgent?.id || 'csc_agent' });
    worker.phone = String(newPhone).trim();
    await worker.save();

    try {
      const { sendSMS } = require('../utils/smsService');
      await sendSMS(newPhone, `Aapka LaborLink number update ho gaya. ID: ${worker.workerId} — LaborLink`);
    } catch (smsErr) {
      console.warn('SMS failed (non-blocking):', smsErr.message);
    }

    return res.json({ success: true, message: 'Phone number updated successfully.', workerId: worker.workerId, newPhone: worker.phone });
  } catch (err) {
    console.error('updateWorkerPhone error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

module.exports = {
  registerWorker,
  getWorkerByPhone,
  getWorkerById,
  getWorkerPublicProfile,
  updateWorkerPhone,
};
