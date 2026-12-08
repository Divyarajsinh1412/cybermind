const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');

// Public endpoints
router.post('/login', authLimiter, authController.login);
router.post('/register', authLimiter, authController.register);
router.get('/sso/config', authController.getSsoConfig);
router.post('/sso/exchange', authLimiter, authController.ssoExchange);
router.get('/roles', authController.getRoles);
router.get('/organizations', authController.getOrganizations);

// Authenticated endpoints
router.get('/me', authenticateToken, authController.getMe);

module.exports = router;

