/**
 * CyberMind PTDL – Pre-Firewall Threat Detection Layer Routes
 */

const express = require('express');
const router = express.Router();
const ptdlController = require('../controllers/ptdlController');
const { authenticateToken } = require('../middleware/auth');
const { requireRoles } = require('../middleware/rbac');

router.use(authenticateToken);

const authorizedRoles = ['IT Administrator', 'Security Analyst', 'Super Administrator', 'Examiner', 'College Administrator'];

// 1. PTDL Overview
router.get('/overview', requireRoles(authorizedRoles), ptdlController.getOverview);

// 2. Threat Detections (10 Categories)
router.get('/detections', requireRoles(authorizedRoles), ptdlController.getDetections);
router.get('/detections/:id', requireRoles(authorizedRoles), ptdlController.getDetectionById);

// 3. Network Events (Live Flows)
router.get('/events', requireRoles(authorizedRoles), ptdlController.getNetworkEvents);

// 4. DNS Monitoring
router.get('/dns-monitoring', requireRoles(authorizedRoles), ptdlController.getDnsMonitoring);

// 5. Active Connections
router.get('/connections', requireRoles(authorizedRoles), ptdlController.getConnections);

// 6. Suspicious IPs & Threat Intel
router.get('/suspicious-ips', requireRoles(authorizedRoles), ptdlController.getSuspiciousIps);

// 7. Firewall Integrations & Adapters
router.get('/firewall-integrations', requireRoles(authorizedRoles), ptdlController.getFirewallIntegrations);
router.post('/firewall-integrations/test', requireRoles(authorizedRoles), ptdlController.testFirewallConnection);

// 8. Controlled SOAR Prevention Workflow
router.get('/prevention-requests', requireRoles(authorizedRoles), ptdlController.getPreventionRequests);
router.post('/prevention-requests/propose', requireRoles(authorizedRoles), ptdlController.proposePreventionRequest);
router.post('/prevention-requests/:id/confirm', requireRoles(authorizedRoles), ptdlController.confirmPreventionRequest);

// 9. Deployment Settings (Passive vs Inline Testbed)
router.post('/deployment-settings', requireRoles(authorizedRoles), ptdlController.updateDeploymentSettings);

// 10. Safe Isolated Testbed Simulation
router.post('/simulation/trigger', requireRoles(authorizedRoles), ptdlController.triggerSimulationScenario);

// 11. Audit History
router.get('/audit-history', requireRoles(authorizedRoles), ptdlController.getAuditHistory);

module.exports = router;
