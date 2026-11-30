const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');

// Public endpoints
router.post('/login', authController.login);
router.post('/register', authController.register);
router.get('/roles', authController.getRoles);
router.get('/organizations', authController.getOrganizations);

// Authenticated endpoints
router.get('/me', authenticateToken, authController.getMe);

module.exports = router;

