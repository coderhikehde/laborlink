const OTP = require('../models/OTP');
const Worker = require('../models/Worker');
const { sendSMS } = require('../utils/smsService');

exports.sendOTP = async (req, res) => {
  const { phone } = req.body;
  if (!phone) return res.status(400).json({ message: 'Phone required' });

  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  try {
    await OTP.deleteMany({ phone });
    await OTP.create({ phone, otp });
    await sendSMS(phone, `LaborLink: Aapka login OTP ${otp} hai. Yeh 5 min ke liye valid hai.`);
    res.json({ success: true, message: 'OTP sent' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.verifyOTP = async (req, res) => {
  const { phone, otp } = req.body;
  try {
    const record = await OTP.findOne({ phone, otp });
    if (!record) return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });

    const worker = await Worker.findOne({ phone });
    await OTP.deleteMany({ phone });

    res.json({
      success: true,
      isRegistered: !!worker,
      worker: worker || null
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
