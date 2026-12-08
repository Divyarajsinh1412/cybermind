const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const db = require('../models/db');
const { successResponse, errorResponse } = require('../utils/response');
const { logAudit } = require('../middleware/auditLogger');
const { hashToken, generateSecretToken } = require('../middleware/deviceAuth');
const { analyzeTelemetry } = require('../services/aiDetectionService');

const LATEST_AGENT_VERSION = '1.0.0';
const DEFAULT_HEARTBEAT_INTERVAL_SEC = 5;
const OFFLINE_THRESHOLD_SECONDS = 25;

const ALLOWED_EVENT_TYPES = new Set([
  'AUTH_LOGIN_SUCCESS',
  'AUTH_LOGIN_FAILURE',
  'AUTH_EXPLICIT_CREDENTIALS',
  'AUDIT_LOG_CLEARED',
  'SERVICE_INSTALLED',
  'PROCESS_SECURITY_METADATA',
  'PRIVILEGE_ASSIGNED',
  'SYSTEM_SECURITY_EVENT',
  'AGENT_CONNECTED',
  'AGENT_DISCONNECTED',
  'PROCESS_STARTED',
  'PROCESS_STOPPED'
]);

const BENIGN_DEMO_EVENT_TYPES = new Set([
  'AGENT_CONNECTED',
  'AGENT_DISCONNECTED',
  'PROCESS_STARTED',
  'PROCESS_STOPPED'
]);

function deriveEventLabel(evt) {
  if (evt.label && typeof evt.label === 'string') return evt.label.trim();
  const proc = (evt.processName || '').toLowerCase();
  if (evt.eventType === 'PROCESS_STARTED') {
    if (proc.includes('chrome')) return 'Chrome Started';
    if (proc.includes('notepad')) return 'Notepad Started';
    return `${evt.processName || 'Process'} Started`;
  }
  if (evt.eventType === 'PROCESS_STOPPED') {
    if (proc.includes('chrome')) return 'Chrome Stopped';
    if (proc.includes('notepad')) return 'Notepad Stopped';
    return `${evt.processName || 'Process'} Stopped`;
  }
  if (evt.eventType === 'AGENT_CONNECTED') return 'Agent Connected';
  if (evt.eventType === 'AGENT_DISCONNECTED') return 'Agent Disconnected';
  return evt.description || evt.eventType;
}

const FORBIDDEN_FIELDS = [
  'keystroke',
  'keystrokes',
  'keylogger',
  'password',
  'rawpassword',
  'screencapture',
  'screenshot',
  'screenshots',
  'browserhistory',
  'personalfiles',
  'clipboard'
];

function containsForbiddenTelemetry(obj) {
  if (!obj || typeof obj !== 'object') return false;
  for (const key of Object.keys(obj)) {
    const normalizedKey = key.toLowerCase().replace(/[^a-z]/g, '');
    if (FORBIDDEN_FIELDS.some((f) => normalizedKey.includes(f))) {
      return key;
    }
    if (typeof obj[key] === 'object' && obj[key] !== null) {
      const nested = containsForbiddenTelemetry(obj[key]);
      if (nested) return nested;
    }
  }
  return false;
}

/**
 * Mark real enrolled workstations offline if their last heartbeat exceeded thresholdSeconds.
 * Demo-seeded systems remain untouched so simulated classroom views stay intact.
 */
async function markStaleWorkstationsOffline(thresholdSeconds = OFFLINE_THRESHOLD_SECONDS) {
  try {
    const cutoff = new Date(Date.now() - thresholdSeconds * 1000);
    const staleSystems = await db('lab_systems')
      .where('data_source', 'real_agent')
      .andWhere('connection_status', 'online')
      .where((q) => {
        q.whereNull('last_heartbeat').orWhere('last_heartbeat', '<', cutoff);
      })
      .select('id', 'system_id', 'status');

    for (const sys of staleSystems) {
      const now = new Date();
      await db('lab_systems')
        .where('id', sys.id)
        .update({
          connection_status: 'offline',
          agent_health: 'stale',
          status: sys.status === 'online' ? 'offline' : sys.status
        });

      await db('security_events').insert({
        id: `evt-${uuidv4().slice(0, 12)}`,
        organization_id: 'org-academic-01',
        source_type: 'lab_system',
        source_id: sys.system_id,
        event_category: 'AGENT_DISCONNECTED',
        severity: 'low',
        workstation_id: sys.id,
        event_code: 'AGENT_OFFLINE',
        raw_payload: JSON.stringify({
          workstationId: sys.system_id,
          label: 'Agent Disconnected',
          description: 'Heartbeat timeout reached — agent offline',
          occurredAt: now.toISOString()
        }),
        is_simulated: false,
        data_source: 'real_agent',
        timestamp: now
      });
    }
    return staleSystems.length;
  } catch {
    return 0;
  }
}

