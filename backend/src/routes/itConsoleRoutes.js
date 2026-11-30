const express = require('express');
const router = express.Router();
const itController = require('../controllers/itConsoleController');
const { authenticateToken } = require('../middleware/auth');
const { requireRoles } = require('../middleware/rbac');

router.use(authenticateToken);

const itRoles = ['IT Administrator', 'Security Analyst', 'Super Administrator'];

// 1. SOC Overview & Metrics
router.get('/overview', requireRoles(itRoles), itController.getOverview);

// 2. Endpoints & Hardware Telemetry
router.get('/endpoints', requireRoles(itRoles), itController.getEndpoints);

// 3. Network Monitoring & Flows
router.get('/network-flows', requireRoles(itRoles), itController.getNetworkFlows);

// 4. Authentication Behavior Monitoring
router.get('/authentication-events', requireRoles(itRoles), itController.getAuthenticationEvents);

// 5. Running Processes & Endpoint Agent
router.get('/processes', requireRoles(itRoles), itController.getProcesses);

// 6. Threat Intelligence & MITRE ATT&CK
router.get('/threat-intel', requireRoles(itRoles), itController.getThreatIntel);

// 7. Dynamic Risk Reassessment
router.post('/risk-priority/:incidentId', requireRoles(itRoles), itController.updateRiskPriority);

// 8. Modular Firewall Integration Layer
router.get('/firewall/integrations', requireRoles(itRoles), itController.getFirewallIntegrations);
router.post('/firewall/test-connection', requireRoles(itRoles), itController.testFirewallConnection);

// 9. Compliance & Audit Logs
router.get('/audit-logs', requireRoles(itRoles), itController.getAuditLogs);

module.exports = router;
