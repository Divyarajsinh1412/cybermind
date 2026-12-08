const crypto = require('crypto');
const db = require('../models/db');
const { errorResponse } = require('../utils/response');
const { logAudit } = require('./auditLogger');

/**
 * Compute SHA-256 hex digest for storing enrollment tokens & device credentials securely.
 */
function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

/**
 * Generate a high-entropy token or credential and return plaintext (shown once) + SHA-256 hash.
 */
function generateSecretToken(prefix = 'cm') {
  const randomPart = crypto.randomBytes(24).toString('hex');
  const plaintext = `${prefix}_${randomPart}`;
  return {
    plaintext,
    hash: hashToken(plaintext),
    prefix: plaintext.slice(0, 12)
  };
}

function timingSafeHexEqual(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
  } catch {
    return false;
  }
}

/**
 * Device authentication middleware for enrolled Academic Guardian endpoint agents.
 * Validates per-device credential hash, revocation/deactivation status, and admin approval status.
 */
const authenticateDevice = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const rawCredential = bearerToken || req.headers['x-device-token'] || null;
    const workstationRef =
      req.headers['x-workstation-id'] ||
      (req.body && (req.body.workstationId || req.body.systemId)) ||
      req.query.workstationId;

    if (!rawCredential || !workstationRef) {
      return errorResponse(res, 'Device authentication failed: missing device credential or workstation ID', 401);
    }

    const workstation = await db('lab_systems')
      .where('id', workstationRef)
      .orWhere('system_id', String(workstationRef).trim().toUpperCase())
      .first();

    if (!workstation || !workstation.device_credential_hash) {
      return errorResponse(res, 'Device credential not recognized or workstation is not enrolled', 401);
    }

    const providedHash = hashToken(rawCredential);
    if (!timingSafeHexEqual(providedHash, workstation.device_credential_hash)) {
      await logAudit({
        userId: null,
        action: 'DEVICE_AUTH_FAILURE',
        resourceType: 'LAB_SYSTEM',
        resourceId: workstation.system_id,
        ipAddress: req.ip,
        details: { reason: 'Invalid device credential' }
      });
      return errorResponse(res, 'Invalid device credential', 401);
    }

    if (!workstation.is_active || workstation.approval_status === 'deactivated') {
      return res.status(403).json({
        success: false,
        code: 'DEVICE_DEACTIVATED',
        message: 'Workstation agent has been deactivated remotely by an administrator.'
      });
    }

    if (workstation.approval_status === 'rejected') {
      return res.status(403).json({
        success: false,
        code: 'DEVICE_REJECTED',
        message: 'Workstation enrollment has been rejected by an administrator.'
      });
    }

    if (workstation.approval_status !== 'approved') {
      return res.status(403).json({
        success: false,
        code: 'DEVICE_PENDING_APPROVAL',
        message: 'Workstation enrollment is pending administrator approval.'
      });
    }

    req.workstation = workstation;
    return next();
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  hashToken,
  generateSecretToken,
  authenticateDevice
};
