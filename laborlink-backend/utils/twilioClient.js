const twilio = require('twilio');

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken  = process.env.TWILIO_AUTH_TOKEN;
const fromPhone  = process.env.TWILIO_PHONE_NUMBER;

let client = null;

if (accountSid && authToken) {
  client = twilio(accountSid, authToken);
  console.log('✅ Twilio client initialized');
} else {
  console.warn('⚠️  Twilio credentials not found. SMS will be simulated.');
}

function formatPhone(phone) {
  let cleaned = String(phone).trim().replace(/\s+/g, '');
  if (cleaned.startsWith('+91')) return cleaned;
  if (cleaned.startsWith('91') && cleaned.length === 12) return '+' + cleaned;
  if (/^[6-9]\d{9}$/.test(cleaned)) return '+91' + cleaned;
  return cleaned;
}

async function sendSMS(toPhone, message) {
  const to = formatPhone(toPhone);

  if (!client) {
    console.log(`📱 [SMS SIMULATED] To: ${to}`);
    console.log(`   Message: ${message}`);
    return { success: true, simulated: true };
  }

  try {
    const result = await client.messages.create({
      body: `LaborLink: ${message}`,
      from: fromPhone,
      to:   to,
    });
    console.log(`📱 [SMS SENT] To: ${to} | SID: ${result.sid}`);
    return { success: true, sid: result.sid };
  } catch (err) {
    console.error(`📱 [SMS FAILED] To: ${to} | Error: ${err.message}`);
    return { success: false, error: err.message };
  }
}

module.exports = { client, sendSMS };
