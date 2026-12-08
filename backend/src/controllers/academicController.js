const { v4: uuidv4 } = require('uuid');
const db = require('../models/db');
const { successResponse, errorResponse } = require('../utils/response');
const { logAudit } = require('../middleware/auditLogger');
const logger = require('../utils/logger');
const { markStaleWorkstationsOffline } = require('./agentController');

/**
 * GET /api/academic/overview
 * Dashboard metrics for College Academic Guardian
 */
const getOverview = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    await markStaleWorkstationsOffline();

    // 1. Total Registered Students
    const studentCountRes = await db('students')
      .where('organization_id', orgId)
      .count('id as count')
      .first();
    const totalStudents = Number(studentCountRes.count || 0);

    // 2. Active Exam Sessions
    const activeExam = await db('exam_sessions')
      .where('organization_id', orgId)
      .andWhere('status', 'active')
      .first();

    // 3. Connected Lab Systems
    const systems = await db('lab_systems')
      .where('organization_id', orgId)
      .select('id', 'system_id', 'status', 'lab_name', 'data_source', 'connection_status', 'approval_status');
    const totalLabSystems = systems.length;
    const onlineLabSystems = systems.filter(s => s.status === 'online' || s.status === 'in_exam').length;

    const realOnly = systems.filter(s => s.data_source === 'real_agent');
    const realAlertsCountRes = await db('alerts')
      .join('incidents', 'alerts.incident_id', 'incidents.id')
      .where('incidents.organization_id', orgId)
      .andWhere('alerts.data_source', 'real_agent')
      .andWhere('alerts.is_acknowledged', false)
      .count('alerts.id as count')
      .first();

    // 4. Incident counts
    const incidents = await db('incidents')
      .where('organization_id', orgId)
      .andWhere('environment', 'academic')
      .select('id', 'category', 'severity', 'status');

    const unauthorizedAccessAttempts = incidents.filter(i => i.category === 'authentication' || i.category === 'unauthorized_access').length;
    const restrictedAiAttempts = incidents.filter(i => i.category === 'ai_assistant_access').length;
    const criticalAlerts = incidents.filter(i => i.severity === 'Critical' || i.severity === 'High').length;
    const pendingReviewCount = incidents.filter(i => i.status === 'New' || i.status === 'Under Review').length;

    return successResponse(res, {
      totalStudents,
      totalLabSystems,
      onlineLabSystems,
      activeExamSession: activeExam || null,
      unauthorizedAccessAttempts,
      restrictedAiAttempts,
      criticalAlerts,
      pendingReviewCount,
      realWorkstations: {
        total: realOnly.length,
        online: realOnly.filter(s => s.connection_status === 'online').length,
        offline: realOnly.filter(s => s.connection_status !== 'online').length,
        pendingApproval: realOnly.filter(s => s.approval_status === 'pending').length,
        activeAlerts: Number(realAlertsCountRes?.count || 0)
      }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/academic/lab-systems
 * Lab Systems seat map with assigned students, hostnames, and exam status
 */
const getLabSystems = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    await markStaleWorkstationsOffline();

    const activeExam = await db('exam_sessions')
      .where('organization_id', orgId)
      .andWhere('status', 'active')
      .first();

    const rawSystems = await db('lab_systems')
      .where('organization_id', orgId)
      .orderBy('system_id', 'asc');
    const systems = rawSystems.map(({ device_credential_hash, ...safeSys }) => ({
      ...safeSys,
      hasDeviceCredential: Boolean(device_credential_hash)
    }));

    let assignments = [];
    if (activeExam) {
      assignments = await db('student_system_assignments')
        .join('students', 'student_system_assignments.student_id', 'students.id')
        .where('student_system_assignments.exam_session_id', activeExam.id)
        .select(
          'student_system_assignments.id as assignment_id',
          'student_system_assignments.lab_system_id',
          'student_system_assignments.status as assignment_status',
          'student_system_assignments.login_time',
          'student_system_assignments.logout_time',
          'students.id as student_id',
          'students.full_name as student_name',
          'students.roll_number',
          'students.university_reg_no',
          'students.department',
          'students.course',
          'students.semester'
        );
    }

    if (assignments.length === 0) {
      assignments = await db('student_system_assignments')
        .join('students', 'student_system_assignments.student_id', 'students.id')
        .select(
          'student_system_assignments.id as assignment_id',
          'student_system_assignments.lab_system_id',
          'student_system_assignments.status as assignment_status',
          'student_system_assignments.login_time',
          'student_system_assignments.logout_time',
          'students.id as student_id',
          'students.full_name as student_name',
          'students.roll_number',
          'students.university_reg_no',
          'students.department',
          'students.course',
          'students.semester'
        );
    }

    const recentIncidents = await db('incidents')
      .where('organization_id', orgId)
      .andWhere('environment', 'academic')
      .whereIn('status', ['New', 'Under Review'])
      .select('id', 'lab_system_id', 'title', 'severity', 'category', 'plain_english_summary', 'technical_description', 'created_at');

    const incidentIds = recentIncidents.map(i => i.id);
    const evidenceList = incidentIds.length > 0
      ? await db('incident_evidence').whereIn('incident_id', incidentIds).select('*')
      : [];

    const defaultApps = {
      'PC-07': 'Unauthorized Admin Portal - 192.168.10.1:8443',
      'PC-14': 'File Explorer - Downloads - exam_hack_tool_v3.apk',
      'PC-22': 'Unauthorized USB Mass Storage - SanDisk Ultra 32GB',
      'PC-03': 'cmd.exe - nmap -sS -p 22,80,445 192.168.10.0/24'
    };

    const realSystemIds = systems.filter(s => s.data_source === 'real_agent').map(s => s.id);
    const realEventsList = realSystemIds.length > 0
      ? await db('security_events')
        .whereIn('workstation_id', realSystemIds)
        .andWhere('data_source', 'real_agent')
        .orderBy('timestamp', 'desc')
        .limit(100)
      : [];

    const mappedSystems = systems.map(sys => {
      const assignment = assignments.find(a => a.lab_system_id === sys.id);
      const incident = recentIncidents.find(i => i.lab_system_id === sys.id);
      const evidence = incident ? evidenceList.filter(e => e.incident_id === incident.id) : [];

      if (sys.data_source === 'real_agent') {
        const wsEvents = realEventsList
          .filter(ev => ev.workstation_id === sys.id)
          .slice(0, 20)
          .map(ev => {
            let parsed = {};
            try {
              parsed = typeof ev.raw_payload === 'string' ? JSON.parse(ev.raw_payload) : (ev.raw_payload || {});
            } catch {
              parsed = {};
            }
            return {
              id: ev.id,
              computer: sys.system_id,
              workstationId: sys.system_id,
              eventType: ev.event_category,
              application: ev.process_name || parsed.processName || 'cybermind-agent',
              statusLabel: 'Received',
              label: parsed.label || parsed.description || ev.event_category,
              processName: ev.process_name || parsed.processName || null,
              timestamp: ev.timestamp
            };
          });

        const latestEvent = wsEvents[0] || null;
        return {
          ...sys,
          activeApp: latestEvent ? latestEvent.label : null,
          latestEvent,
          recentEvents: wsEvents,
          assignedStudent: null,
          activeIncident: incident ? {
            id: incident.id,
            title: incident.title,
            severity: incident.severity,
            category: incident.category,
            plainEnglishSummary: incident.plain_english_summary,
            technicalDescription: incident.technical_description,
            createdAt: incident.created_at,
            evidence
          } : null
        };
      }

      let activeApp = 'SafeExamBrowser.exe • IDE Editor';
      if (incident && defaultApps[sys.system_id]) {
        activeApp = defaultApps[sys.system_id];
      }

      return {
        ...sys,
        activeApp,
        latestEvent: null,
        recentEvents: [],
        assignedStudent: assignment ? {
          id: assignment.student_id,
          name: assignment.student_name,
          rollNumber: assignment.roll_number,
          regNo: assignment.university_reg_no,
          department: assignment.department,
          course: assignment.course,
          semester: assignment.semester,
          loginTime: assignment.login_time,
          logoutTime: assignment.logout_time,
          status: assignment.assignment_status,
          assignmentId: assignment.assignment_id
        } : null,
        activeIncident: incident ? {
          id: incident.id,
          title: incident.title,
          severity: incident.severity,
          category: incident.category,
          plainEnglishSummary: incident.plain_english_summary,
          technicalDescription: incident.technical_description,
          createdAt: incident.created_at,
          evidence
        } : null
      };
    });

    return successResponse(res, mappedSystems);
  } catch (err) {
    next(err);
  }
};

