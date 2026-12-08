const express = require('express');
const router = express.Router();
const incidentController = require('../controllers/incidentController');
const { authenticateToken } = require('../middleware/auth');

router.use(authenticateToken);

router.get('/', incidentController.getAllIncidents);
router.get('/:id', incidentController.getIncidentById);
router.patch('/:id/status', incidentController.updateIncidentStatus);
router.post('/:id/notes', incidentController.addIncidentNote);
router.post('/alerts/:alertId/acknowledge', incidentController.acknowledgeAlert);

module.exports = router;

