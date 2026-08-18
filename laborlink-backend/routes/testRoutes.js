const express = require('express');
const router = express.Router();
const { sendSMS } = require('../utils/smsService');

router.get('/sms', async (req, res) => {
  const testPhone = req.query.phone;
  if (!testPhone) return res.status(400).json({ error: "Missing phone parameter" });
  
  const result = await sendSMS(testPhone, 'LaborLink Test: Registration working for keypad workers! 🎉');
  res.json(result);
});

module.exports = router;
