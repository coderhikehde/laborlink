const express  = require('express');
const router   = express.Router();
const crypto   = require('crypto');
const Site     = require('../models/Site');

// GET /api/sites/:siteId/qr
router.get('/:siteId/qr', async (req, res) => {
  try {
    const site = await Site.findOne({ siteId: req.params.siteId.toUpperCase() });
    if (!site) return res.status(404).json({ success: false, message: 'Site not found' });

    if (!site.dailyQRCode || !site.dailyQRExpiry) {
      return res.status(400).json({ success: false, message: 'QR not generated yet. Try again.' });
    }

    if (new Date() > new Date(site.dailyQRExpiry)) {
      return res.status(400).json({ success: false, message: 'QR expired. New one generates at midnight.' });
    }

    const today = new Date().toISOString().slice(0, 10);
    const qrData = JSON.stringify({
      siteId: site.siteId,
      date:   today,
      hash:   site.dailyQRCode,
    });

    return res.json({
      success:    true,
      siteId:     site.siteId,
      siteName:   site.siteName,
      qrData,
      expiresAt:  site.dailyQRExpiry,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
