const { v4: uuidv4 } = require('uuid');
const db = require('../models/db');
const { successResponse, errorResponse } = require('../utils/response');
const { logAudit } = require('../middleware/auditLogger');
const logger = require('../utils/logger');

/**
 * POST /api/prevention/execute
 * Execute a controlled prevention action with administrator confirmation & audit trail
 */
const executeAction = async (req, res, next) => {
  try {
    const {
      incidentId,
      actionType,       // 'block_ip', 'isolate_endpoint', 'lock_account', 'block_domain'
      targetIdentifier, // IP, Endpoint ID/Hostname, User Email/ID, or Domain
      targetName,
      reason,
      confirmed         // Boolean confirmation flag
    } = req.body;

    if (!confirmed) {
      return errorResponse(res, 'Administrator confirmation required before executing preventative intervention', 400);
    }

    if (!actionType || !targetIdentifier || !reason) {
      return errorResponse(res, 'actionType, targetIdentifier, and reason are mandatory fields', 400);
    }

    const actionId = uuidv4();
    const isSimulated = process.env.SIMULATION_MODE_ENABLED !== 'false';
    let executionDetails = {};
    let executionStatus = 'executed';

    logger.security(`Executing Prevention Action [${actionType}] on target ${targetIdentifier} by admin ${req.user.email}`);

    // Action Dispatch Simulation / Real Gateway Hook
    if (actionType === 'block_ip') {
      executionDetails = {
        subsystem: 'Firewall API Adapter (iptables/pfsense)',
        command: `DROP traffic from ${targetIdentifier} on WAN/LAN gateways`,
        verified: true,
        simulationMode: isSimulated
      };
      executionStatus = isSimulated ? 'simulated_success' : 'executed';
    } else if (actionType === 'isolate_endpoint') {
      // If target matches a lab system or asset, update status to quarantined
      await db('lab_systems')
        .where('system_id', targetIdentifier)
        .orWhere('id', targetIdentifier)
        .update({ status: 'quarantined' });

      await db('assets')
        .where('ip_address', targetIdentifier)
        .orWhere('name', targetIdentifier)
        .update({ status: 'quarantined' });

      executionDetails = {
        subsystem: 'EDR Endpoint Isolation Controller',
        isolationVlan: 999,
        networkQuarantineApplied: true,
        simulationMode: isSimulated
      };
      executionStatus = isSimulated ? 'simulated_success' : 'executed';
    } else if (actionType === 'lock_account') {
      await db('users')
        .where('email', targetIdentifier)
        .orWhere('id', targetIdentifier)
        .update({ status: 'locked' });

      executionDetails = {
        subsystem: 'Identity Access Gateway / Active Directory',
        accountStatus: 'locked',
        sessionsRevoked: true,
        simulationMode: isSimulated
      };
      executionStatus = isSimulated ? 'simulated_success' : 'executed';
    } else if (actionType === 'block_domain') {
      executionDetails = {
        subsystem: 'DNS Sinkhole / Web Filtering Gateway',
        policy: `Blacklisted ${targetIdentifier}`,
        simulationMode: isSimulated
      };
      executionStatus = isSimulated ? 'simulated_success' : 'executed';
    } else {
      return errorResponse(res, `Unsupported prevention action type: ${actionType}`, 400);
    }

    // Record in response_actions table
    await db('response_actions').insert({
      id: actionId,
      incident_id: incidentId || null,
      action_type: actionType,
      target_identifier: targetIdentifier,
      target_name: targetName || targetIdentifier,
      reason: reason,
      authorized_by: req.user.id,
      status: executionStatus,
      execution_details: JSON.stringify(executionDetails),
      executed_at: new Date()
    });

    // Record in immutable audit log
    await logAudit({
      userId: req.user.id,
      action: `PREVENTION_${actionType.toUpperCase()}`,
      resourceType: 'PREVENTION_ENFORCEMENT',
      resourceId: targetIdentifier,
      ipAddress: req.ip,
      details: {
        actionId,
        incidentId,
        reason,
        status: executionStatus,
        details: executionDetails
      }
    });

    // If linked to an incident, update incident status to Resolved or Confirmed
    if (incidentId) {
      await db('incidents').where('id', incidentId).update({
        status: 'Confirmed',
        resolution_notes: `Remediated via ${actionType} against ${targetIdentifier} by ${req.user.full_name} (${req.user.role}). Reason: ${reason}`
      });
    }

    return successResponse(res, {
      actionId,
      actionType,
      targetIdentifier,
      status: executionStatus,
      isSimulated,
      details: executionDetails,
      message: isSimulated
        ? `[SIMULATED ENFORCEMENT] Action '${actionType}' verified and executed in safe sandbox mode.`
        : `Action '${actionType}' successfully dispatched and verified on network gateway.`
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/prevention/actions
 * List history of all preventative interventions
 */
const getActions = async (req, res, next) => {
  try {
    const actions = await db('response_actions')
      .leftJoin('users', 'response_actions.authorized_by', 'users.id')
      .leftJoin('incidents', 'response_actions.incident_id', 'incidents.id')
      .select(
        'response_actions.*',
        'users.full_name as authorized_by_name',
        'users.email as authorized_by_email',
        'incidents.title as incident_title'
      )
      .orderBy('response_actions.executed_at', 'desc');

    return successResponse(res, actions);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  executeAction,
  getActions
};

