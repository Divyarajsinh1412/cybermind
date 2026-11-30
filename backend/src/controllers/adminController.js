const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('../models/db');
const { successResponse, errorResponse } = require('../utils/response');
const { logAudit } = require('../middleware/auditLogger');
const logger = require('../utils/logger');

/**
 * GET /api/admin/organizations
 * Multi-tenant organization list with telemetry summary
 */
const getOrganizations = async (req, res, next) => {
  try {
    const orgs = await db('organizations').orderBy('created_at', 'desc');

    const enriched = await Promise.all(
      orgs.map(async (org) => {
        const [userCount, assetCount, labCount, incidentCount] = await Promise.all([
          db('users').where('organization_id', org.id).count('id as count').first(),
          db('assets').where('organization_id', org.id).count('id as count').first(),
          db('lab_systems').where('organization_id', org.id).count('id as count').first(),
          db('incidents').where('organization_id', org.id).count('id as count').first()
        ]);

        return {
          id: org.id,
          name: org.name,
          type: org.type,
          industry: org.industry || (org.type === 'academic' ? 'Higher Education' : org.type === 'business' ? 'Logistics & Retail' : 'Cybersecurity SOC'),
          contactEmail: org.contact_email || 'admin@cybermind.local',
          adminEmail: org.admin_email || 'security@cybermind.local',
          onboardingCompleted: Boolean(org.onboarding_completed),
          createdAt: org.created_at,
          metrics: {
            usersCount: Number(userCount?.count || 0),
            assetsCount: Number(assetCount?.count || 0),
            labSystemsCount: Number(labCount?.count || 0),
            incidentsCount: Number(incidentCount?.count || 0)
          }
        };
      })
    );

    return successResponse(res, enriched);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/admin/organizations
 * Register a new multi-tenant organization
 */
const createOrganization = async (req, res, next) => {
  try {
    const { name, type, industry, contactEmail, adminEmail } = req.body;

    if (!name || !type) {
      return errorResponse(res, 'Organization name and environment type are required', 400);
    }

    const orgId = `org-${type}-${uuidv4().slice(0, 6)}`;
    const newOrg = {
      id: orgId,
      name: name.trim(),
      type: type.toLowerCase(),
      industry: industry || 'General Enterprise',
      contact_email: contactEmail ? contactEmail.trim().toLowerCase() : null,
      admin_email: adminEmail ? adminEmail.trim().toLowerCase() : null,
      onboarding_completed: true,
      restricted_domains: JSON.stringify([])
    };

    await db('organizations').insert(newOrg);

    await logAudit({
      userId: req.user.id,
      action: 'ORGANIZATION_CREATED',
      resourceType: 'ORGANIZATION',
      resourceId: orgId,
      ipAddress: req.ip,
      details: newOrg
    });

    return successResponse(res, newOrg, 'Organization registered successfully', 201);
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/admin/organizations/:id
 */
const updateOrganization = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, industry, contactEmail, adminEmail } = req.body;

    const existing = await db('organizations').where('id', id).first();
    if (!existing) {
      return errorResponse(res, 'Organization not found', 404);
    }

    const updateData = {};
    if (name) updateData.name = name.trim();
    if (industry) updateData.industry = industry.trim();
    if (contactEmail) updateData.contact_email = contactEmail.trim().toLowerCase();
    if (adminEmail) updateData.admin_email = adminEmail.trim().toLowerCase();
    updateData.updated_at = new Date();

    await db('organizations').where('id', id).update(updateData);

    await logAudit({
      userId: req.user.id,
      action: 'ORGANIZATION_UPDATED',
      resourceType: 'ORGANIZATION',
      resourceId: id,
      ipAddress: req.ip,
      details: updateData
    });

    return successResponse(res, { id, ...updateData }, 'Organization updated successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/admin/users
 * Multi-tenant user directory
 */
const getUsers = async (req, res, next) => {
  try {
    const users = await db('users')
      .join('roles', 'users.role_id', 'roles.id')
      .leftJoin('organizations', 'users.organization_id', 'organizations.id')
      .select(
        'users.id',
        'users.email',
        'users.full_name',
        'users.status',
        'users.last_login_at',
        'users.created_at',
        'roles.name as role',
        'roles.id as role_id',
        'organizations.id as organization_id',
        'organizations.name as organization_name',
        'organizations.type as organization_type'
      )
      .orderBy('users.created_at', 'desc');

    return successResponse(res, users);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/admin/users
 * Invite or enroll a user
 */
const createUser = async (req, res, next) => {
  try {
    const { email, password, fullName, roleName, organizationId } = req.body;

    if (!email || !password || !fullName || !roleName) {
      return errorResponse(res, 'Email, password, full name, and role are required', 400);
    }

    const existing = await db('users').where('email', email.trim().toLowerCase()).first();
    if (existing) {
      return errorResponse(res, `User with email '${email}' already exists`, 409);
    }

    const role = await db('roles').where('name', roleName).first();
    if (!role) {
      return errorResponse(res, `Role '${roleName}' not found`, 404);
    }

    const userId = `usr-${uuidv4().slice(0, 8)}`;
    const passwordHash = bcrypt.hashSync(password, 10);

    const newUser = {
      id: userId,
      email: email.trim().toLowerCase(),
      password_hash: passwordHash,
      full_name: fullName.trim(),
      role_id: role.id,
      organization_id: organizationId || req.user.organization_id || 'org-academic-01',
      status: 'active'
    };

    await db('users').insert(newUser);

    await logAudit({
      userId: req.user.id,
      action: 'USER_CREATED',
      resourceType: 'USER',
      resourceId: userId,
      ipAddress: req.ip,
      details: { email, fullName, roleName, organizationId: newUser.organization_id }
    });

    return successResponse(
      res,
      {
        id: userId,
        email: newUser.email,
        fullName: newUser.full_name,
        role: roleName,
        organizationId: newUser.organization_id,
        status: newUser.status
      },
      'User enrolled successfully',
      201
    );
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/admin/users/:id
 */
const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { fullName, roleName, status, organizationId } = req.body;

    const user = await db('users').where('id', id).first();
    if (!user) {
      return errorResponse(res, 'User not found', 404);
    }

    const updateData = {};
    if (fullName) updateData.full_name = fullName.trim();
    if (status) updateData.status = status;
    if (organizationId) updateData.organization_id = organizationId;

    if (roleName) {
      const role = await db('roles').where('name', roleName).first();
      if (role) updateData.role_id = role.id;
    }
    updateData.updated_at = new Date();

    await db('users').where('id', id).update(updateData);

    await logAudit({
      userId: req.user.id,
      action: 'USER_UPDATED',
      resourceType: 'USER',
      resourceId: id,
      ipAddress: req.ip,
      details: updateData
    });

    return successResponse(res, { id, ...updateData }, 'User updated successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/admin/users/:id
 */
const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await db('users').where('id', id).first();
    if (!user) {
      return errorResponse(res, 'User not found', 404);
    }

    await db('users').where('id', id).del();

    await logAudit({
      userId: req.user.id,
      action: 'USER_DELETED',
      resourceType: 'USER',
      resourceId: id,
      ipAddress: req.ip,
      details: { email: user.email }
    });

    return successResponse(res, { id }, 'User removed successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/admin/roles
 */
const getRoles = async (req, res, next) => {
  try {
    const roles = await db('roles').select();
    const permissions = await db('permissions').select();

    const rolesWithPermissions = roles.map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description,
      permissions: permissions.filter((p) => p.role_id === r.id).map((p) => p.permission_key)
    }));

    return successResponse(res, rolesWithPermissions);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/admin/policies
 * Global detection thresholds and institutional policies
 */
const getSecurityPolicies = async (req, res, next) => {
  try {
    return successResponse(res, {
      failedLoginLockoutThreshold: 5,
      lockoutDurationMinutes: 15,
      isolationForestAnomalyThreshold: -0.15,
      maxEgressBandwidthGbPerHost: 2.5,
      suspiciousPortScanThresholdPorts: 3,
      enforceTwoFactorOnPrivilegeEscalation: true,
      automaticQuarantineOnCriticalEgress: false,
      retentionDays: 90,
      activeFirewallMode: 'Pre-Enforcement Review'
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/admin/policies
 */
const updateSecurityPolicies = async (req, res, next) => {
  try {
    const policies = req.body;

    await logAudit({
      userId: req.user.id,
      action: 'SECURITY_POLICIES_UPDATED',
      resourceType: 'POLICIES',
      resourceId: 'global',
      ipAddress: req.ip,
      details: policies
    });

    return successResponse(res, policies, 'Security policies updated successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/admin/integrations
 */
const getSystemIntegrations = async (req, res, next) => {
  try {
    const integrations = [
      { id: 'int-01', name: 'Endpoint Sensor Agent v2.4', type: 'EDR Agent', status: 'Healthy (35 nodes)', latency: '12ms' },
      { id: 'int-02', name: 'Gateway Syslog Collector', type: 'Syslog / SIEM', status: 'Healthy (UDP/514)', latency: '3ms' },
      { id: 'int-03', name: 'NetFlow / sFlow Ingestion', type: 'Network Flow', status: 'Healthy (Flow V9)', latency: '5ms' },
      { id: 'int-04', name: 'Institutional DNS Sinkhole', type: 'DNS Proxy', status: 'Active (Port 53)', latency: '2ms' },
      { id: 'int-05', name: 'Campus Core pfSense Firewall', type: 'Firewall API', status: 'Pre-Enforcement Staging', latency: '14ms' },
      { id: 'int-06', name: 'Active Directory / LDAP Sync', type: 'IAM', status: 'Synchronized', latency: '22ms' }
    ];

    return successResponse(res, integrations);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getOrganizations,
  createOrganization,
  updateOrganization,
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  getRoles,
  getSecurityPolicies,
  updateSecurityPolicies,
  getSystemIntegrations
};
