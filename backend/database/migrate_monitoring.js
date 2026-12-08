const { db } = require('../src/config/database');

/**
 * Safely add a missing column to an existing table (SQLite & MySQL compatible).
 */
async function ensureColumn(tableName, columnName, addColumnCallback) {
  const exists = await db.schema.hasColumn(tableName, columnName);
  if (!exists) {
    await db.schema.alterTable(tableName, addColumnCallback);
  }
}

/**
 * Idempotent, non-destructive schema migration for Academic Guardian
 * real workstation monitoring, device enrollment, heartbeats, SSO readiness,
 * and incident investigation workflows.
 */
async function ensureMonitoringSchema() {
  // 1. Create labs table
  const hasLabs = await db.schema.hasTable('labs');
  if (!hasLabs) {
    await db.schema.createTable('labs', (t) => {
      t.string('id', 36).primary();
      t.string('organization_id', 36).notNullable().references('id').inTable('organizations').onDelete('CASCADE');
      t.string('lab_name', 150).notNullable();
      t.string('room_number', 50).nullable();
      t.string('department', 150).nullable();
      t.integer('capacity').defaultTo(30);
      t.string('status', 30).defaultTo('active');
      t.timestamp('created_at').defaultTo(db.fn.now());
    });
  }

  // 2. Extend users for federated university SSO / IdP identity without ever storing external passwords
  if (await db.schema.hasTable('users')) {
    await ensureColumn('users', 'auth_provider', (t) => t.string('auth_provider', 50).defaultTo('local'));
    await ensureColumn('users', 'external_subject_id', (t) => t.string('external_subject_id', 255).nullable());
  }

  // 3. Extend lab_systems (Workstations) with real endpoint management fields
  let addedDataSourceOnSystems = false;
  if (await db.schema.hasTable('lab_systems')) {
    addedDataSourceOnSystems = !(await db.schema.hasColumn('lab_systems', 'data_source'));
    await ensureColumn('lab_systems', 'lab_id', (t) => t.string('lab_id', 36).nullable());
    await ensureColumn('lab_systems', 'room_number', (t) => t.string('room_number', 50).nullable());
    await ensureColumn('lab_systems', 'os_info', (t) => t.string('os_info', 255).nullable());
    await ensureColumn('lab_systems', 'agent_version', (t) => t.string('agent_version', 50).nullable());
    await ensureColumn('lab_systems', 'approval_status', (t) => t.string('approval_status', 30).defaultTo('pending'));
    await ensureColumn('lab_systems', 'connection_status', (t) => t.string('connection_status', 30).defaultTo('offline'));
    await ensureColumn('lab_systems', 'is_active', (t) => t.boolean('is_active').defaultTo(true));
    await ensureColumn('lab_systems', 'device_credential_hash', (t) => t.string('device_credential_hash', 128).nullable());
    await ensureColumn('lab_systems', 'credential_issued_at', (t) => t.timestamp('credential_issued_at').nullable());
    await ensureColumn('lab_systems', 'registered_at', (t) => t.timestamp('registered_at').nullable());
    await ensureColumn('lab_systems', 'data_source', (t) => t.string('data_source', 30).defaultTo('demo_seed'));
    await ensureColumn('lab_systems', 'agent_health', (t) => t.string('agent_health', 30).defaultTo('unknown'));
    await ensureColumn('lab_systems', 'last_ip', (t) => t.string('last_ip', 64).nullable());
  }

  // 4. Create device_enrollments (one-time hashed enrollment tokens)
  const hasEnrollments = await db.schema.hasTable('device_enrollments');
  if (!hasEnrollments) {
    await db.schema.createTable('device_enrollments', (t) => {
      t.string('id', 36).primary();
      t.string('organization_id', 36).notNullable().references('id').inTable('organizations').onDelete('CASCADE');
      t.string('workstation_id', 36).notNullable().references('id').inTable('lab_systems').onDelete('CASCADE');
      t.string('token_hash', 128).unique().notNullable();
      t.string('token_prefix', 16).notNullable();
      t.timestamp('expires_at').notNullable();
      t.timestamp('used_at').nullable();
      t.timestamp('revoked_at').nullable();
      t.string('created_by', 36).nullable();
      t.timestamp('created_at').defaultTo(db.fn.now());
    });
  }

  // 5. Create device_heartbeats (agent health & connection history)
  const hasHeartbeats = await db.schema.hasTable('device_heartbeats');
  if (!hasHeartbeats) {
    await db.schema.createTable('device_heartbeats', (t) => {
      t.string('id', 36).primary();
      t.string('workstation_id', 36).notNullable().references('id').inTable('lab_systems').onDelete('CASCADE');
      t.string('agent_version', 50).nullable();
      t.string('agent_health', 30).defaultTo('healthy');
      t.float('cpu_percent').nullable();
      t.float('memory_percent').nullable();
      t.float('disk_free_gb').nullable();
      t.integer('uptime_seconds').nullable();
      t.string('ip_address', 64).nullable();
      t.string('os_info', 255).nullable();
      t.timestamp('received_at').defaultTo(db.fn.now());
    });
  }

  // 6. Extend security_events with structured endpoint audit metadata
  let addedDataSourceOnEvents = false;
  if (await db.schema.hasTable('security_events')) {
    addedDataSourceOnEvents = !(await db.schema.hasColumn('security_events', 'data_source'));
    await ensureColumn('security_events', 'workstation_id', (t) => t.string('workstation_id', 36).nullable());
    await ensureColumn('security_events', 'event_code', (t) => t.string('event_code', 50).nullable());
    await ensureColumn('security_events', 'process_name', (t) => t.string('process_name', 255).nullable());
    await ensureColumn('security_events', 'username_subject', (t) => t.string('username_subject', 150).nullable());
    await ensureColumn('security_events', 'data_source', (t) => t.string('data_source', 30).defaultTo('demo_seed'));
  }

  // 7. Extend incidents and alerts with full investigation metadata
  let addedDataSourceOnIncidents = false;
  if (await db.schema.hasTable('incidents')) {
    addedDataSourceOnIncidents = !(await db.schema.hasColumn('incidents', 'data_source'));
    await ensureColumn('incidents', 'analyst_notes', (t) => t.text('analyst_notes').nullable());
    await ensureColumn('incidents', 'resolution_history', (t) => t.text('resolution_history').nullable());
    await ensureColumn('incidents', 'acknowledged_by', (t) => t.string('acknowledged_by', 36).nullable());
    await ensureColumn('incidents', 'acknowledged_at', (t) => t.timestamp('acknowledged_at').nullable());
    await ensureColumn('incidents', 'evidence_refs', (t) => t.text('evidence_refs').nullable());
    await ensureColumn('incidents', 'data_source', (t) => t.string('data_source', 30).defaultTo('demo_seed'));
  }

  let addedDataSourceOnAlerts = false;
  if (await db.schema.hasTable('alerts')) {
    addedDataSourceOnAlerts = !(await db.schema.hasColumn('alerts', 'data_source'));
    await ensureColumn('alerts', 'workstation_id', (t) => t.string('workstation_id', 36).nullable());
    await ensureColumn('alerts', 'anomaly_score', (t) => t.float('anomaly_score').nullable());
    await ensureColumn('alerts', 'reason', (t) => t.text('reason').nullable());
    await ensureColumn('alerts', 'investigation_status', (t) => t.string('investigation_status', 50).defaultTo('open'));
    await ensureColumn('alerts', 'data_source', (t) => t.string('data_source', 30).defaultTo('demo_seed'));
  }

  // 8. Seed College IT Administrator role cleanly if missing
  if (await db.schema.hasTable('roles')) {
    const hasCollegeItAdmin = await db('roles').where('name', 'College IT Administrator').first();
    if (!hasCollegeItAdmin) {
      await db('roles').insert({
        id: 'role-college-it-admin',
        name: 'College IT Administrator',
        description: 'Manages authorized university lab workstations, agent enrollments, and endpoint telemetry.'
      });
    }
  }

  // 9. Seed default Computer Lab 304 and tag legacy demo workstations cleanly
  if (await db.schema.hasTable('organizations') && await db.schema.hasTable('labs')) {
    const academicOrg = await db('organizations').where('id', 'org-academic-01').first();
    if (academicOrg) {
      const defaultLab = await db('labs').where('id', 'lab-304').first();
      if (!defaultLab) {
        await db('labs').insert({
          id: 'lab-304',
          organization_id: 'org-academic-01',
          lab_name: 'Computer Lab 304',
          room_number: '304',
          department: 'Master of Computer Applications (MCA)',
          capacity: 30,
          status: 'active'
        });
      }
    }
  }

  if (addedDataSourceOnSystems) {
    // Existing pre-seeded rows represent demo/simulated classroom stations
    await db('lab_systems')
      .whereNull('device_credential_hash')
      .update({
        data_source: 'demo_seed',
        approval_status: 'approved',
        connection_status: 'online',
        is_active: true,
        lab_id: 'lab-304',
        room_number: '304',
        agent_health: 'simulated',
        os_info: 'Windows 11 Education (Demo)',
        agent_version: 'demo-1.0.0'
      });
  }

  if (addedDataSourceOnEvents) {
    await db('security_events').whereNull('workstation_id').update({ data_source: 'demo_seed' });
  }
  if (addedDataSourceOnIncidents) {
    await db('incidents').whereNull('acknowledged_at').update({ data_source: 'demo_seed' });
  }
  if (addedDataSourceOnAlerts) {
    await db('alerts').whereNull('workstation_id').update({ data_source: 'demo_seed' });
  }
}

module.exports = {
  ensureMonitoringSchema
};
