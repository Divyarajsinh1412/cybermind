const express = require('express');
const router = express.Router();
const preventionController = require('../controllers/preventionController');
const { authenticateToken } = require('../middleware/auth');
const { requireRoles } = require('../middleware/rbac');

router.use(authenticateToken);

// Prevention actions require IT Admin, Security Analyst, College Admin, or Super Admin
const preventionRoles = ['IT Administrator', 'Security Analyst', 'College Administrator', 'Super Administrator'];

router.post('/execute', requireRoles(preventionRoles), preventionController.executeAction);
router.get('/actions', requireRoles(preventionRoles), preventionController.getActions);

module.exports = router;