/**
 * ============================================================================
 * STUDENT DIRECTORY & ROSTER MANAGEMENT CRUD
 * ============================================================================
 */

/**
 * GET /api/academic/students
 */
const getStudents = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { search, department, semester } = req.query;

    let query = db('students')
      .where('students.organization_id', orgId);

    if (department) query = query.andWhere('students.department', department);
    if (semester) query = query.andWhere('students.semester', Number(semester));

    if (search) {
      query = query.where((q) => {
        q.where('students.full_name', 'like', `%${search}%`)
         .orWhere('students.roll_number', 'like', `%${search}%`)
         .orWhere('students.university_reg_no', 'like', `%${search}%`);
      });
    }

    const students = await query.orderBy('students.roll_number', 'asc');
    return successResponse(res, students);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/academic/students
 * Register a new student
 */
const createStudent = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { fullName, rollNumber, universityRegNo, department, course, semester } = req.body;

    if (!fullName || !rollNumber || !universityRegNo || !department || !semester) {
      return errorResponse(res, 'Full name, roll number, registration number, department, and semester are required', 400);
    }

    // Uniqueness validation within organization
    const existing = await db('students')
      .where('organization_id', orgId)
      .where((q) => {
        q.where('roll_number', rollNumber).orWhere('university_reg_no', universityRegNo);
      })
      .first();

    if (existing) {
      return errorResponse(res, `A student with roll number '${rollNumber}' or registration '${universityRegNo}' already exists in this institution`, 409);
    }

    const id = `stu-${uuidv4().slice(0, 8)}`;
    await db('students').insert({
      id,
      organization_id: orgId,
      full_name: fullName.trim(),
      roll_number: rollNumber.trim().toUpperCase(),
      university_reg_no: universityRegNo.trim().toUpperCase(),
      department: department.trim(),
      course: course ? course.trim() : 'Master of Computer Applications (MCA)',
      semester: Number(semester)
    });

    await logAudit({
      userId: req.user.id,
      action: 'STUDENT_REGISTERED',
      resourceType: 'STUDENT',
      resourceId: id,
      ipAddress: req.ip,
      details: { rollNumber, fullName }
    });

    return successResponse(res, { id, rollNumber, fullName }, 'Student registered successfully', 201);
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/academic/students/:id
 * Edit student details
 */
const updateStudent = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { id } = req.params;
    const { fullName, rollNumber, universityRegNo, department, course, semester } = req.body;

    const student = await db('students').where({ id, organization_id: orgId }).first();
    if (!student) {
      return errorResponse(res, 'Student record not found', 404);
    }

    // Check unique conflicts if roll or reg are updated
    if (rollNumber && rollNumber !== student.roll_number) {
      const conflict = await db('students')
        .where('organization_id', orgId)
        .andWhere('roll_number', rollNumber)
        .andWhereNot('id', id)
        .first();
      if (conflict) return errorResponse(res, `Roll number '${rollNumber}' is already in use by another student`, 409);
    }

    if (universityRegNo && universityRegNo !== student.university_reg_no) {
      const conflict = await db('students')
        .where('organization_id', orgId)
        .andWhere('university_reg_no', universityRegNo)
        .andWhereNot('id', id)
        .first();
      if (conflict) return errorResponse(res, `Registration number '${universityRegNo}' is already in use by another student`, 409);
    }

    const updateData = {};
    if (fullName) updateData.full_name = fullName.trim();
    if (rollNumber) updateData.roll_number = rollNumber.trim().toUpperCase();
    if (universityRegNo) updateData.university_reg_no = universityRegNo.trim().toUpperCase();
    if (department) updateData.department = department.trim();
    if (course) updateData.course = course.trim();
    if (semester !== undefined) updateData.semester = Number(semester);

    await db('students').where('id', id).update(updateData);

    await logAudit({
      userId: req.user.id,
      action: 'STUDENT_UPDATED',
      resourceType: 'STUDENT',
      resourceId: id,
      ipAddress: req.ip,
      details: updateData
    });

    return successResponse(res, { id, ...updateData }, 'Student details updated successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/academic/students/:id
 * Remove a student
 */
const deleteStudent = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { id } = req.params;

    const student = await db('students').where({ id, organization_id: orgId }).first();
    if (!student) {
      return errorResponse(res, 'Student record not found', 404);
    }

    // Remove any seat assignments
    await db('student_system_assignments').where('student_id', id).del();
    await db('students').where('id', id).del();

    await logAudit({
      userId: req.user.id,
      action: 'STUDENT_REMOVED',
      resourceType: 'STUDENT',
      resourceId: id,
      ipAddress: req.ip,
      details: { rollNumber: student.roll_number, name: student.full_name }
    });

    return successResponse(res, { id }, `Student '${student.full_name}' successfully removed`);
  } catch (err) {
    next(err);
  }
};

