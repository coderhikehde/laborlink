const mongoose = require('mongoose');

// ── Write-once Contract Schema ────────────────────────────
const contractSchema = new mongoose.Schema({
  contractId:  { type: String, required: true, unique: true },
  workerId:    { type: String, required: true },
  jobId:       { type: String, required: true },
  siteId:      { type: String },
  contractorId:{ type: String },
  generatedAt: { type: Date, default: Date.now },
  worker: {
    name:             String,
    workerId:         String,
    skills:           [String],
    consentTimestamp: Date,
  },
  contractor: {
    businessName:  String,
    gstin:         String,
    gstinVerified: Boolean,
  },
  site: {
    siteName: String,
    address:  String,
  },
  terms: {
    role:              String,
    startDate:         Date,
    endDate:           Date,
    dailyWage:         Number,
    overtimeRate:      String,
    advanceTerms:      String,
    disputeResolution: String,
  },
  immutable:              { type: Boolean, default: true },
  editableAfterGeneration:{ type: Boolean, default: false },
}, {
  timestamps: true,
  collection: 'contracts',
});

// Write-once — no updates allowed
contractSchema.pre('save', async function() {
  if (!this.isNew) {
    throw new Error('Contracts are immutable and cannot be updated');
  }
});

const Contract = mongoose.models.Contract ||
  mongoose.model('Contract', contractSchema);

// ── Generate Contract ─────────────────────────────────────
async function generateContract(worker, job, site, contractor) {
  const count = await Contract.countDocuments();
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const contractId = `LBL-AGREE-${date}-${worker.workerId.slice(-6)}`;

  // Check if already exists
  const existing = await Contract.findOne({ contractId });
  if (existing) return { contractId, alreadyExists: true };

  const contract = new Contract({
    contractId,
    workerId:    worker.workerId,
    jobId:       job.jobId || job._id,
    siteId:      site?.siteId,
    contractorId:contractor?.contractorId,
    generatedAt: new Date(),
    worker: {
      name:             worker.name,
      workerId:         worker.workerId,
      skills:           worker.skills || [],
      consentTimestamp: worker.consentRecord?.timestamp || new Date(),
    },
    contractor: {
      businessName:  contractor?.businessName || contractor?.name,
      gstin:         contractor?.gstin,
      gstinVerified: contractor?.gstinVerified || false,
    },
    site: {
      siteName: site?.name,
      address:  site?.address,
    },
    terms: {
      role:      job.skill,
      startDate: job.startDate,
      endDate:   job.endDate || null,
      dailyWage: job.dailyWage,
      overtimeRate:      `Rs${((job.dailyWage / 8) * 1.5).toFixed(2)} per hour after 8 hours`,
      advanceTerms:      'Up to 50% of earned wages, zero interest',
      disputeResolution: 'Via LaborLink platform. Escalates to Labour Department if unresolved in 30 hours.',
    },
    immutable: true,
    editableAfterGeneration: false,
  });

  await contract.save();
  console.log(`📋 Contract generated: ${contractId}`);

  return { contractId, contract };
}

module.exports = { generateContract, Contract };
