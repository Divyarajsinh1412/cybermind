const express = require('express');
const router = express.Router();
const agentController = require('../controllers/agentController');
const { authenticateDevice } = require('../middleware/deviceAuth');
const {
  enrollmentLimiter,
  heartbeatLimiter,
  telemetryLimiter
} = require('../middleware/rateLimiter');

// Public enrollment & version manifest
router.post('/enroll', enrollmentLimiter, agentController.enrollAgent);
router.get('/version', agentController.getAgentVersion);

// Authenticated device telemetry endpoints (requires device credential + admin approval + active status)
router.post('/heartbeat', heartbeatLimiter, authenticateDevice, agentController.recordHeartbeat);
router.post('/telemetry', telemetryLimiter, authenticateDevice, agentController.ingestTelemetry);
router.post('/disconnect', authenticateDevice, agentController.disconnectAgent);
router.get('/config', authenticateDevice, agentController.getAgentConfig);

module.exports = router;
