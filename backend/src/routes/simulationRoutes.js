const express = require('express');
const router = express.Router();
const simulationController = require('../controllers/simulationController');
const { authenticateToken } = require('../middleware/auth');

router.use(authenticateToken);

router.post('/trigger', simulationController.triggerScenario);
router.post('/reset', simulationController.resetSimulation);

module.exports = router;

