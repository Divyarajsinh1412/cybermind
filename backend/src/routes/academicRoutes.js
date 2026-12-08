const express = require('express');
const router = express.Router();
const academicController = require('../controllers/academicController');
const workstationController = require('../controllers/workstationController');
const { authenticateToken } = require('../middleware/auth');
const { requireRoles } = require('../middleware/rbac');
const { enrollmentLimiter } = require('../middleware/rateLimiter');

// All academic routes require authentication
router.use(authenticateToken);

// Role tiers for Academic Guardian
const academicRoles = [
  'Examiner',
  'College Administrator',
  'College IT Administrator',
  'Security Analyst',
  'Super Administrator'
];
const adminRoles = ['College Administrator', 'College IT Administrator', 'Super Administrator'];
const studentReadRoles = ['Student', ...academicRoles];

// Student self-service status portal (strictly scoped to caller's own identity & auth audit events)
router.get('/student-portal', requireRoles(studentReadRoles), workstationController.getStudentSelfPortal);

// Dashboard, Live Monitoring & Seating Map
router.get('/overview', requireRoles(academicRoles), academicController.getOverview);
router.get('/monitoring/live', requireRoles(academicRoles), workstationController.getMonitoringLive);
router.get('/network-info', requireRoles(academicRoles), workstationController.getNetworkInfo);
router.get('/lab-systems', requireRoles(academicRoles), academicController.getLabSystems);

// Laboratory Management CRUD
router.get('/labs', requireRoles(academicRoles), workstationController.getLabs);
router.post('/labs', requireRoles(adminRoles), workstationController.createLab);
router.put('/labs/:id', requireRoles(adminRoles), workstationController.updateLab);
router.delete('/labs/:id', requireRoles(adminRoles), workstationController.deleteLab);

// Student Directory Management
router.get('/students', requireRoles(academicRoles), academicController.getStudents);
router.post('/students', requireRoles(academicRoles), academicController.createStudent);
router.put('/students/:id', requireRoles(academicRoles), academicController.updateStudent);
router.delete('/students/:id', requireRoles(academicRoles), academicController.deleteStudent);

// Workstation Management, Approval Lifecycle & One-Time Enrollment Tokens
router.post('/workstations', requireRoles(academicRoles), academicController.createWorkstation);
router.put('/workstations/:id', requireRoles(academicRoles), academicController.updateWorkstation);
router.delete('/workstations/:id', requireRoles(academicRoles), academicController.deleteWorkstation);
router.get('/workstations/:id/details', requireRoles(academicRoles), workstationController.getWorkstationDetails);
router.post('/workstations/:id/approve', requireRoles(adminRoles), workstationController.approveWorkstation);
router.post('/workstations/:id/reject', requireRoles(adminRoles), workstationController.rejectWorkstation);
router.post('/workstations/:id/deactivate', requireRoles(academicRoles), workstationController.deactivateWorkstation);
router.post('/workstations/:id/reactivate', requireRoles(adminRoles), workstationController.reactivateWorkstation);
router.post('/workstations/:id/revoke', requireRoles(academicRoles), workstationController.revokeWorkstation);
router.post('/workstations/:id/enrollment-token', requireRoles(academicRoles), enrollmentLimiter, workstationController.generateEnrollmentToken);
router.post('/enrollments/:enrollmentId/revoke', requireRoles(academicRoles), workstationController.revokeEnrollmentToken);

// Real Alerts Management
router.get('/alerts', requireRoles(academicRoles), workstationController.getAcademicAlerts);
router.post('/alerts/:alertId/acknowledge', requireRoles(academicRoles), workstationController.acknowledgeAcademicAlert);

// Examination Sessions
router.get('/exam-sessions', requireRoles(academicRoles), academicController.getExamSessions);
router.post('/exam-sessions', requireRoles(academicRoles), academicController.createExamSession);
router.put('/exam-sessions/:id', requireRoles(academicRoles), academicController.updateExamSession);
router.delete('/exam-sessions/:id', requireRoles(academicRoles), academicController.deleteExamSession);
router.patch('/exam-sessions/:id/status', requireRoles(academicRoles), academicController.updateExamSessionStatus);
router.get('/exam-sessions/:id/assignments', requireRoles(academicRoles), academicController.getExamAssignments);

// Seat Assignments & History
router.get('/assignments', requireRoles(academicRoles), academicController.getExamAssignments);
router.post('/assignments', requireRoles(academicRoles), academicController.assignStudentToSystem);
router.delete('/assignments/:id', requireRoles(academicRoles), academicController.removeAssignment);
router.get('/assignment-history', requireRoles(academicRoles), academicController.getAssignmentHistory);

// Restricted Domains & Web Telemetry
router.get('/restricted-domains', requireRoles(academicRoles), academicController.getRestrictedDomains);
router.post('/restricted-domains', requireRoles(academicRoles), academicController.updateRestrictedDomains);
router.get('/restricted-web-events', requireRoles(academicRoles), academicController.getRestrictedWebEvents);

// Incidents & Investigation
router.get('/incidents', requireRoles(academicRoles), academicController.getAcademicIncidents);
router.get('/incidents/:id', requireRoles(academicRoles), academicController.getIncidentDetails);
router.patch('/incidents/:id/status', requireRoles(academicRoles), academicController.updateIncidentStatus);
router.post('/escalate-incident', requireRoles(academicRoles), academicController.escalateIncident);

// Examiner Actions
router.post('/send-warning', requireRoles(academicRoles), academicController.sendStudentWarning);
router.post('/toggle-lock', requireRoles(academicRoles), academicController.toggleWorkstationLock);
router.post('/dismiss-flag', requireRoles(academicRoles), academicController.dismissFlag);
router.get('/violation-report', requireRoles(academicRoles), academicController.getViolationReport);

module.exports = router;