/**
 * POST /api/agent/enroll
 * One-time enrollment using an admin-generated enrollment token.
 * Issues a unique per-device credential (returned once) and binds device identity.
 */
const enrollAgent = async (req, res, next) => {
  try {
    const {
      deviceId,
      systemId,
      enrollmentToken,
      computerName,
      hostname,
      osInfo,
      ipAddress,
      macAddress,
      agentVersion
    } = req.body || {};

    if (!enrollmentToken || typeof enrollmentToken !== 'string') {
      return errorResponse(res, 'One-time enrollmentToken is required', 400);
    }

    const tokenHash = hashToken(enrollmentToken.trim());
    const enrollment = await db('device_enrollments')
      .where('token_hash', tokenHash)
      .first();

    if (!enrollment) {
      await logAudit({
        userId: null,
        action: 'DEVICE_ENROLL_FAILED',
        resourceType: 'DEVICE_ENROLLMENT',
        resourceId: 'UNKNOWN',
        ipAddress: req.ip,
        details: { reason: 'Unrecognized enrollment token' }
      });
      return errorResponse(res, 'Invalid enrollment token', 401);
    }

    if (enrollment.revoked_at) {
      return errorResponse(res, 'Enrollment token has been revoked by an administrator', 403);
    }

    if (enrollment.used_at) {
      return errorResponse(res, 'One-time enrollment token has already been consumed', 409);
    }

    if (new Date(enrollment.expires_at) <= new Date()) {
      return errorResponse(res, 'Enrollment token has expired. Request a new token from your administrator.', 403);
    }

    const workstation = await db('lab_systems').where('id', enrollment.workstation_id).first();
    if (!workstation) {
      return errorResponse(res, 'Target workstation record not found', 404);
    }

    const expectedDeviceId = (deviceId || systemId || '').trim().toUpperCase();
    if (expectedDeviceId && expectedDeviceId !== workstation.system_id.toUpperCase()) {
      return errorResponse(
        res,
        `Registration token belongs to ${workstation.system_id}, not ${expectedDeviceId}`,
        403
      );
    }

    if (!workstation.is_active || workstation.approval_status === 'deactivated' || workstation.approval_status === 'rejected' || workstation.approval_status === 'revoked') {
      return errorResponse(res, 'Workstation is deactivated, rejected, or revoked and cannot enroll', 403);
    }

    const deviceSecret = generateSecretToken('cmdv');
    const now = new Date();
    const resolvedHostname = (computerName || hostname || workstation.hostname || workstation.system_id).trim();

    await db('lab_systems').where('id', workstation.id).update({
      hostname: resolvedHostname,
      os_info: osInfo ? String(osInfo).trim().slice(0, 250) : workstation.os_info,
      ip_address: ipAddress ? String(ipAddress).trim() : workstation.ip_address,
      last_ip: req.ip || ipAddress || workstation.ip_address,
      mac_address: macAddress ? String(macAddress).trim() : workstation.mac_address,
      agent_version: agentVersion ? String(agentVersion).trim() : LATEST_AGENT_VERSION,
      registered_at: workstation.registered_at || now,
      device_credential_hash: deviceSecret.hash,
      credential_issued_at: now,
      data_source: 'real_agent',
      connection_status: 'offline',
      agent_health: 'enrolled'
    });

    await db('device_enrollments').where('id', enrollment.id).update({
      used_at: now
    });

    await logAudit({
      userId: enrollment.created_by || null,
      action: 'WORKSTATION_ENROLLED',
      resourceType: 'LAB_SYSTEM',
      resourceId: workstation.system_id,
      ipAddress: req.ip,
      details: {
        computerName: resolvedHostname,
        osInfo,
        agentVersion: agentVersion || LATEST_AGENT_VERSION,
        approvalStatus: workstation.approval_status
      }
    });

    return successResponse(
      res,
      {
        workstationId: workstation.id,
        systemId: workstation.system_id,
        computerName: resolvedHostname,
        labName: workstation.lab_name,
        roomNumber: workstation.room_number,
        approvalStatus: workstation.approval_status,
        isActive: Boolean(workstation.is_active),
        deviceCredential: deviceSecret.plaintext,
        heartbeatIntervalSeconds: DEFAULT_HEARTBEAT_INTERVAL_SEC,
        latestAgentVersion: LATEST_AGENT_VERSION
      },
      'Agent enrolled successfully using one-time token',
      201
    );
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/agent/heartbeat
 * Authenticated periodic health & liveness update from an approved workstation agent.
 */
const recordHeartbeat = async (req, res, next) => {
  try {
    const ws = req.workstation;
    const {
      cpuPercent,
      memoryPercent,
      diskFreeGb,
      uptimeSeconds,
      agentHealth,
      agentVersion,
      ipAddress,
      osInfo
    } = req.body || {};

    const now = new Date();
    const health = ['healthy', 'degraded', 'warning'].includes(agentHealth) ? agentHealth : 'healthy';
    const resolvedIp = (ipAddress && String(ipAddress).trim()) || req.ip || ws.ip_address;

    await db('device_heartbeats').insert({
      id: `hb-${uuidv4().slice(0, 12)}`,
      workstation_id: ws.id,
      agent_version: agentVersion ? String(agentVersion).trim() : ws.agent_version || LATEST_AGENT_VERSION,
      agent_health: health,
      cpu_percent: typeof cpuPercent === 'number' ? Math.max(0, Math.min(100, cpuPercent)) : null,
      memory_percent: typeof memoryPercent === 'number' ? Math.max(0, Math.min(100, memoryPercent)) : null,
      disk_free_gb: typeof diskFreeGb === 'number' ? Math.max(0, diskFreeGb) : null,
      uptime_seconds: typeof uptimeSeconds === 'number' ? Math.max(0, Math.round(uptimeSeconds)) : null,
      ip_address: resolvedIp,
      os_info: osInfo ? String(osInfo).trim().slice(0, 250) : ws.os_info,
      received_at: now
    });

    const wasOffline = ws.connection_status !== 'online';
    const preservedStatus = ['violation', 'suspicious', 'locked'].includes(ws.status) ? ws.status : 'online';

    await db('lab_systems').where('id', ws.id).update({
      last_heartbeat: now,
      connection_status: 'online',
      status: preservedStatus,
      agent_health: health,
      agent_version: agentVersion ? String(agentVersion).trim() : ws.agent_version || LATEST_AGENT_VERSION,
      last_ip: resolvedIp,
      os_info: osInfo ? String(osInfo).trim().slice(0, 250) : ws.os_info
    });

    if (wasOffline) {
      await db('security_events').insert({
        id: `evt-${uuidv4().slice(0, 12)}`,
        organization_id: ws.organization_id || 'org-academic-01',
        source_type: 'lab_system',
        source_id: ws.system_id,
        event_category: 'AGENT_CONNECTED',
        severity: 'low',
        workstation_id: ws.id,
        event_code: 'AGENT_ONLINE',
        raw_payload: JSON.stringify({
          workstationId: ws.system_id,
          computerName: ws.hostname,
          label: 'Agent Connected',
          description: 'Windows endpoint agent established authenticated session',
          occurredAt: now.toISOString()
        }),
        is_simulated: false,
        data_source: 'real_agent',
        timestamp: now
      });

      await logAudit({
        userId: null,
        action: 'WORKSTATION_ONLINE',
        resourceType: 'LAB_SYSTEM',
        resourceId: ws.system_id,
        ipAddress: resolvedIp,
        details: { agentHealth: health, agentVersion: agentVersion || ws.agent_version }
      });

      if (req.app?.locals?.broadcastAlert) {
        req.app.locals.broadcastAlert({
          type: 'DEMO_PC_EVENT',
          workstationId: ws.id,
          systemId: ws.system_id,
          label: 'Agent Connected',
          connectionStatus: 'online',
          timestamp: now.toISOString()
        });
      }
    }

    return successResponse(res, {
      workstationId: ws.id,
      systemId: ws.system_id,
      connectionStatus: 'online',
      approvalStatus: ws.approval_status,
      isActive: Boolean(ws.is_active),
      heartbeatIntervalSeconds: DEFAULT_HEARTBEAT_INTERVAL_SEC,
      latestAgentVersion: LATEST_AGENT_VERSION,
      serverTime: now.toISOString()
    }, 'Heartbeat recorded');
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/agent/telemetry
 * Ingest explicitly permitted OS security & login audit events from approved agents.
 * Enforces strict privacy policy guardrails and feeds real telemetry into Isolation Forest AI.
 */
const ingestTelemetry = async (req, res, next) => {
  try {
    const ws = req.workstation;
    const rawEvents = Array.isArray(req.body?.events) ? req.body.events : (req.body?.eventType ? [req.body] : []);

    if (rawEvents.length === 0) {
      return errorResponse(res, 'At least one telemetry event is required in events[]', 400);
    }

    if (rawEvents.length > 50) {
      return errorResponse(res, 'Maximum 50 telemetry events permitted per batch', 400);
    }

    // Strict privacy validation: forbid keystrokes, passwords, screen captures, browser history, or personal files
    for (const evt of rawEvents) {
      const forbiddenField = containsForbiddenTelemetry(evt);
      if (forbiddenField) {
        await logAudit({
          userId: null,
          action: 'FORBIDDEN_TELEMETRY_REJECTED',
          resourceType: 'LAB_SYSTEM',
          resourceId: ws.system_id,
          ipAddress: req.ip,
          details: { rejectedField: forbiddenField }
        });
        return res.status(400).json({
          success: false,
          code: 'PRIVACY_POLICY_VIOLATION',
          message: `Telemetry rejected: field '${forbiddenField}' is prohibited by Academic Guardian privacy policy.`
        });
      }

      if (!evt.eventType || !ALLOWED_EVENT_TYPES.has(evt.eventType)) {
        return errorResponse(
          res,
          `Event type '${evt.eventType || 'UNKNOWN'}' is not in the approved institutional monitoring policy.`,
          400
        );
      }
    }

    const now = new Date();
    const insertedEvents = [];

    for (const evt of rawEvents) {
      const eventId = `evt-${uuidv4().slice(0, 12)}`;
      const severity = ['low', 'medium', 'high', 'critical'].includes((evt.severity || '').toLowerCase())
        ? evt.severity.toLowerCase()
        : (evt.eventType === 'AUDIT_LOG_CLEARED' ? 'high' : evt.eventType === 'AUTH_LOGIN_FAILURE' ? 'medium' : 'low');

      const friendlyLabel = deriveEventLabel(evt);
      const record = {
        id: eventId,
        organization_id: ws.organization_id || 'org-academic-01',
        source_type: 'lab_system',
        source_id: ws.system_id,
        event_category: evt.eventType,
        severity,
        workstation_id: ws.id,
        event_code: evt.eventCode ? String(evt.eventCode).slice(0, 50) : null,
        process_name: evt.processName ? String(evt.processName).slice(0, 250) : null,
        username_subject: evt.usernameSubject ? String(evt.usernameSubject).slice(0, 150) : null,
        raw_payload: JSON.stringify({
          workstationId: ws.system_id,
          computerName: ws.hostname,
          sourceIp: (evt.sourceIp && String(evt.sourceIp).trim()) || ws.last_ip || ws.ip_address,
          eventCode: evt.eventCode || null,
          label: friendlyLabel,
          description: evt.description || friendlyLabel,
          logSource: evt.logSource || 'Windows Endpoint Agent',
          processName: evt.processName || null,
          processId: evt.processId || null,
          usernameSubject: evt.usernameSubject || null,
          logonType: evt.logonType || null,
          occurredAt: evt.timestamp || now.toISOString()
        }),
        is_simulated: false,
        data_source: 'real_agent',
        timestamp: evt.timestamp ? new Date(evt.timestamp) : now
      };

      await db('security_events').insert(record);
      insertedEvents.push({ ...record, label: friendlyLabel });

      if (evt.eventType === 'AUTH_LOGIN_SUCCESS' || evt.eventType === 'AUTH_LOGIN_FAILURE') {
        await db('authentication_events').insert({
          id: `auth-${uuidv4().slice(0, 12)}`,
          security_event_id: eventId,
          user_identifier: evt.usernameSubject ? String(evt.usernameSubject).slice(0, 150) : 'SYSTEM_ACCOUNT',
          system_id: ws.system_id,
          ip_address: (evt.sourceIp && String(evt.sourceIp).trim()) || ws.last_ip || ws.ip_address,
          event_type: evt.eventType === 'AUTH_LOGIN_SUCCESS' ? 'login_success' : 'login_failure',
          failure_reason: evt.eventType === 'AUTH_LOGIN_FAILURE' ? (evt.description || 'OS authentication failure audit event') : null,
          timestamp: record.timestamp
        });
      }
    }

    // Refresh workstation heartbeat timestamp cleanly
    await db('lab_systems').where('id', ws.id).update({
      last_heartbeat: now,
      connection_status: insertedEvents.every((e) => e.event_category === 'AGENT_DISCONNECTED') ? 'offline' : 'online'
    });

    // Broadcast permitted live process/connection event immediately to UI
    if (req.app?.locals?.broadcastAlert) {
      const latest = insertedEvents[insertedEvents.length - 1];
      req.app.locals.broadcastAlert({
        type: 'DEMO_PC_EVENT',
        workstationId: ws.id,
        systemId: ws.system_id,
        eventType: latest.event_category,
        label: latest.label,
        processName: latest.process_name,
        timestamp: latest.timestamp instanceof Date ? latest.timestamp.toISOString() : latest.timestamp
      });
    }

    // Only run Isolation Forest / incident escalation on security audit events (not benign Chrome/Notepad telemetry)
    const securityAuditEvents = insertedEvents.filter((e) => !BENIGN_DEMO_EVENT_TYPES.has(e.event_category));
    if (securityAuditEvents.length === 0) {
      return successResponse(
        res,
        {
          ingestedCount: insertedEvents.length,
          workstationId: ws.id,
          systemId: ws.system_id,
          anomalyScore: 0,
          alertGenerated: false,
          alert: null,
          incident: null
        },
        'Approved process/connection telemetry ingested',
        201
      );
    }

    // Derive real feature vector from last 15 minutes of verified security telemetry on this workstation
    const fifteenMinAgo = new Date(Date.now() - 15 * 60 * 1000);
    const recentWsEvents = await db('security_events')
      .where('workstation_id', ws.id)
      .andWhere('data_source', 'real_agent')
      .andWhere('timestamp', '>=', fifteenMinAgo)
      .whereNotIn('event_category', Array.from(BENIGN_DEMO_EVENT_TYPES))
      .select('event_category', 'event_code', 'process_name', 'raw_payload');

    const failedLogins15m = recentWsEvents.filter((e) => e.event_category === 'AUTH_LOGIN_FAILURE').length;
    const privFlags = recentWsEvents.some((e) =>
      ['PRIVILEGE_ASSIGNED', 'SERVICE_INSTALLED', 'AUDIT_LOG_CLEARED'].includes(e.event_category)
    ) ? 1 : 0;
    const hour = now.getHours();
    const offHoursFlag = (hour < 7 || hour >= 20) ? 1 : 0;

    const features = {
      failed_login_count_15m: failedLogins15m,
      conn_per_min: Math.max(1, Math.round(recentWsEvents.length / 5)),
      egress_bytes_mb: 0.5,
      unique_dest_ports: 1,
      off_hours_flag: offHoursFlag,
      privilege_escalation_flag: privFlags,
      restricted_domain_queries: 0
    };

    const aiResult = await analyzeTelemetry(features);

    // Check high-signal deterministic OS security audit triggers alongside Isolation Forest
    const auditLogCleared = insertedEvents.some((e) => e.event_category === 'AUDIT_LOG_CLEARED');
    const newServiceInstalled = insertedEvents.some((e) => e.event_category === 'SERVICE_INSTALLED');
    const shouldRaiseAlert =
      aiResult.isAnomaly ||
      failedLogins15m >= 4 ||
      auditLogCleared ||
      newServiceInstalled;

    let generatedAlert = null;
    let generatedIncident = null;

    if (shouldRaiseAlert) {
      const severityLabel = auditLogCleared || failedLogins15m >= 8
        ? 'High'
        : aiResult.riskLevel === 'Critical'
          ? 'High'
          : aiResult.riskLevel || 'Medium';

      const reasons = [];
      if (failedLogins15m >= 4) {
        reasons.push(`${failedLogins15m} failed OS authentication attempts observed within 15 minutes`);
      }
      if (auditLogCleared) {
        reasons.push('Windows Security Audit Log cleared event (Event ID 1102) recorded');
      }
      if (newServiceInstalled) {
        reasons.push('New system service installation recorded (Event ID 7045)');
      }
      if (aiResult.isAnomaly && aiResult.explanation) {
        reasons.push(`Isolation Forest anomaly score ${Number(aiResult.anomalyScore).toFixed(3)}: ${aiResult.explanation}`);
      }

      const reasonSummary = reasons.join('; ') || 'Anomalous workstation telemetry pattern flagged for analyst verification.';

      // Neutral, non-accusatory framing (Module 5 rule: must not accuse a student automatically)
      const neutralTitle = `Telemetry Anomaly Review Required — ${ws.system_id} (${ws.hostname})`;
      const neutralDescription = `Automated analysis flagged telemetry requiring security analyst review on workstation ${ws.system_id} (${ws.lab_name}): ${reasonSummary}. Note: Telemetry anomalies indicate system or authentication patterns and do not establish user misconduct without analyst investigation.`;

      const detId = `det-${uuidv4().slice(0, 12)}`;
      await db('detection_results').insert({
        id: detId,
        security_event_id: insertedEvents[0].id,
        detection_engine: aiResult.modelUsed || 'isolation_forest_ml',
        is_anomaly: true,
        anomaly_score: aiResult.anomalyScore || 0.78,
        rule_name: auditLogCleared ? 'WINDOWS_AUDIT_LOG_CLEARED' : failedLogins15m >= 4 ? 'MULTIPLE_FAILED_LOGONS' : 'ISOLATION_FOREST_ANOMALY',
        feature_contributions: JSON.stringify(features),
        explanation: reasonSummary,
        timestamp: now
      });

      const incId = `inc-${uuidv4().slice(0, 10)}`;
      const evidenceHash = crypto
        .createHash('sha256')
        .update(JSON.stringify({ workstationId: ws.system_id, events: insertedEvents.map((e) => e.id), features }))
        .digest('hex');

      await db('incidents').insert({
        id: incId,
        organization_id: ws.organization_id || 'org-academic-01',
        environment: 'academic',
        title: neutralTitle,
        technical_description: neutralDescription,
        plain_english_summary: reasonSummary,
        severity: severityLabel,
        status: 'New',
        category: auditLogCleared ? 'Audit Tampering Indicator' : failedLogins15m >= 4 ? 'Authentication Anomaly' : 'Endpoint Behavior Anomaly',
        student_id: null,
        lab_system_id: ws.id,
        asset_id: null,
        exam_session_id: null,
        assigned_to: null,
        resolution_notes: null,
        analyst_notes: null,
        resolution_history: JSON.stringify([
          {
            timestamp: now.toISOString(),
            actor: 'Isolation Forest Engine',
            action: 'INCIDENT_CREATED',
            note: reasonSummary
          }
        ]),
        evidence_refs: JSON.stringify([{
          type: 'TELEMETRY_BATCH',
          eventIds: insertedEvents.map((e) => e.id),
          sha256: evidenceHash
        }]),
        is_simulated: false,
        data_source: 'real_agent',
        created_at: now,
        updated_at: now
      });

      await db('incident_evidence').insert({
        id: `evi-${uuidv4().slice(0, 10)}`,
        incident_id: incId,
        evidence_type: 'AGENT_TELEMETRY_AUDIT',
        evidence_data: JSON.stringify({
          workstationId: ws.system_id,
          hostname: ws.hostname,
          labName: ws.lab_name,
          eventCount: insertedEvents.length,
          eventCodes: insertedEvents.map((e) => e.event_code).filter(Boolean),
          anomalyScore: aiResult.anomalyScore,
          features
        }),
        hash_sha256: evidenceHash,
        collected_at: now
      });

      const alertId = `alt-${uuidv4().slice(0, 10)}`;
      await db('alerts').insert({
        id: alertId,
        incident_id: incId,
        workstation_id: ws.id,
        target_role: 'College IT Administrator',
        alert_title: neutralTitle,
        alert_message: reasonSummary,
        recommended_action: 'Inspect correlated OS audit events and workstation heartbeat history before taking any manual action.',
        risk_level: severityLabel,
        anomaly_score: aiResult.anomalyScore || 0.78,
        reason: reasonSummary,
        investigation_status: 'open',
        data_source: 'real_agent',
        is_acknowledged: false,
        created_at: now
      });

      // Mark workstation as suspicious for analyst attention ONLY — NO automatic blocking/isolation
      await db('lab_systems').where('id', ws.id).update({
        status: 'suspicious',
        last_heartbeat: now,
        connection_status: 'online'
      });

      generatedAlert = {
        id: alertId,
        incidentId: incId,
        workstationId: ws.id,
        systemId: ws.system_id,
        severity: severityLabel,
        anomalyScore: aiResult.anomalyScore,
        reason: reasonSummary,
        investigationStatus: 'open',
        timestamp: now.toISOString()
      };
      generatedIncident = { id: incId, title: neutralTitle, severity: severityLabel, status: 'New' };

      if (req.app && req.app.locals && typeof req.app.locals.broadcastAlert === 'function') {
        req.app.locals.broadcastAlert({
          type: 'REAL_WORKSTATION_ALERT',
          environment: 'academic',
          alert: generatedAlert,
          incident: generatedIncident
        });
      }
    }

    return successResponse(
      res,
      {
        ingestedCount: insertedEvents.length,
        workstationId: ws.id,
        systemId: ws.system_id,
        anomalyScore: aiResult.anomalyScore,
        alertGenerated: Boolean(generatedAlert),
        alert: generatedAlert,
        incident: generatedIncident
      },
      'Approved security telemetry ingested',
      201
    );
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/agent/config
 * Returns sanctioned collector configuration for the authenticated workstation.
 */
const getAgentConfig = async (req, res) => {
  const ws = req.workstation;
  return successResponse(res, {
    workstationId: ws.id,
    systemId: ws.system_id,
    labName: ws.lab_name,
    roomNumber: ws.room_number,
    isActive: Boolean(ws.is_active),
    approvalStatus: ws.approval_status,
    heartbeatIntervalSeconds: DEFAULT_HEARTBEAT_INTERVAL_SEC,
    latestAgentVersion: LATEST_AGENT_VERSION,
    allowedEventTypes: Array.from(ALLOWED_EVENT_TYPES),
    privacyPolicy: {
      forbiddenCollection: [
        'keylogging',
        'password_capture',
        'screen_recording',
        'personal_files',
        'browser_history'
      ]
    }
  });
};

/**
 * GET /api/agent/version
 * Public version manifest endpoint for lightweight agent update checks.
 */
const getAgentVersion = async (req, res) => {
  return successResponse(res, {
    latestVersion: LATEST_AGENT_VERSION,
    minSupportedVersion: '1.0.0',
    releaseDate: '2026-12-04',
    platform: 'Windows 10 / 11 (PowerShell + Node.js)',
    notes: 'Academic Guardian Institutional Audit Agent v1.0.0'
  });
};

/**
 * POST /api/agent/disconnect
 * Graceful shutdown notification when an administrator stops the agent on a demo PC.
 */
const disconnectAgent = async (req, res, next) => {
  try {
    const ws = req.workstation;
    const now = new Date();

    await db('lab_systems').where('id', ws.id).update({
      connection_status: 'offline',
      status: 'offline',
      agent_health: 'disconnected'
    });

    await db('security_events').insert({
      id: `evt-${uuidv4().slice(0, 12)}`,
      organization_id: ws.organization_id || 'org-academic-01',
      source_type: 'lab_system',
      source_id: ws.system_id,
      event_category: 'AGENT_DISCONNECTED',
      severity: 'low',
      workstation_id: ws.id,
      event_code: 'AGENT_OFFLINE',
      raw_payload: JSON.stringify({
        workstationId: ws.system_id,
        computerName: ws.hostname,
        label: 'Agent Disconnected',
        description: 'Windows endpoint agent stopped cleanly',
        occurredAt: now.toISOString()
      }),
      is_simulated: false,
      data_source: 'real_agent',
      timestamp: now
    });

    await logAudit({
      userId: null,
      action: 'WORKSTATION_DISCONNECTED',
      resourceType: 'LAB_SYSTEM',
      resourceId: ws.system_id,
      ipAddress: req.ip,
      details: { reason: 'Graceful agent shutdown' }
    });

    if (req.app?.locals?.broadcastAlert) {
      req.app.locals.broadcastAlert({
        type: 'DEMO_PC_EVENT',
        workstationId: ws.id,
        systemId: ws.system_id,
        label: 'Agent Disconnected',
        connectionStatus: 'offline',
        timestamp: now.toISOString()
      });
    }

    return successResponse(res, { systemId: ws.system_id, connectionStatus: 'offline' }, 'Agent disconnected');
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  markStaleWorkstationsOffline,
  enrollAgent,
  recordHeartbeat,
  ingestTelemetry,
  disconnectAgent,
  getAgentConfig,
  getAgentVersion
};
