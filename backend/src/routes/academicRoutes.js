const express = require('express');
const router = express.Router();
const academicController = require('../controllers/academicController');
const { authenticateToken } = require('../middleware/auth');
const { requireRoles } = require('../middleware/rbac');

// All academic routes require authentication
router.use(authenticateToken);

// Restricted to Examiner, College Administrator, or Super Administrator
const academicRoles = ['Examiner', 'College Administrator', 'Super Administrator'];
const adminRoles = ['College Administrator', 'Super Administrator'];

// Dashboard & Seating Map
router.get('/overview', requireRoles(academicRoles), academicController.getOverview);
router.get('/lab-systems', requireRoles(academicRoles), academicController.getLabSystems);

// Student Directory Management
router.get('/students', requireRoles(academicRoles), academicController.getStudents);
router.post('/students', requireRoles(academicRoles), academicController.createStudent);
router.put('/students/:id', requireRoles(academicRoles), academicController.updateStudent);
router.delete('/students/:id', requireRoles(academicRoles), academicController.deleteStudent);

// Workstation Management
router.post('/workstations', requireRoles(academicRoles), academicController.createWorkstation);
router.put('/workstations/:id', requireRoles(academicRoles), academicController.updateWorkstation);
router.delete('/workstations/:id', requireRoles(academicRoles), academicController.deleteWorkstation);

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

