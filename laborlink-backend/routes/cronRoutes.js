const express = require('express');
const router  = express.Router();
const { generateDailyQRCodes } = require('../cron/generateDailyQR');
const { checkUnpaidWorkers, checkOverduePayments } = require('../cron/paymentReminder');

router.post('/daily-qr-generate', async (req, res) => {
  const result = await generateDailyQRCodes();
  res.json(result);
});

router.post('/payment-reminder', async (req, res) => {
  await checkUnpaidWorkers();
  res.json({ success: true, message: 'Payment reminder sent' });
});

router.post('/overdue-check', async (req, res) => {
  await checkOverduePayments();
  res.json({ success: true, message: 'Overdue check complete' });
});

module.exports = router;