/**
 * ============================================================================
 * WORKSTATION & TERMINAL MANAGEMENT CRUD
 * ============================================================================
 */

/**
 * POST /api/academic/workstations
 * Register a new lab computer
 */
const createWorkstation = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const {
      systemId,
      hostname,
      ipAddress,
      macAddress,
      labId,
      labName,
      roomNumber,
      osInfo,
      agentVersion,
      approvalStatus,
      dataSource,
      status
    } = req.body;

    let resolvedLabId = labId || null;
    let resolvedLabName = (labName && labName.trim()) || 'Computer Lab 304';
    let resolvedRoom = roomNumber ? String(roomNumber).trim() : null;

    if (resolvedLabId) {
      const labRow = await db('labs').where({ id: resolvedLabId, organization_id: orgId }).first();
      if (labRow) {
        resolvedLabName = labRow.lab_name;
        resolvedRoom = resolvedRoom || labRow.room_number;
      }
    }

    const generatedSystemId = systemId && systemId.trim()
      ? systemId.trim().toUpperCase()
      : `WS-${uuidv4().slice(0, 6).toUpperCase()}`;

    // Limit live Demo PC registrations (DEMO-PC-01 & DEMO-PC-02) cleanly to 2 active slots if registering DEMO-PC-*
    if (/^DEMO-PC-/i.test(generatedSystemId)) {
      const existingDemoPcs = await db('lab_systems')
        .where({ organization_id: orgId, data_source: 'real_agent' })
        .where('system_id', 'like', 'DEMO-PC-%')
        .whereNot('approval_status', 'revoked');
      const duplicateDemo = existingDemoPcs.find(d => d.system_id === generatedSystemId);
      if (!duplicateDemo && existingDemoPcs.length >= 2) {
        return errorResponse(res, 'Maximum 2 physical demo PCs (DEMO-PC-01 and DEMO-PC-02) are supported for live demonstration. Revoke an existing Demo PC first.', 409);
      }
    }

    const existing = await db('lab_systems')
      .where({ organization_id: orgId, system_id: generatedSystemId })
      .first();

    if (existing) {
      return errorResponse(res, `Workstation with ID '${generatedSystemId}' already exists in this organization`, 409);
    }

    const resolvedDataSource = dataSource === 'demo_seed' ? 'demo_seed' : 'real_agent';
    const resolvedApproval = ['pending', 'approved', 'rejected', 'deactivated'].includes(approvalStatus)
      ? approvalStatus
      : (resolvedDataSource === 'demo_seed' ? 'approved' : 'pending');

    const id = `sys-${generatedSystemId.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${uuidv4().slice(0, 4)}`;
    const now = new Date();
    const resolvedIp = ipAddress && String(ipAddress).trim() ? String(ipAddress).trim() : '0.0.0.0';
    const resolvedConn = resolvedDataSource === 'demo_seed' ? 'online' : 'offline';

    const insertRow = {
      id,
      organization_id: orgId,
      system_id: generatedSystemId,
      hostname: hostname ? hostname.trim() : `${generatedSystemId}.campus.local`,
      ip_address: resolvedIp,
      last_ip: resolvedIp,
      mac_address: macAddress ? macAddress.trim() : null,
      lab_id: resolvedLabId,
      lab_name: resolvedLabName,
      room_number: resolvedRoom,
      os_info: osInfo ? String(osInfo).trim() : 'Windows 11 / Pending Agent',
      agent_version: agentVersion ? String(agentVersion).trim() : 'not_installed',
      approval_status: resolvedApproval,
      connection_status: resolvedConn,
      is_active: true,
      registered_at: now,
      data_source: resolvedDataSource,
      agent_health: resolvedDataSource === 'demo_seed' ? 'simulated' : 'awaiting_enrollment',
      status: status || resolvedConn,
      last_heartbeat: resolvedDataSource === 'demo_seed' ? now : null
    };

    await db('lab_systems').insert(insertRow);

    await logAudit({
      userId: req.user.id,
      action: 'WORKSTATION_REGISTERED',
      resourceType: 'LAB_SYSTEM',
      resourceId: generatedSystemId,
      ipAddress: req.ip,
      details: { systemId: generatedSystemId, ipAddress: resolvedIp, labName: resolvedLabName, dataSource: resolvedDataSource, approvalStatus: resolvedApproval }
    });

    return successResponse(res, insertRow, 'Workstation registered successfully', 201);
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/academic/workstations/:id
 * Edit workstation details
 */
