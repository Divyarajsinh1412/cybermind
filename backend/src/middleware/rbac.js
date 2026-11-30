const { errorResponse } = require('../utils/response');

/**
 * Role-Based Access Control Middleware
 * Supports multiple allowed roles or hierarchy.
 * 'Super Administrator' is always authorized for platform-wide operations.
 * 
 * @param {string[]} allowedRoles Array of role names permitted to access endpoint
 */
const requireRoles = (allowedRoles = []) => {
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, 'Unauthorized: user identity not established', 401);
    }

    const userRole = req.user.role;

    // Super Administrator has platform-wide authorization
    if (userRole === 'Super Administrator') {
      return next();
    }

    if (!allowedRoles.includes(userRole)) {
      return errorResponse(
        res,
        `Access denied: role '${userRole}' does not possess required privileges [${allowedRoles.join(', ')}]`,
        403
      );
    }

    next();
  };
};

module.exports = {
  requireRoles
};

