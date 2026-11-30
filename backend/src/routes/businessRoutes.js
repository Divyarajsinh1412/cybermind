const express = require('express');
const router = express.Router();
const businessController = require('../controllers/businessController');
const { authenticateToken } = require('../middleware/auth');
const { requireRoles } = require('../middleware/rbac');

router.use(authenticateToken);

const businessRoles = ['Business Owner', 'Super Administrator', 'IT Administrator'];

// 1. Executive Dashboard & Plain-English Alerts
router.get('/overview', requireRoles(businessRoles), businessController.getOverview);
router.get('/alerts', requireRoles(businessRoles), businessController.getBusinessAlerts);
router.post('/alerts/:id/request-it-review', requireRoles(businessRoles), businessController.requestITReview);

// 2. Organization Onboarding
router.get('/onboarding', requireRoles(businessRoles), businessController.getOnboardingStatus);
router.post('/onboarding', requireRoles(businessRoles), businessController.saveOnboarding);

// 3. Business Asset Management
router.get('/assets', requireRoles(businessRoles), businessController.getBusinessAssets);
router.post('/assets', requireRoles(businessRoles), businessController.createBusinessAsset);
router.put('/assets/:id', requireRoles(businessRoles), businessController.updateBusinessAsset);
router.delete('/assets/:id', requireRoles(businessRoles), businessController.deleteBusinessAsset);

// 4. Executive Security Summaries & Reports
router.get('/summary', requireRoles(businessRoles), businessController.getSecuritySummary);
router.get('/report', requireRoles(businessRoles), businessController.getExecutiveReport);

// 5. Notification Routing Preferences
router.get('/notifications/preferences', requireRoles(businessRoles), businessController.getNotificationPreferences);
router.post('/notifications/preferences', requireRoles(businessRoles), businessController.updateNotificationPreferences);

module.exports = router;
