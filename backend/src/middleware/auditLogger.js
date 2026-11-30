const { v4: uuidv4 } = require('uuid');
const db = require('../models/db');
const logger = require('../utils/logger');

/**
 * Creates an immutable audit log record in database
 */
const logAudit = async ({ userId, action, resourceType, resourceId, ipAddress, details }) => {
  try {
    const record = {
      id: uuidv4(),
      user_id: userId || null,
      action,
      resource_type: resourceType,
      resource_id: resourceId ? String(resourceId) : null,
      ip_address: ipAddress || '127.0.0.1',
      details: typeof details === 'object' ? JSON.stringify(details) : String(details),
      timestamp: new Date()
    };
    await db('audit_logs').insert(record);
    logger.security(`Audit: [${action}] on ${resourceType}:${resourceId || 'ALL'} by User:${userId || 'ANONYMOUS'}`);
  } catch (err) {
    logger.error('Failed to write audit log record', err);
  }
};

module.exports = {
  logAudit
};

