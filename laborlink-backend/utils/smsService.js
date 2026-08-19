const axios = require('axios');

const FAST2SMS_KEY = process.env.FAST2SMS_API_KEY;

function formatPhone(phone) {
  let cleaned = String(phone).trim().replace(/\D/g, '');
  if (cleaned.length > 10) cleaned = cleaned.slice(-10);
  return cleaned;
}

async function sendSMS(toPhone, message) {
  const cleanedPhone = formatPhone(toPhone);

  if (!FAST2SMS_KEY) {
    console.log(`📱 [SMS SIMULATED] To: ${cleanedPhone} | Msg: ${message}`);
    return { success: true, simulated: true };
  }

  try {
    // Fast2SMS URL encoded request for 'q' route
    const url = `https://www.fast2sms.com/dev/bulkV2?authorization=${FAST2SMS_KEY}&route=q&message=${encodeURIComponent(message)}&language=english&numbers=${cleanedPhone}`;
    
    const response = await axios.get(url);

    if (response.data && response.data.return === true) {
      console.log(`🚀 REAL SMS SENT to ${cleanedPhone}`);
      return { success: true, request_id: response.data.request_id };
    } else {
      console.error(`❌ Fast2SMS Error:`, response.data.message);
      return { success: false, error: response.data.message };
    }
  } catch (err) {
    console.error(`❌ SMS Error: ${err.response ? JSON.stringify(err.response.data) : err.message}`);
    return { success: false, error: err.message };
  }
}

async function sendWhatsApp(toPhone, message) {
  console.log(`📲 WhatsApp Simulated to ${toPhone}: ${message}`);
  return { success: true, simulated: true };
}

async function sendWageReceiptSMS(worker, wageData, site) {
  const hrs  = Math.floor(wageData.hoursWorked);
  const mins = Math.round((wageData.hoursWorked - hrs) * 60);
  const message = `LaborLink Wage Receipt: ${worker.name}. Aaj ki kamai: Rs. ${wageData.netPay}. Kaam ka samay: ${hrs}h ${mins}m. — LaborLink`;
  return await sendSMS(worker.phone, message);
}

module.exports = { sendSMS, sendWhatsApp, sendWageReceiptSMS };