const updateWorkstation = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { id } = req.params;
    const { systemId, hostname, ipAddress, macAddress, labId, labName, roomNumber, osInfo, status } = req.body;

    const workstation = await db('lab_systems')
      .where('organization_id', orgId)
      .where((q) => q.where('id', id).orWhere('system_id', id))
      .first();

    if (!workstation) {
      return errorResponse(res, 'Workstation not found', 404);
    }

    if (systemId && systemId.toUpperCase() !== workstation.system_id) {
      const conflict = await db('lab_systems')
        .where('organization_id', orgId)
        .andWhere('system_id', systemId.toUpperCase())
        .andWhereNot('id', workstation.id)
        .first();
      if (conflict) return errorResponse(res, `System ID '${systemId}' is already registered`, 409);
    }

    const updateData = {};
    if (systemId) updateData.system_id = systemId.trim().toUpperCase();
    if (hostname !== undefined) updateData.hostname = hostname ? hostname.trim() : null;
    if (ipAddress) {
      updateData.ip_address = ipAddress.trim();
      updateData.last_ip = ipAddress.trim();
    }
    if (macAddress !== undefined) updateData.mac_address = macAddress ? macAddress.trim() : null;
    if (labId !== undefined) {
      updateData.lab_id = labId || null;
      if (labId) {
        const labRow = await db('labs').where({ id: labId, organization_id: orgId }).first();
        if (labRow) {
          updateData.lab_name = labRow.lab_name;
          if (roomNumber === undefined) updateData.room_number = labRow.room_number;
        }
      }
    }
    if (labName) updateData.lab_name = labName.trim();
    if (roomNumber !== undefined) updateData.room_number = roomNumber ? String(roomNumber).trim() : null;
    if (osInfo !== undefined) updateData.os_info = osInfo ? String(osInfo).trim() : null;
    if (status) updateData.status = status;

    await db('lab_systems').where('id', workstation.id).update(updateData);

    await logAudit({
      userId: req.user.id,
      action: 'WORKSTATION_UPDATED',
      resourceType: 'LAB_SYSTEM',
      resourceId: workstation.system_id,
      ipAddress: req.ip,
      details: updateData
    });

    return successResponse(res, { id: workstation.id, ...updateData }, 'Workstation details updated successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/academic/workstations/:id
 * Remove a workstation
 */
const deleteWorkstation = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { id } = req.params;

    const workstation = await db('lab_systems')
      .where('organization_id', orgId)
      .where((q) => q.where('id', id).orWhere('system_id', id))
      .first();

    if (!workstation) {
      return errorResponse(res, 'Workstation not found', 404);
    }

    await db('student_system_assignments').where('lab_system_id', workstation.id).del();
    await db('lab_systems').where('id', workstation.id).del();

    await logAudit({
      userId: req.user.id,
      action: 'WORKSTATION_DELETED',
      resourceType: 'LAB_SYSTEM',
      resourceId: workstation.system_id,
      ipAddress: req.ip,
      details: { systemId: workstation.system_id }
    });

    return successResponse(res, { id: workstation.id }, `Workstation '${workstation.system_id}' deleted`);
  } catch (err) {
    next(err);
  }
};

/**
 * ============================================================================
 * EXAMINATION SESSIONS & SEAT ASSIGNMENT MANAGEMENT
 * ============================================================================
 */

/**
 * GET /api/academic/exam-sessions
 */
const getExamSessions = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const sessions = await db('exam_sessions')
      .where('organization_id', orgId)
      .orderBy('start_time', 'desc');

    return successResponse(res, sessions);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/academic/exam-sessions
 * Create or schedule a new exam session
 */
const createExamSession = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { title, subjectCode, department, semester, startTime, endTime } = req.body;

    if (!title || !subjectCode || !department || semester === undefined) {
      return errorResponse(res, 'Title, subject code, department, and semester are required', 400);
    }

    const id = `exam-${uuidv4().slice(0, 8)}`;
    await db('exam_sessions').insert({
      id,
      organization_id: orgId,
      title: title.trim(),
      subject_code: subjectCode.trim().toUpperCase(),
      department: department.trim(),
      semester: Number(semester),
      start_time: new Date(startTime || Date.now()),
      end_time: new Date(endTime || Date.now() + 3 * 3600 * 1000),
      status: 'scheduled',
      created_by: req.user.id
    });

    await logAudit({
      userId: req.user.id,
      action: 'EXAM_SESSION_CREATED',
      resourceType: 'EXAM_SESSION',
      resourceId: id,
      ipAddress: req.ip,
      details: { title, subjectCode }
    });

    return successResponse(res, { id, title, subject_code: subjectCode.trim().toUpperCase() }, 'Examination session created successfully', 201);
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/academic/exam-sessions/:id
 * Edit examination session
 */
