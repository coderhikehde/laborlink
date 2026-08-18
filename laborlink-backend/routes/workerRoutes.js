const express = require('express');
const router  = express.Router();

const {
  registerWorker,
  getWorkerByPhone,
  getWorkerById,
  getWorkerPublicProfile,
  updateWorkerPhone,
} = require('../controllers/workerController');

function cscAgentAuth(req, res, next) {
  const cscKey = req.headers['x-csc-agent-key'];
  if (!cscKey || cscKey !== process.env.CSC_AGENT_KEY) {
    return res.status(401).json({ success: false, message: 'CSC agent authentication required.' });
  }
  req.cscAgent = { id: req.headers['x-csc-agent-id'] || 'unknown' };
  next();
}

router.post('/register',                     registerWorker);
router.get('/phone/:phone',                  getWorkerByPhone);
router.get('/:workerId/public',              getWorkerPublicProfile);
router.get('/:workerId',                     getWorkerById);
router.put('/:workerId/phone', cscAgentAuth, updateWorkerPhone);

module.exports = router;
