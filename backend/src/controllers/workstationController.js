const os = require('os');
const { v4: uuidv4 } = require('uuid');
const db = require('../models/db');
const { successResponse, errorResponse } = require('../utils/response');
const { logAudit } = require('../middleware/auditLogger');
const { generateSecretToken } = require('../middleware/deviceAuth');
const { markStaleWorkstationsOffline } = require('./agentController');

async function resolveWorkstationByRef(orgId, ref) {
  return db('lab_systems')
    .where('organization_id', orgId)
    .where((q) => q.where('id', ref).orWhere('system_id', String(ref).trim().toUpperCase()))
    .first();
}

/**
 * GET /api/academic/labs
 */
const getLabs = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const labs = await db('labs')
      .where('organization_id', orgId)
      .orderBy('lab_name', 'asc');

    const counts = await db('lab_systems')
      .where('organization_id', orgId)
      .select('lab_name', 'lab_id', 'data_source', 'connection_status', 'approval_status');

    const enriched = labs.map((lab) => {
      const members = counts.filter((c) => c.lab_id === lab.id || c.lab_name === lab.lab_name);
      const realMembers = members.filter((m) => m.data_source === 'real_agent');
      return {
        ...lab,
        totalWorkstations: members.length,
        realWorkstations: realMembers.length,
        onlineRealWorkstations: realMembers.filter((m) => m.connection_status === 'online').length
      };
    });

    return successResponse(res, enriched);
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/academic/labs
 */
const createLab = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { labName, roomNumber, department, capacity } = req.body || {};

    if (!labName || !labName.trim()) {
      return errorResponse(res, 'Lab name is required', 400);
    }

    const existing = await db('labs')
      .where('organization_id', orgId)
      .andWhere('lab_name', labName.trim())
      .first();

    if (existing) {
      return errorResponse(res, `Laboratory '${labName.trim()}' already exists`, 409);
    }

    const id = `lab-${uuidv4().slice(0, 8)}`;
    const record = {
      id,
      organization_id: orgId,
      lab_name: labName.trim(),
      room_number: roomNumber ? String(roomNumber).trim() : null,
      department: department ? String(department).trim() : 'Computer Science & Applications',
      capacity: capacity ? Number(capacity) : 30,
      status: 'active',
      created_at: new Date()
    };

    await db('labs').insert(record);

    await logAudit({
      userId: req.user.id,
      action: 'LAB_CREATED',
      resourceType: 'LAB',
      resourceId: id,
      ipAddress: req.ip,
      details: { labName: record.lab_name, roomNumber: record.room_number }
    });

    return successResponse(res, record, 'Laboratory registered successfully', 201);
  } catch (err) {
    return next(err);
  }
};

/**
 * PUT /api/academic/labs/:id
 */
const updateLab = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { id } = req.params;
    const { labName, roomNumber, department, capacity, status } = req.body || {};

    const lab = await db('labs').where({ id, organization_id: orgId }).first();
    if (!lab) return errorResponse(res, 'Laboratory not found', 404);

    const updates = {};
    if (labName) updates.lab_name = labName.trim();
    if (roomNumber !== undefined) updates.room_number = roomNumber ? String(roomNumber).trim() : null;
    if (department !== undefined) updates.department = department ? String(department).trim() : null;
    if (capacity !== undefined) updates.capacity = Number(capacity);
    if (status) updates.status = status;

    await db('labs').where('id', id).update(updates);
    if (updates.lab_name || updates.room_number !== undefined) {
      const wsUpdates = {};
      if (updates.lab_name) wsUpdates.lab_name = updates.lab_name;
      if (updates.room_number !== undefined) wsUpdates.room_number = updates.room_number;
      await db('lab_systems').where('lab_id', id).update(wsUpdates);
    }

    await logAudit({
      userId: req.user.id,
      action: 'LAB_UPDATED',
      resourceType: 'LAB',
      resourceId: id,
      ipAddress: req.ip,
      details: updates
    });

    return successResponse(res, { id, ...updates }, 'Laboratory updated successfully');
  } catch (err) {
    return next(err);
  }
};

/**
 * DELETE /api/academic/labs/:id
 */
