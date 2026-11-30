const jwt = require('jsonwebtoken');
const db = require('../models/db');
const { errorResponse } = require('../utils/response');

const JWT_SECRET = process.env.JWT_SECRET || 'cybermind_default_fallback_secret_key_2026';

/**
 * Authentication Middleware: Validates Bearer JWT Token
 */
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return errorResponse(res, 'Authentication required: missing or malformed Bearer token', 401);
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    // Fetch live user and role from database to ensure not revoked or suspended
    const user = await db('users')
      .join('roles', 'users.role_id', 'roles.id')
      .leftJoin('organizations', 'users.organization_id', 'organizations.id')
      .where('users.id', decoded.userId)
      .select(
        'users.id',
        'users.email',
        'users.full_name',
        'users.status',
        'users.organization_id',
        'roles.name as role',
        'roles.id as role_id',
        'organizations.name as organization_name',
        'organizations.type as organization_type'
      )
      .first();

    if (!user) {
      return errorResponse(res, 'Invalid token: user account not found', 401);
    }

    if (user.status !== 'active') {
      return errorResponse(res, `Account access denied: status is ${user.status}`, 403);
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return errorResponse(res, 'Session token expired. Please re-authenticate', 401);
    }
    return errorResponse(res, 'Invalid token verification failed', 401);
  }
};

module.exports = {
  authenticateToken
};

