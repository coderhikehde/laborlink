const express = require('express');
const router  = express.Router();
const { simulateMissedCall } = require('../controllers/attendanceController');

function demoAuth(req, res, next) {
  const password = req.headers['x-demo-password'];
  if (!password || password !== process.env.DEMO_PASSWORD) {
    return res.status(401).json({ success: false, message: 'Demo password required.' });
  }
  next();
}

router.post('/simulate-missed-call', demoAuth, simulateMissedCall);

module.exports = router;