const deleteLab = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { id } = req.params;

    const lab = await db('labs').where({ id, organization_id: orgId }).first();
    if (!lab) return errorResponse(res, 'Laboratory not found', 404);

    await db('lab_systems').where('lab_id', id).update({ lab_id: null });
    await db('labs').where('id', id).del();

    await logAudit({
      userId: req.user.id,
      action: 'LAB_DELETED',
      resourceType: 'LAB',
      resourceId: id,
      ipAddress: req.ip,
      details: { labName: lab.lab_name }
    });

    return successResponse(res, { id }, 'Laboratory removed');
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/academic/monitoring/live
 * Returns genuinely enrolled real-agent workstation telemetry cleanly separated from demo seeded workstations.
 */
const getMonitoringLive = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    await markStaleWorkstationsOffline();

    const realWorkstations = await db('lab_systems')
      .where('organization_id', orgId)
      .andWhere('data_source', 'real_agent')
      .orderBy('created_at', 'desc');

    const wsIds = realWorkstations.map((w) => w.id);

    // Fetch latest heartbeat per real workstation
    let latestHeartbeats = [];
    if (wsIds.length > 0) {
      latestHeartbeats = await db('device_heartbeats')
        .whereIn('workstation_id', wsIds)
        .orderBy('received_at', 'desc')
        .limit(100);
    }

    const workstationsWithHealth = realWorkstations.map((ws) => {
      const hb = latestHeartbeats.find((h) => h.workstation_id === ws.id) || null;
      return {
        id: ws.id,
        deviceId: ws.system_id,
        system_id: ws.system_id,
        computerName: ws.hostname,
        hostname: ws.hostname,
        labId: ws.lab_id,
        labName: ws.lab_name,
        roomNumber: ws.room_number,
        osInfo: ws.os_info,
        ipAddress: ws.last_ip || ws.ip_address,
        macAddress: ws.mac_address,
        agentVersion: ws.agent_version,
        registeredAt: ws.registered_at || ws.created_at,
        lastHeartbeat: ws.last_heartbeat,
        connectionStatus: ws.connection_status || 'offline',
        approvalStatus: ws.approval_status || 'pending',
        isActive: Boolean(ws.is_active),
        agentHealth: ws.agent_health || 'unknown',
        status: ws.status,
        dataSource: ws.data_source,
        latestMetrics: hb
          ? {
              cpuPercent: hb.cpu_percent,
              memoryPercent: hb.memory_percent,
              diskFreeGb: hb.disk_free_gb,
              uptimeSeconds: hb.uptime_seconds,
              receivedAt: hb.received_at
            }
          : null
      };
    });

    const recentEvents = await db('security_events')
      .leftJoin('lab_systems', 'security_events.workstation_id', 'lab_systems.id')
      .where('security_events.organization_id', orgId)
      .andWhere('security_events.data_source', 'real_agent')
      .select(
        'security_events.id',
        'security_events.event_category as event_type',
        'security_events.event_code',
        'security_events.severity',
        'security_events.source_id',
        'security_events.process_name',
        'security_events.username_subject',
        'security_events.raw_payload',
        'security_events.timestamp',
        'lab_systems.system_id',
        'lab_systems.hostname',
        'lab_systems.lab_name',
        'lab_systems.last_ip as source_ip'
      )
      .orderBy('security_events.timestamp', 'desc')
      .limit(50);

    const activeAlerts = await db('alerts')
      .join('incidents', 'alerts.incident_id', 'incidents.id')
      .leftJoin('lab_systems', 'alerts.workstation_id', 'lab_systems.id')
      .where('incidents.organization_id', orgId)
      .andWhere('alerts.data_source', 'real_agent')
      .select(
        'alerts.*',
        'alerts.alert_title as title',
        'alerts.alert_message as message',
        'alerts.risk_level as severity',
        'lab_systems.system_id',
        'lab_systems.hostname',
        'lab_systems.lab_name',
        'incidents.status as incident_status'
      )
      .orderBy('alerts.created_at', 'desc')
      .limit(50);

    const connectionHistory = await db('device_heartbeats')
      .join('lab_systems', 'device_heartbeats.workstation_id', 'lab_systems.id')
      .where('lab_systems.organization_id', orgId)
      .andWhere('lab_systems.data_source', 'real_agent')
      .select(
        'device_heartbeats.*',
        'lab_systems.system_id',
        'lab_systems.hostname',
        'lab_systems.lab_name'
      )
      .orderBy('device_heartbeats.received_at', 'desc')
      .limit(40);

    const pendingQueue = workstationsWithHealth.filter((w) => w.approvalStatus === 'pending');
    const activeSecurityAlerts = activeAlerts.filter((a) => !a.is_acknowledged && a.investigation_status !== 'resolved');

    const demoCountRes = await db('lab_systems')
      .where('organization_id', orgId)
      .andWhere('data_source', 'demo_seed')
      .count('id as count')
      .first();

    return successResponse(res, {
      mode: 'live_endpoint_monitoring',
      stats: {
        totalRegisteredWorkstations: workstationsWithHealth.length,
        onlineWorkstations: workstationsWithHealth.filter((w) => w.connectionStatus === 'online').length,
        offlineWorkstations: workstationsWithHealth.filter((w) => w.connectionStatus !== 'online').length,
        pendingApprovals: pendingQueue.length,
        activeSecurityAlerts: activeSecurityAlerts.length,
        recentEventsCount: recentEvents.length,
        demoWorkstationsCount: Number(demoCountRes?.count || 0)
      },
      workstations: workstationsWithHealth,
      pendingQueue,
      recentEvents,
      activeAlerts,
      connectionHistory
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/academic/workstations/:id/details
 */
const getWorkstationDetails = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { id } = req.params;
    await markStaleWorkstationsOffline();

    const ws = await resolveWorkstationByRef(orgId, id);
    if (!ws) return errorResponse(res, 'Workstation not found', 404);

    const heartbeats = await db('device_heartbeats')
      .where('workstation_id', ws.id)
      .orderBy('received_at', 'desc')
      .limit(25);

    const events = await db('security_events')
      .where('workstation_id', ws.id)
      .orderBy('timestamp', 'desc')
      .limit(30);

    const alerts = await db('alerts')
      .where('workstation_id', ws.id)
      .orderBy('created_at', 'desc')
      .limit(20);

    const incidents = await db('incidents')
      .where('lab_system_id', ws.id)
      .orderBy('created_at', 'desc')
      .limit(20);

    const enrollments = await db('device_enrollments')
      .where('workstation_id', ws.id)
      .select('id', 'token_prefix', 'expires_at', 'used_at', 'revoked_at', 'created_at')
      .orderBy('created_at', 'desc')
      .limit(10);

    // Strip device_credential_hash before returning
    const { device_credential_hash, ...safeWs } = ws;

    return successResponse(res, {
      workstation: {
        ...safeWs,
        hasDeviceCredential: Boolean(device_credential_hash)
      },
      heartbeats,
      events,
      alerts,
      incidents,
      enrollments
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/academic/workstations/:id/enrollment-token
 * Generates a cryptographically secure, one-time enrollment token. Plaintext is returned ONLY once.
 */
const generateEnrollmentToken = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { id } = req.params;
    const ttlMinutes = Math.min(Math.max(Number(req.body?.ttlMinutes) || 60, 5), 1440);

    const ws = await resolveWorkstationByRef(orgId, id);
    if (!ws) return errorResponse(res, 'Workstation not found', 404);

    if (!ws.is_active || ws.approval_status === 'deactivated' || ws.approval_status === 'rejected') {
      return errorResponse(res, 'Cannot issue enrollment token for deactivated or rejected workstation', 400);
    }

    // Revoke previous unused tokens for this workstation cleanly
    const now = new Date();
    await db('device_enrollments')
      .where({ workstation_id: ws.id })
      .whereNull('used_at')
      .whereNull('revoked_at')
      .update({ revoked_at: now });

    const tokenData = generateSecretToken('cmet');
    const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);
    const enrollmentId = `enr-${uuidv4().slice(0, 10)}`;

    await db('device_enrollments').insert({
      id: enrollmentId,
      organization_id: orgId,
      workstation_id: ws.id,
      token_hash: tokenData.hash,
      token_prefix: tokenData.prefix,
      expires_at: expiresAt,
      used_at: null,
      revoked_at: null,
      created_by: req.user.id,
      created_at: now
    });

    await logAudit({
      userId: req.user.id,
      action: 'ENROLLMENT_TOKEN_ISSUED',
      resourceType: 'DEVICE_ENROLLMENT',
      resourceId: ws.system_id,
      ipAddress: req.ip,
      details: { enrollmentId, tokenPrefix: tokenData.prefix, expiresAt: expiresAt.toISOString() }
    });

    return successResponse(
      res,
      {
        enrollmentId,
        workstationId: ws.id,
        systemId: ws.system_id,
        enrollmentToken: tokenData.plaintext,
        tokenPrefix: tokenData.prefix,
        expiresAt: expiresAt.toISOString()
      },
      'One-time enrollment token generated. Copy it now; it cannot be retrieved again.',
      201
    );
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/academic/enrollments/:enrollmentId/revoke
 */
const revokeEnrollmentToken = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { enrollmentId } = req.params;

    const enr = await db('device_enrollments')
      .where({ id: enrollmentId, organization_id: orgId })
      .first();
    if (!enr) return errorResponse(res, 'Enrollment record not found', 404);

    await db('device_enrollments').where('id', enrollmentId).update({
      revoked_at: new Date()
    });

    await logAudit({
      userId: req.user.id,
      action: 'ENROLLMENT_TOKEN_REVOKED',
      resourceType: 'DEVICE_ENROLLMENT',
      resourceId: enrollmentId,
      ipAddress: req.ip,
      details: { workstationId: enr.workstation_id }
    });

    return successResponse(res, { id: enrollmentId, revoked: true }, 'Enrollment token revoked');
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/academic/workstations/:id/approve
 */
const approveWorkstation = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { id } = req.params;

    const ws = await resolveWorkstationByRef(orgId, id);
    if (!ws) return errorResponse(res, 'Workstation not found', 404);

    await db('lab_systems').where('id', ws.id).update({
      approval_status: 'approved',
      is_active: true,
      registered_at: ws.registered_at || new Date()
    });

    await logAudit({
      userId: req.user.id,
      action: 'WORKSTATION_APPROVED',
      resourceType: 'LAB_SYSTEM',
      resourceId: ws.system_id,
      ipAddress: req.ip,
      details: { approvedBy: req.user.full_name || req.user.email }
    });

    return successResponse(res, { id: ws.id, systemId: ws.system_id, approvalStatus: 'approved' }, 'Workstation approved for live monitoring');
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/academic/workstations/:id/reject
 */
const rejectWorkstation = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { id } = req.params;
    const { reason } = req.body || {};

    const ws = await resolveWorkstationByRef(orgId, id);
    if (!ws) return errorResponse(res, 'Workstation not found', 404);

    await db('lab_systems').where('id', ws.id).update({
      approval_status: 'rejected',
      is_active: false,
      connection_status: 'offline',
      device_credential_hash: null
    });

    await logAudit({
      userId: req.user.id,
      action: 'WORKSTATION_REJECTED',
      resourceType: 'LAB_SYSTEM',
      resourceId: ws.system_id,
      ipAddress: req.ip,
      details: { reason: reason || 'Rejected by institutional administrator' }
    });

    return successResponse(res, { id: ws.id, systemId: ws.system_id, approvalStatus: 'rejected' }, 'Workstation registration rejected');
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/academic/workstations/:id/deactivate
 */
const deactivateWorkstation = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { id } = req.params;
    const { reason } = req.body || {};

    const ws = await resolveWorkstationByRef(orgId, id);
    if (!ws) return errorResponse(res, 'Workstation not found', 404);

    await db('lab_systems').where('id', ws.id).update({
      is_active: false,
      approval_status: 'deactivated',
      connection_status: 'offline',
      status: 'offline',
      agent_health: 'deactivated'
    });

    await db('device_enrollments')
      .where('workstation_id', ws.id)
      .whereNull('used_at')
      .whereNull('revoked_at')
      .update({ revoked_at: new Date() });

    await logAudit({
      userId: req.user.id,
      action: 'WORKSTATION_DEACTIVATED',
      resourceType: 'LAB_SYSTEM',
      resourceId: ws.system_id,
      ipAddress: req.ip,
      details: { reason: reason || 'Remote agent deactivation triggered by administrator' }
    });

    return successResponse(res, { id: ws.id, systemId: ws.system_id, isActive: false, approvalStatus: 'deactivated' }, 'Workstation agent remotely deactivated');
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/academic/workstations/:id/reactivate
 */
const reactivateWorkstation = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { id } = req.params;

    const ws = await resolveWorkstationByRef(orgId, id);
    if (!ws) return errorResponse(res, 'Workstation not found', 404);

    await db('lab_systems').where('id', ws.id).update({
      is_active: true,
      approval_status: 'approved',
      agent_health: 'awaiting_heartbeat'
    });

    await logAudit({
      userId: req.user.id,
      action: 'WORKSTATION_REACTIVATED',
      resourceType: 'LAB_SYSTEM',
      resourceId: ws.system_id,
      ipAddress: req.ip,
      details: { reactivatedBy: req.user.email }
    });

    return successResponse(res, { id: ws.id, systemId: ws.system_id, isActive: true, approvalStatus: 'approved' }, 'Workstation reactivated');
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/academic/alerts
 */
const getAcademicAlerts = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { dataSource } = req.query;

    let query = db('alerts')
      .join('incidents', 'alerts.incident_id', 'incidents.id')
      .leftJoin('lab_systems', 'alerts.workstation_id', 'lab_systems.id')
      .where('incidents.organization_id', orgId)
      .select(
        'alerts.*',
        'alerts.alert_title as title',
        'alerts.alert_message as message',
        'alerts.risk_level as severity',
        'lab_systems.system_id',
        'lab_systems.hostname',
        'lab_systems.lab_name',
        'incidents.status as incident_status'
      );

    if (dataSource) {
      query = query.andWhere('alerts.data_source', dataSource);
    }

    const alerts = await query.orderBy('alerts.created_at', 'desc').limit(100);
    return successResponse(res, alerts);
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/academic/alerts/:alertId/acknowledge
 */
const acknowledgeAcademicAlert = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { alertId } = req.params;
    const { investigationStatus, analystNotes } = req.body || {};

    const alert = await db('alerts')
      .join('incidents', 'alerts.incident_id', 'incidents.id')
      .where('alerts.id', alertId)
      .andWhere('incidents.organization_id', orgId)
      .select('alerts.*')
      .first();
    if (!alert) return errorResponse(res, 'Alert not found', 404);

    const now = new Date();
    const resolvedStatus = investigationStatus || 'under_review';
    await db('alerts').where('id', alertId).update({
      is_acknowledged: true,
      acknowledged_by: req.user.id,
      acknowledged_at: now,
      investigation_status: resolvedStatus
    });

    if (alert.incident_id) {
      const incident = await db('incidents').where('id', alert.incident_id).first();
      if (incident) {
        let history = [];
        try {
          history = incident.resolution_history ? JSON.parse(incident.resolution_history) : [];
        } catch {
          history = [];
        }
        history.push({
          timestamp: now.toISOString(),
          actor: req.user.full_name || req.user.email,
          action: 'ALERT_ACKNOWLEDGED',
          note: analystNotes || 'Alert acknowledged for analyst review'
        });

        await db('incidents').where('id', incident.id).update({
          acknowledged_by: req.user.id,
          acknowledged_at: now,
          status: incident.status === 'New' ? 'Under Review' : incident.status,
          analyst_notes: analystNotes ? analystNotes : incident.analyst_notes,
          resolution_history: JSON.stringify(history),
          updated_at: now
        });
      }
    }

    await logAudit({
      userId: req.user.id,
      action: 'ACADEMIC_ALERT_ACKNOWLEDGED',
      resourceType: 'ALERT',
      resourceId: alertId,
      ipAddress: req.ip,
      details: { investigationStatus: resolvedStatus }
    });

    return successResponse(res, { alertId, isAcknowledged: true, investigationStatus: resolvedStatus }, 'Alert acknowledged');
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/academic/student-portal
 * Read-only self-scoped endpoint for authenticated Student users (and supervisory admins).
 */
const getStudentSelfPortal = async (req, res, next) => {
  try {
    const student = await db('students')
      .where('user_id', req.user.id)
      .first();

    const authLogs = await db('audit_logs')
      .where('user_id', req.user.id)
      .orderBy('timestamp', 'desc')
      .limit(20)
      .select('id', 'action', 'resource_type', 'ip_address', 'timestamp');

    return successResponse(res, {
      user: {
        id: req.user.id,
        fullName: req.user.full_name,
        email: req.user.email,
        role: req.user.role
      },
      studentProfile: student || null,
      recentAuthAuditEvents: authLogs
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/academic/network-info
 * Returns LAN-accessible URLs for remote endpoint agents (avoids hardcoding localhost).
 */
const getNetworkInfo = async (req, res) => {
  const port = Number(process.env.PORT || 5000);
  const protocol = process.env.PUBLIC_SERVER_URL?.startsWith('https://') || req.secure ? 'https' : 'http';
  const ifaces = os.networkInterfaces();
  const lanUrls = [];

  for (const name of Object.keys(ifaces)) {
    for (const iface of ifaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        lanUrls.push(`${protocol}://${iface.address}:${port}`);
      }
    }
  }

  const publicUrl = process.env.PUBLIC_SERVER_URL ? process.env.PUBLIC_SERVER_URL.replace(/\/$/, '') : null;
  const recommendedAgentServerUrl = publicUrl || lanUrls[0] || `http://127.0.0.1:${port}`;

  return successResponse(res, {
    port,
    protocol,
    publicUrl,
    lanUrls,
    recommendedAgentServerUrl,
    tlsConfigured: Boolean(publicUrl && publicUrl.startsWith('https://'))
  });
};

/**
 * POST /api/academic/workstations/:id/revoke
 * Revokes a registered demo PC's credentials and disconnects it immediately.
 */
const revokeWorkstation = async (req, res, next) => {
  try {
    const orgId = req.user.organization_id || 'org-academic-01';
    const { id } = req.params;
    const { reason } = req.body || {};

    const ws = await resolveWorkstationByRef(orgId, id);
    if (!ws) return errorResponse(res, 'Workstation not found', 404);

    const now = new Date();
    await db('lab_systems').where('id', ws.id).update({
      is_active: false,
      approval_status: 'revoked',
      connection_status: 'offline',
      status: 'offline',
      agent_health: 'revoked',
      device_credential_hash: null
    });

    await db('device_enrollments')
      .where('workstation_id', ws.id)
      .whereNull('used_at')
      .whereNull('revoked_at')
      .update({ revoked_at: now });

    await logAudit({
      userId: req.user.id,
      action: 'WORKSTATION_REVOKED',
      resourceType: 'LAB_SYSTEM',
      resourceId: ws.system_id,
      ipAddress: req.ip,
      details: { reason: reason || 'Demo PC registration revoked by authorized user' }
    });

    if (req.app?.locals?.broadcastAlert) {
      req.app.locals.broadcastAlert({
        type: 'DEMO_PC_EVENT',
        workstationId: ws.id,
        systemId: ws.system_id,
        label: 'Registration Revoked',
        connectionStatus: 'offline',
        timestamp: now.toISOString()
      });
    }

    return successResponse(res, {
      id: ws.id,
      systemId: ws.system_id,
      approvalStatus: 'revoked',
      connectionStatus: 'offline'
    }, `Registration revoked for ${ws.system_id}`);
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getLabs,
  createLab,
  updateLab,
  deleteLab,
  getMonitoringLive,
  getWorkstationDetails,
  generateEnrollmentToken,
  revokeEnrollmentToken,
  approveWorkstation,
  rejectWorkstation,
  deactivateWorkstation,
  reactivateWorkstation,
  revokeWorkstation,
  getNetworkInfo,
  getAcademicAlerts,
  acknowledgeAcademicAlert,
  getStudentSelfPortal
};