const updateExamSession = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { id } = req.params;
    const { title, subjectCode, department, semester, startTime, endTime } = req.body;

    const session = await db('exam_sessions').where({ id, organization_id: orgId }).first();
    if (!session) {
      return errorResponse(res, 'Exam session not found', 404);
    }

    const updateData = {};
    if (title) updateData.title = title.trim();
    if (subjectCode) updateData.subject_code = subjectCode.trim().toUpperCase();
    if (department) updateData.department = department.trim();
    if (semester !== undefined) updateData.semester = Number(semester);
    if (startTime) updateData.start_time = new Date(startTime);
    if (endTime) updateData.end_time = new Date(endTime);

    await db('exam_sessions').where('id', id).update(updateData);

    await logAudit({
      userId: req.user.id,
      action: 'EXAM_SESSION_UPDATED',
      resourceType: 'EXAM_SESSION',
      resourceId: id,
      ipAddress: req.ip,
      details: updateData
    });

    return successResponse(res, { id, ...updateData }, 'Exam session updated successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/academic/exam-sessions/:id
 * Remove examination session
 */
const deleteExamSession = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { id } = req.params;

    const session = await db('exam_sessions').where({ id, organization_id: orgId }).first();
    if (!session) {
      return errorResponse(res, 'Exam session not found', 404);
    }

    if (session.status === 'active') {
      return errorResponse(res, 'Cannot delete an active examination session. Please end or complete the session first.', 400);
    }

    await db('student_system_assignments').where('exam_session_id', id).del();
    await db('exam_sessions').where('id', id).del();

    await logAudit({
      userId: req.user.id,
      action: 'EXAM_SESSION_DELETED',
      resourceType: 'EXAM_SESSION',
      resourceId: id,
      ipAddress: req.ip,
      details: { title: session.title }
    });

    return successResponse(res, { id }, 'Examination session deleted successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/academic/exam-sessions/:id/status
 * Start, pause, or complete an exam session
 */
const updateExamSessionStatus = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { id } = req.params;
    const { status } = req.body;

    if (!['scheduled', 'active', 'paused', 'completed'].includes(status)) {
      return errorResponse(res, 'Invalid exam status', 400);
    }

    // If setting active, ensure only one active session per org
    if (status === 'active') {
      await db('exam_sessions')
        .where('organization_id', orgId)
        .andWhere('status', 'active')
        .andWhereNot('id', id)
        .update({ status: 'completed' });

      // Put workstations with assignments into in_exam mode
      const assignments = await db('student_system_assignments').where('exam_session_id', id);
      const systemIds = assignments.map(a => a.lab_system_id);
      if (systemIds.length > 0) {
        await db('lab_systems').whereIn('id', systemIds).update({ status: 'in_exam' });
      }
    } else if (status === 'completed') {
      // Restore workstations to online
      const assignments = await db('student_system_assignments').where('exam_session_id', id);
      const systemIds = assignments.map(a => a.lab_system_id);
      if (systemIds.length > 0) {
        await db('lab_systems').whereIn('id', systemIds).update({ status: 'online' });
      }
    }

    await db('exam_sessions').where('id', id).update({ status });

    const broadcastFn = req.app.locals.broadcastAlert;
    if (broadcastFn) {
      broadcastFn({
        type: 'EXAM_STATUS_CHANGED',
        examSessionId: id,
        status,
        timestamp: new Date().toISOString()
      });
    }

    await logAudit({
      userId: req.user.id,
      action: 'EXAM_STATUS_UPDATED',
      resourceType: 'EXAM_SESSION',
      resourceId: id,
      ipAddress: req.ip,
      details: { status }
    });

    return successResponse(res, { id, status }, `Exam session status changed to ${status}`);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/academic/exam-sessions/:id/assignments
 * View assigned workstations and students for an exam
 */
const getExamAssignments = async (req, res, next) => {
  try {
    const { id } = req.params;

    const assignments = await db('student_system_assignments')
      .join('students', 'student_system_assignments.student_id', 'students.id')
      .join('lab_systems', 'student_system_assignments.lab_system_id', 'lab_systems.id')
      .where('student_system_assignments.exam_session_id', id)
      .select(
        'student_system_assignments.id',
        'student_system_assignments.exam_session_id',
        'student_system_assignments.login_time',
        'student_system_assignments.status as assignment_status',
        'students.id as student_id',
        'students.full_name as student_name',
        'students.roll_number',
        'students.university_reg_no',
        'lab_systems.id as system_primary_id',
        'lab_systems.system_id',
        'lab_systems.hostname',
        'lab_systems.ip_address',
        'lab_systems.lab_name'
      );

    return successResponse(res, assignments);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/academic/assignments
 * Map a student to a lab PC for an examination session (supports change/reassign)
 */
const assignStudentToSystem = async (req, res, next) => {
  try {
    const { examSessionId, studentId, labSystemId } = req.body;

    if (!examSessionId || !studentId || !labSystemId) {
      return errorResponse(res, 'examSessionId, studentId, and labSystemId are required', 400);
    }

    // Resolve system primary id if system_id was supplied
    let system = await db('lab_systems').where('id', labSystemId).first();
    if (!system) {
      system = await db('lab_systems').where('system_id', labSystemId).first();
    }
    if (!system) {
      return errorResponse(res, `Workstation '${labSystemId}' not found`, 404);
    }

    // Check if student is already assigned in this exam session
    const existingStudentAssign = await db('student_system_assignments')
      .where({ exam_session_id: examSessionId, student_id: studentId })
      .first();

    // Check if workstation is already assigned in this exam session
    const existingDeskAssign = await db('student_system_assignments')
      .where({ exam_session_id: examSessionId, lab_system_id: system.id })
      .first();

    if (existingStudentAssign) {
      // Reassign to new workstation
      await db('student_system_assignments')
        .where('id', existingStudentAssign.id)
        .update({
          lab_system_id: system.id,
          status: 'checked_in',
          login_time: new Date()
        });

      await db('lab_systems').where('id', system.id).update({ status: 'in_exam' });
      return successResponse(res, { id: existingStudentAssign.id }, 'Student re-assigned to new workstation');
    }

    if (existingDeskAssign) {
      // Update assigned student on this desk
      await db('student_system_assignments')
        .where('id', existingDeskAssign.id)
        .update({
          student_id: studentId,
          status: 'checked_in',
          login_time: new Date()
        });
      return successResponse(res, { id: existingDeskAssign.id }, 'Workstation assignment updated with candidate');
    }

    const assignmentId = `assign-${uuidv4().slice(0, 8)}`;
    await db('student_system_assignments').insert({
      id: assignmentId,
      exam_session_id: examSessionId,
      student_id: studentId,
      lab_system_id: system.id,
      login_time: new Date(),
      status: 'checked_in',
      assigned_by: req.user.id
    });

    await db('lab_systems').where('id', system.id).update({ status: 'in_exam' });

    await logAudit({
      userId: req.user.id,
      action: 'STUDENT_SEAT_ASSIGNED',
      resourceType: 'SEAT_ASSIGNMENT',
      resourceId: assignmentId,
      ipAddress: req.ip,
      details: { examSessionId, studentId, labSystemId: system.system_id }
    });

    return successResponse(res, { id: assignmentId }, 'Student successfully assigned to workstation');
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/academic/assignments/:id
 * Remove assignment
 */
const removeAssignment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const assignment = await db('student_system_assignments').where('id', id).first();
    if (assignment) {
      await db('student_system_assignments').where('id', id).del();
      await db('lab_systems').where('id', assignment.lab_system_id).update({ status: 'online' });
    }
    return successResponse(res, { id }, 'Workstation assignment removed');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/academic/assignment-history
 * View chronological seat assignment log
 */
const getAssignmentHistory = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const history = await db('student_system_assignments')
      .join('students', 'student_system_assignments.student_id', 'students.id')
      .join('lab_systems', 'student_system_assignments.lab_system_id', 'lab_systems.id')
      .join('exam_sessions', 'student_system_assignments.exam_session_id', 'exam_sessions.id')
      .where('exam_sessions.organization_id', orgId)
      .select(
        'student_system_assignments.*',
        'students.full_name as student_name',
        'students.roll_number',
        'lab_systems.system_id',
        'lab_systems.lab_name',
        'exam_sessions.title as exam_title',
        'exam_sessions.subject_code'
      )
      .orderBy('student_system_assignments.login_time', 'desc')
      .limit(100);

    return successResponse(res, history);
  } catch (err) {
    next(err);
  }
};

/**
 * ============================================================================
 * RESTRICTED DOMAINS & RESTRICTED AI WEBSITE MONITORING
 * ============================================================================
 */

/**
 * GET /api/academic/restricted-domains
 */
const getRestrictedDomains = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const org = await db('organizations').where('id', orgId).first();
    const domains = org && org.restricted_domains ? JSON.parse(org.restricted_domains) : [
      'chatgpt.com',
      'claude.ai',
      'gemini.google.com',
      'copilot.microsoft.com',
      'deepseek.com',
      'quillbot.com',
      'v0.dev'
    ];

    return successResponse(res, domains);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/academic/restricted-domains
 */
const updateRestrictedDomains = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { domains } = req.body;

    if (!Array.isArray(domains)) {
      return errorResponse(res, 'domains must be an array of domain strings', 400);
    }

    const cleanDomains = domains.map(d => String(d).trim().toLowerCase()).filter(Boolean);

    await db('organizations').where('id', orgId).update({
      restricted_domains: JSON.stringify(cleanDomains)
    });

    await logAudit({
      userId: req.user.id,
      action: 'RESTRICTED_DOMAINS_UPDATED',
      resourceType: 'ORGANIZATION',
      resourceId: orgId,
      ipAddress: req.ip,
      details: { count: cleanDomains.length, domains: cleanDomains }
    });

    return successResponse(res, cleanDomains, 'Restricted domain policy updated successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/academic/restricted-web-events
 * Telemetry log for outbound AI website requests
 */
const getRestrictedWebEvents = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';

    const events = await db('security_events')
      .where('organization_id', orgId)
      .andWhere('event_category', 'ai_assistant_access')
      .orderBy('timestamp', 'desc')
      .limit(50);

    const mapped = events.map(evt => {
      let payload = {};
      try {
        payload = typeof evt.raw_payload === 'string' ? JSON.parse(evt.raw_payload) : evt.raw_payload;
      } catch (e) {}

      return {
        id: evt.id,
        systemId: evt.source_id,
        domain: payload.domain || 'chatgpt.com',
        timestamp: evt.timestamp,
        destinationIp: payload.destination_ip || '104.18.2.161',
        protocol: payload.protocol || 'UDP/DNS',
        processContext: payload.process_context || 'managed-browser-tab-spawn',
        windowTitle: payload.window_title || 'ChatGPT - Active Window',
        outcome: payload.outcome || 'Access Blocked',
        evidenceSource: payload.evidence_source || 'Institutional DNS Gateway Filter'
      };
    });

    if (mapped.length === 0) {
      mapped.push({
        id: 'sec-evt-ai-demo',
        systemId: 'PC-12',
        domain: 'chatgpt.com',
        timestamp: new Date().toISOString(),
        destinationIp: '104.18.2.161',
        protocol: 'UDP/DNS',
        processContext: 'chrome.exe --restricted-tab',
        windowTitle: 'ChatGPT: Get instant answers',
        outcome: 'Access Blocked',
        evidenceSource: 'Perimeter Gateway DNS Filter'
      });
    }

    return successResponse(res, mapped);
  } catch (err) {
    next(err);
  }
};

/**
 * ============================================================================
 * INCIDENT INVESTIGATION & SAFE EXAMINER ACTIONS
 * ============================================================================
 */

/**
 * GET /api/academic/incidents
 */
const getAcademicIncidents = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { examId, riskLevel, status, studentRoll, systemId } = req.query;

    let query = db('incidents')
      .leftJoin('students', 'incidents.student_id', 'students.id')
      .leftJoin('lab_systems', 'incidents.lab_system_id', 'lab_systems.id')
      .leftJoin('exam_sessions', 'incidents.exam_session_id', 'exam_sessions.id')
      .where('incidents.organization_id', orgId)
      .andWhere('incidents.environment', 'academic')
      .select(
        'incidents.*',
        'students.full_name as student_name',
        'students.roll_number as student_roll',
        'students.department as student_department',
        'students.semester as student_semester',
        'lab_systems.system_id',
        'lab_systems.hostname as system_hostname',
        'lab_systems.lab_name',
        'lab_systems.ip_address as system_ip',
        'exam_sessions.title as exam_title',
        'exam_sessions.subject_code as exam_code'
      );

    if (examId) query = query.andWhere('incidents.exam_session_id', examId);
    if (riskLevel) query = query.andWhere('incidents.severity', riskLevel);
    if (status) query = query.andWhere('incidents.status', status);
    if (studentRoll) query = query.andWhere('students.roll_number', studentRoll);
    if (systemId) query = query.andWhere('lab_systems.system_id', systemId);

    const incidents = await query.orderBy('incidents.created_at', 'desc');

    return successResponse(res, incidents);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/academic/incidents/:id
 * Detailed Incident Workspace Investigation Record
 */
const getIncidentDetails = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { id } = req.params;

    const incident = await db('incidents')
      .leftJoin('students', 'incidents.student_id', 'students.id')
      .leftJoin('lab_systems', 'incidents.lab_system_id', 'lab_systems.id')
      .leftJoin('exam_sessions', 'incidents.exam_session_id', 'exam_sessions.id')
      .where('incidents.id', id)
      .andWhere('incidents.organization_id', orgId)
      .select(
        'incidents.*',
        'students.full_name as student_name',
        'students.roll_number as student_roll',
        'students.university_reg_no as student_reg',
        'students.department as student_department',
        'students.semester as student_semester',
        'lab_systems.system_id',
        'lab_systems.hostname as system_hostname',
        'lab_systems.lab_name',
        'lab_systems.ip_address as system_ip',
        'exam_sessions.title as exam_title',
        'exam_sessions.subject_code as exam_code'
      )
      .first();

    if (!incident) {
      return errorResponse(res, 'Incident not found', 404);
    }

    // Evidence records
    const evidence = await db('incident_evidence')
      .where('incident_id', id)
      .select('id', 'collected_at', 'evidence_type', 'hash_sha256', 'evidence_data');

    // Audit action trail for this incident
    const auditHistory = await db('audit_logs')
      .where('resource_id', id)
      .orWhere('details', 'like', `%${id}%`)
      .orderBy('timestamp', 'desc')
      .limit(20);

    return successResponse(res, {
      ...incident,
      evidence: evidence.map(e => ({
        ...e,
        data: typeof e.evidence_data === 'string' ? JSON.parse(e.evidence_data) : e.evidence_data
      })),
      auditHistory
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/academic/incidents/:id/status
 * Update review status: New, Under Review, Confirmed, False Positive, Resolved
 */
const updateIncidentStatus = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { id } = req.params;
    const { status, notes } = req.body;

    const incident = await db('incidents')
      .where({ id, organization_id: orgId })
      .first();

    if (!incident) {
      return errorResponse(res, 'Incident not found', 404);
    }

    const validStatuses = ['New', 'Under Review', 'Investigating', 'Confirmed', 'False Positive', 'Resolved'];
    const normalizedStatus = status === 'Investigating' ? 'Under Review' : status;
    if (status && !validStatuses.includes(status)) {
      return errorResponse(res, `Invalid status. Must be one of: ${validStatuses.join(', ')}`, 400);
    }

    const now = new Date();
    let history = [];
    try {
      history = incident.resolution_history ? JSON.parse(incident.resolution_history) : [];
    } catch {
      history = [];
    }
    history.push({
      timestamp: now.toISOString(),
      actor: req.user.full_name || req.user.email,
      action: normalizedStatus ? `STATUS_${normalizedStatus.toUpperCase().replace(/\s+/g, '_')}` : 'NOTE_ADDED',
      note: notes || `Incident updated to ${normalizedStatus || incident.status}`
    });

    const updateData = {
      updated_at: now,
      resolution_history: JSON.stringify(history)
    };
    if (normalizedStatus) updateData.status = normalizedStatus;
    if (notes) {
      updateData.resolution_notes = notes;
      updateData.analyst_notes = notes;
    }

    await db('incidents').where('id', id).update(updateData);

    // Sync linked alert investigation status
    if (normalizedStatus) {
      const alertStatus = normalizedStatus === 'Resolved' || normalizedStatus === 'False Positive'
        ? 'resolved'
        : 'under_review';
      await db('alerts').where('incident_id', id).update({
        investigation_status: alertStatus,
        is_acknowledged: true,
        acknowledged_by: req.user.id,
        acknowledged_at: now
      });
    }

    // If resolved or marked false positive, restore system status if no other active incidents
    if (normalizedStatus === 'Resolved' || normalizedStatus === 'False Positive') {
      if (incident.lab_system_id) {
        const otherIncidents = await db('incidents')
          .where('lab_system_id', incident.lab_system_id)
          .andWhereNot('id', id)
          .whereIn('status', ['New', 'Under Review'])
          .first();

        if (!otherIncidents) {
          const targetWs = await db('lab_systems').where('id', incident.lab_system_id).first();
          const restoredStatus = targetWs && targetWs.data_source === 'real_agent'
            ? (targetWs.connection_status === 'online' ? 'online' : 'offline')
            : 'in_exam';
          await db('lab_systems').where('id', incident.lab_system_id).update({ status: restoredStatus });
        }
      }
    } else if (normalizedStatus === 'Confirmed') {
      if (incident.lab_system_id) {
        await db('lab_systems').where('id', incident.lab_system_id).update({ status: 'violation' });
      }
    }

    const broadcastFn = req.app.locals.broadcastAlert;
    if (broadcastFn) {
      broadcastFn({
        type: 'INCIDENT_STATUS_CHANGED',
        incidentId: id,
        status,
        notes,
        timestamp: new Date().toISOString()
      });
    }

    await logAudit({
      userId: req.user.id,
      action: 'INCIDENT_REVIEW_UPDATED',
      resourceType: 'INCIDENT',
      resourceId: id,
      ipAddress: req.ip,
      details: { status, notes, previousStatus: incident.status }
    });

    return successResponse(res, { id, status, notes }, 'Incident status updated');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/academic/escalate-incident
 * Escalate incident to Dean / College Administration
 */
const escalateIncident = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { incidentId, escalationReason } = req.body;

    if (!incidentId) {
      return errorResponse(res, 'incidentId is required', 400);
    }

    const incident = await db('incidents').where({ id: incidentId, organization_id: orgId }).first();
    if (!incident) {
      return errorResponse(res, 'Incident not found', 404);
    }

    await db('incidents').where('id', incidentId).update({
      severity: 'Critical',
      status: 'Under Review',
      resolution_notes: `ESCALATED TO DEAN / DISCIPLINARY COMMITTEE: ${escalationReason || 'Flagged for formal academic hearing'}`
    });

    await logAudit({
      userId: req.user.id,
      action: 'INCIDENT_ESCALATED',
      resourceType: 'INCIDENT',
      resourceId: incidentId,
      ipAddress: req.ip,
      details: { escalationReason }
    });

    const broadcastFn = req.app.locals.broadcastAlert;
    if (broadcastFn) {
      broadcastFn({
        type: 'INCIDENT_ESCALATED',
        incidentId,
        severity: 'Critical',
        reason: escalationReason,
        timestamp: new Date().toISOString()
      });
    }

    return successResponse(res, { incidentId, escalated: true }, 'Incident escalated to institutional disciplinary committee');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/academic/send-warning
 */
const sendStudentWarning = async (req, res, next) => {
  try {
    const { systemId, message, studentName } = req.body;
    if (!systemId || !message) {
      return errorResponse(res, 'systemId and message are required', 400);
    }

    const broadcastFn = req.app.locals.broadcastAlert;
    if (broadcastFn) {
      broadcastFn({
        type: 'STUDENT_WARNING',
        systemId,
        studentName,
        message,
        timestamp: new Date().toISOString()
      });
    }

    await logAudit({
      userId: req.user.id,
      action: 'INVIGILATOR_PUSH_WARNING',
      resourceType: 'LAB_SYSTEM',
      resourceId: systemId,
      ipAddress: req.ip,
      details: { systemId, studentName, message }
    });

    return successResponse(res, { systemId, message, delivered: true }, `Warning pushed to student screen on ${systemId}`);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/academic/toggle-lock
 */
const toggleWorkstationLock = async (req, res, next) => {
  try {
    const { systemId, lock } = req.body;
    if (!systemId) {
      return errorResponse(res, 'systemId is required', 400);
    }

    const sys = await db('lab_systems')
      .where('system_id', systemId)
      .orWhere('id', systemId)
      .first();

    if (!sys) {
      return errorResponse(res, `Workstation ${systemId} not found`, 404);
    }

    const newStatus = lock ? 'locked' : 'in_exam';
    await db('lab_systems').where('id', sys.id).update({
      status: newStatus,
      last_heartbeat: new Date()
    });

    const broadcastFn = req.app.locals.broadcastAlert;
    if (broadcastFn) {
      broadcastFn({
        type: 'WORKSTATION_LOCK_TOGGLED',
        systemId: sys.system_id,
        status: newStatus,
        locked: lock,
        timestamp: new Date().toISOString()
      });
    }

    await logAudit({
      userId: req.user.id,
      action: lock ? 'WORKSTATION_LOCKED' : 'WORKSTATION_UNLOCKED',
      resourceType: 'LAB_SYSTEM',
      resourceId: sys.system_id,
      ipAddress: req.ip,
      details: { systemId: sys.system_id, newStatus }
    });

    return successResponse(res, { systemId: sys.system_id, status: newStatus, locked: lock }, `Workstation ${sys.system_id} is now ${newStatus}`);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/academic/dismiss-flag
 */
const dismissFlag = async (req, res, next) => {
  try {
    const { systemId } = req.body;
    if (!systemId) {
      return errorResponse(res, 'systemId is required', 400);
    }

    const sys = await db('lab_systems')
      .where('system_id', systemId)
      .orWhere('id', systemId)
      .first();

    if (sys) {
      await db('incidents')
        .where('lab_system_id', sys.id)
        .whereIn('status', ['New', 'Under Review'])
        .update({ status: 'Resolved', resolution_notes: 'Dismissed by invigilator during live exam session' });

      await db('lab_systems').where('id', sys.id).update({ status: 'in_exam' });
    }

    const broadcastFn = req.app.locals.broadcastAlert;
    if (broadcastFn) {
      broadcastFn({
        type: 'FLAG_DISMISSED',
        systemId,
        timestamp: new Date().toISOString()
      });
    }

    await logAudit({
      userId: req.user.id,
      action: 'INVIGILATOR_DISMISS_FLAG',
      resourceType: 'LAB_SYSTEM',
      resourceId: systemId,
      ipAddress: req.ip,
      details: { systemId }
    });

    return successResponse(res, { systemId, status: 'in_exam' }, `Flag for ${systemId} dismissed and restored to compliant`);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/academic/violation-report
 */
const getViolationReport = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';

    const exam = await db('exam_sessions')
      .where('organization_id', orgId)
      .andWhere('status', 'active')
      .first();

    const systems = await db('lab_systems')
      .where('organization_id', orgId)
      .orderBy('system_id', 'asc');

    const incidents = await db('incidents')
      .leftJoin('students', 'incidents.student_id', 'students.id')
      .leftJoin('lab_systems', 'incidents.lab_system_id', 'lab_systems.id')
      .where('incidents.organization_id', orgId)
      .andWhere('incidents.environment', 'academic')
      .select('incidents.*', 'students.full_name as student_name', 'students.roll_number', 'lab_systems.system_id');

    const evidenceList = await db('incident_evidence')
      .whereIn('incident_id', incidents.map(i => i.id))
      .select('incident_id', 'evidence_data', 'hash_sha256', 'collected_at');

    const totalDesks = systems.length;
    const violationCount = systems.filter(s => s.status === 'violation').length;
    const suspiciousCount = systems.filter(s => s.status === 'suspicious').length;
    const compliantCount = Math.max(0, totalDesks - (violationCount + suspiciousCount));
    const integrityScore = Math.max(0, Math.round(((compliantCount) / (totalDesks || 1)) * 100));

    return successResponse(res, {
      university: 'Presidency University',
      school: 'School of Computer Science & Information Science',
      department: 'Master of Computer Applications (MCA)',
      lab: 'Computer Lab 304 (MCA Wing)',
      projectNumber: 'MCA_SP_04',
      generatedAt: new Date().toISOString(),
      chiefInvigilator: req.user.fullName || 'Dr. Aris Thorne (Chief Invigilator)',
      examSession: exam ? {
        title: exam.title,
        code: exam.subject_code,
        startTime: exam.start_time
      } : {
        title: 'MCA-402: Cloud Security & Distributed Systems Examination (Lab 304)',
        code: 'MCA-402',
        startTime: new Date().toISOString()
      },
      metrics: {
        totalDesks,
        compliantCount,
        suspiciousCount,
        violationCount,
        integrityScore
      },
      flaggedIncidents: incidents.map(inc => ({
        ...inc,
        evidence: evidenceList.filter(e => e.incident_id === inc.id)
      })),
      systems
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getOverview,
  getLabSystems,
  getStudents,
  createStudent,
  updateStudent,
  deleteStudent,
  createWorkstation,
  updateWorkstation,
  deleteWorkstation,
  getExamSessions,
  createExamSession,
  updateExamSession,
  deleteExamSession,
  updateExamSessionStatus,
  getExamAssignments,
  assignStudentToSystem,
  removeAssignment,
  getAssignmentHistory,
  getRestrictedDomains,
  updateRestrictedDomains,
  getRestrictedWebEvents,
  getAcademicIncidents,
  getIncidentDetails,
  updateIncidentStatus,
  escalateIncident,
  sendStudentWarning,
  toggleWorkstationLock,
  dismissFlag,
  getViolationReport
};
