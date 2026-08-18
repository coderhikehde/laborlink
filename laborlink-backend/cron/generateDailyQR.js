const crypto   = require('crypto');
const cron     = require('node-cron');
const Site     = require('../models/Site');

async function generateDailyQRCodes() {
  try {
    const today     = new Date().toISOString().slice(0, 10);
    const secret    = process.env.QR_SECRET_KEY || 'laborlink_qr_secret';
    const activeSites = await Site.find({ isActive: true });

    for (const site of activeSites) {
      const hash = crypto
        .createHash('sha256')
        .update(`${site.siteId}${today}${secret}`)
        .digest('hex');

      const midnight = new Date();
      midnight.setHours(23, 59, 59, 999);

      site.dailyQRCode   = hash;
      site.dailyQRExpiry = midnight;
      await site.save();
    }

    console.log(`✅ Generated QR for ${activeSites.length} sites`);
    return { success: true, count: activeSites.length };
  } catch (err) {
    console.error('QR generation error:', err.message);
    return { success: false, error: err.message };
  }
}

function startQRCron() {
  // Runs every day at midnight
  cron.schedule('0 0 * * *', () => {
    console.log('🕛 Running daily QR generation...');
    generateDailyQRCodes();
  });
  console.log('✅ Daily QR cron scheduled');
}

module.exports = { generateDailyQRCodes, startQRCron };
