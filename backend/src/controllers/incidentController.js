const db = require('../models/db');
const { successResponse, errorResponse } = require('../utils/response');
const { logAudit } = require('../middleware/auditLogger');

/**
 * GET /api/incidents
 */
const getAllIncidents = async (req, res, next) => {
  try {
    const { environment, severity, status, category } = req.query;

    let query = db('incidents')
      .leftJoin('students', 'incidents.student_id', 'students.id')
      .leftJoin('lab_systems', 'incidents.lab_system_id', 'lab_systems.id')
      .leftJoin('assets', 'incidents.asset_id', 'assets.id')
      .leftJoin('exam_sessions', 'incidents.exam_session_id', 'exam_sessions.id')
      .select(
        'incidents.*',
        'students.full_name as student_name',
        'students.roll_number as student_roll',
        'lab_systems.system_id',
        'lab_systems.lab_name',
        'assets.name as asset_name',
        'assets.ip_address as asset_ip',
        'exam_sessions.title as exam_title'
      );

    if (environment) query = query.andWhere('incidents.environment', environment);
    if (severity) query = query.andWhere('incidents.severity', severity);
    if (status) query = query.andWhere('incidents.status', status);
    if (category) query = query.andWhere('incidents.category', category);

    const incidents = await query.orderBy('incidents.created_at', 'desc');

    return successResponse(res, incidents);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/incidents/:id
 * Retrieve comprehensive forensics package and evidence chain
 */
const getIncidentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const incident = await db('incidents')
      .leftJoin('students', 'incidents.student_id', 'students.id')
      .leftJoin('lab_systems', 'incidents.lab_system_id', 'lab_systems.id')
      .leftJoin('assets', 'incidents.asset_id', 'assets.id')
      .leftJoin('exam_sessions', 'incidents.exam_session_id', 'exam_sessions.id')
      .leftJoin('users', 'incidents.assigned_to', 'users.id')
      .where('incidents.id', id)
      .select(
        'incidents.*',
        'students.full_name as student_name',
        'students.roll_number as student_roll',
        'students.university_reg_no as student_reg',
        'students.department as student_dept',
        'lab_systems.system_id',
        'lab_systems.lab_name',
        'lab_systems.ip_address as lab_system_ip',
        'assets.name as asset_name',
        'assets.ip_address as asset_ip',
        'exam_sessions.title as exam_title',
        'exam_sessions.subject_code as exam_code',
        'users.full_name as assigned_to_name'
      )
      .first();

    if (!incident) {
      return errorResponse(res, 'Incident not found', 404);
    }

    // Fetch cryptographic evidence
    const evidence = await db('incident_evidence').where('incident_id', id);

    // Fetch associated alerts
    const alerts = await db('alerts').where('incident_id', id);

    // Fetch response actions
    const responseActions = await db('response_actions').where('incident_id', id);

    return successResponse(res, {
      ...incident,
      evidence: evidence.map(e => ({
        id: e.id,
        type: e.evidence_type,
        collectedAt: e.collected_at,
        hashSha256: e.hash_sha256,
        data: typeof e.evidence_data === 'string' ? JSON.parse(e.evidence_data) : e.evidence_data
      })),
      alerts,
      responseActions
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/incidents/:id/status
 */
const updateIncidentStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, resolutionNotes } = req.body;

    const validStatuses = ['New', 'Under Review', 'Confirmed', 'False Positive', 'Resolved'];
    if (!validStatuses.includes(status)) {
      return errorResponse(res, `Invalid status. Must be one of: ${validStatuses.join(', ')}`, 400);
    }

    const updates = {
      status,
      updated_at: new Date()
    };
    if (resolutionNotes) {
      updates.resolution_notes = resolutionNotes;
    }

    await db('incidents').where('id', id).update(updates);

    await logAudit({
      userId: req.user.id,
      action: 'INCIDENT_STATUS_CHANGE',
      resourceType: 'INCIDENT',
      resourceId: id,
      ipAddress: req.ip,
      details: { status, resolutionNotes }
    });

    return successResponse(res, { id, status }, `Incident status successfully updated to ${status}`);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/incidents/alerts/:alertId/acknowledge
 */
const acknowledgeAlert = async (req, res, next) => {
  try {
    const { alertId } = req.params;

    await db('alerts').where('id', alertId).update({
      is_acknowledged: true,
      acknowledged_by: req.user.id,
      acknowledged_at: new Date()
    });

    await logAudit({
      userId: req.user.id,
      action: 'ALERT_ACKNOWLEDGED',
      resourceType: 'ALERT',
      resourceId: alertId,
      ipAddress: req.ip,
      details: { alertId }
    });

    return successResponse(res, { alertId, isAcknowledged: true }, 'Alert marked as acknowledged');
  } catch (err) {
    next(err);
  }
};

const addIncidentNote = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { note } = req.body || {};

    if (!note || !String(note).trim()) {
      return errorResponse(res, 'Analyst note text is required', 400);
    }

    const incident = await db('incidents').where('id', id).first();
    if (!incident) {
      return errorResponse(res, 'Incident not found', 404);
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
      action: 'ANALYST_NOTE',
      note: String(note).trim()
    });

    await db('incidents').where('id', id).update({
      analyst_notes: String(note).trim(),
      resolution_history: JSON.stringify(history),
      updated_at: now
    });

    await logAudit({
      userId: req.user.id,
      action: 'INCIDENT_NOTE_ADDED',
      resourceType: 'INCIDENT',
      resourceId: id,
      ipAddress: req.ip,
      details: { note: String(note).trim() }
    });

    return successResponse(res, { id, analystNotes: String(note).trim(), resolutionHistory: history }, 'Analyst note saved');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllIncidents,
  getIncidentById,
  updateIncidentStatus,
  acknowledgeAlert,
  addIncidentNote
};

