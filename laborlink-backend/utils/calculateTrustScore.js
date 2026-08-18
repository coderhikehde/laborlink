// ─── Calculate Contractor Trust Score ────────────────────
function calculateTrustScore(contractor) {
  let score = 3.0; // base score

  // Positive factors
  if (contractor.gstinVerified)   score += 0.5;
  if (contractor.licenseVerified) score += 0.5;
  if ((contractor.completedProjectsCount || 0) > 10) score += 0.3;

  // Zero upheld disputes bonus
  if ((contractor.upheldDisputes || 0) === 0) score += 0.2;

  // Worker rating bonus
  const composite = contractor.workerRating?.composite || 0;
  if (composite >= 4.5) score += 0.3;
  else if (composite >= 4.0) score += 0.2;
  else if (composite >= 3.5) score += 0.1;

  // Subtract for upheld disputes (capped at -2.0)
  const disputePenalty = Math.min((contractor.upheldDisputes || 0) * 0.5, 2.0);
  score -= disputePenalty;

  // Subtract for govt escalations
  score -= (contractor.govtEscalations || 0) * 1.0;

  // Blacklist penalty
  if (contractor.isBlacklisted) score -= 2.0;

  // Low rating penalty
  if (composite < 2.5 && (contractor.workerRating?.totalRatings || 0) > 10) {
    score -= 0.5;
  }

  // Clamp to 0-5
  score = Math.max(0, Math.min(5, score));

  return parseFloat(score.toFixed(1));
}

module.exports = { calculateTrustScore };
