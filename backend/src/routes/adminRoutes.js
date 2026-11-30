const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticateToken } = require('../middleware/auth');
const { requireRoles } = require('../middleware/rbac');

router.use(authenticateToken);

const adminRoles = ['Super Administrator', 'IT Administrator'];

// Organization Multi-Tenant Management
router.get('/organizations', requireRoles(adminRoles), adminController.getOrganizations);
router.post('/organizations', requireRoles(adminRoles), adminController.createOrganization);
router.put('/organizations/:id', requireRoles(adminRoles), adminController.updateOrganization);

// User Directory Management
router.get('/users', requireRoles(adminRoles), adminController.getUsers);
router.post('/users', requireRoles(adminRoles), adminController.createUser);
router.put('/users/:id', requireRoles(adminRoles), adminController.updateUser);
router.delete('/users/:id', requireRoles(adminRoles), adminController.deleteUser);

// Roles & System Permissions
router.get('/roles', requireRoles(adminRoles), adminController.getRoles);

// Policies & Detection Thresholds
router.get('/policies', requireRoles(adminRoles), adminController.getSecurityPolicies);
router.post('/policies', requireRoles(adminRoles), adminController.updateSecurityPolicies);

// Integrations
router.get('/integrations', requireRoles(adminRoles), adminController.getSystemIntegrations);

module.exports = router;
