const Worker = require('../models/Worker');

// ─── State code map ───────────────────────────────────────────────────────────
const STATE_CODES = {
  'andhra pradesh':       'AP',
  'arunachal pradesh':    'AR',
  'assam':                'AS',
  'bihar':                'BR',
  'chhattisgarh':         'CG',
  'goa':                  'GA',
  'gujarat':              'GJ',
  'haryana':              'HR',
  'himachal pradesh':     'HP',
  'jharkhand':            'JH',
  'karnataka':            'KA',
  'kerala':               'KL',
  'madhya pradesh':       'MP',
  'maharashtra':          'MH',
  'manipur':              'MN',
  'meghalaya':            'ML',
  'mizoram':              'MZ',
  'nagaland':             'NL',
  'odisha':               'OD',
  'punjab':               'PB',
  'rajasthan':            'RJ',
  'sikkim':               'SK',
  'tamil nadu':           'TN',
  'telangana':            'TS',
  'tripura':              'TR',
  'uttar pradesh':        'UP',
  'uttarakhand':          'UK',
  'west bengal':          'WB',
  'delhi':                'DL',
  'jammu and kashmir':    'JK',
  'ladakh':               'LA',
  'chandigarh':           'CH',
  'puducherry':           'PY',
  'andaman and nicobar':  'AN',
  'dadra and nagar haveli':'DN',
  'lakshadweep':          'LD',
};

/**
 * Derives a 2-letter state code.
 * Uses the STATE_CODES lookup first; falls back to first 2 letters uppercase.
 */
function getStateCode(state) {
  if (!state) return 'XX';
  const key = state.trim().toLowerCase();
  return STATE_CODES[key] || state.trim().slice(0, 2).toUpperCase();
}

/**
 * Derives a 3-letter district code.
 * First 3 letters of district name, uppercase.
 */
function getDistrictCode(district) {
  if (!district) return 'XXX';
  return district.trim().slice(0, 3).toUpperCase();
}

/**
 * generateWorkerId(state, district)
 * Queries the Worker collection to count existing workers in the same
 * state+district and returns a formatted Worker ID.
 *
 * Format: LL-[STATE_CODE]-[DISTRICT_CODE]-[SEQUENTIAL_6_DIGIT]
 * Example: LL-MH-PUN-004521
 *
 * @param {string} state    - Full state name (e.g. "Maharashtra")
 * @param {string} district - Full district name (e.g. "Pune")
 * @returns {Promise<string>} formatted Worker ID
 */
async function generateWorkerId(state, district) {
  const stateCode    = getStateCode(state);
  const districtCode = getDistrictCode(district);

  // Count workers already in this state+district (case-insensitive)
  const count = await Worker.countDocuments({
    state:    state.trim().toLowerCase(),
    district: district.trim().toLowerCase(),
  });

  const sequential = String(count + 1).padStart(6, '0');

  return `LL-${stateCode}-${districtCode}-${sequential}`;
}

module.exports = generateWorkerId;
