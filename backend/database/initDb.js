const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('../src/models/db');

async function initializeDatabase() {
  console.log(`[CyberMind] Initializing database using engine: ${db.dbType.toUpperCase()}...`);

  // Ensure sqlite directory exists if using sqlite
  if (db.dbType === 'sqlite') {
    const dbDir = path.resolve(__dirname);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }
  }

  // 1. Create Tables using Knex Schema Builder (Engine agnostic)
  // Drop tables in reverse foreign key order
  const tables = [
    'audit_logs',
    'threat_intelligence',
    'response_actions',
    'notifications',
    'alerts',
    'incident_evidence',
    'incidents',
    'risk_assessments',
    'detection_results',
    'network_events',
    'authentication_events',
    'security_events',
    'assets',
    'device_heartbeats',
    'device_enrollments',
    'student_system_assignments',
    'exam_sessions',
    'lab_systems',
    'labs',
    'students',
    'permissions',
    'users',
    'roles',
    'organizations'
  ];

  for (const table of tables) {
    await db.schema.dropTableIfExists(table);
  }
  console.log('[CyberMind] Cleaned previous schema tables.');

  // 1. ORGANIZATIONS
  await db.schema.createTable('organizations', (t) => {
    t.string('id', 36).primary();
    t.string('name', 255).notNullable();
    t.string('type', 50).notNullable().defaultTo('academic'); // academic, business, enterprise
    t.text('restricted_domains').nullable(); // JSON string
    t.string('industry', 100).nullable();
    t.string('contact_email', 255).nullable();
    t.string('admin_email', 255).nullable();
    t.text('onboarding_data').nullable(); // JSON configuration
    t.boolean('onboarding_completed').defaultTo(false);
    t.timestamp('created_at').defaultTo(db.fn.now());
    t.timestamp('updated_at').defaultTo(db.fn.now());
  });

  // 2. ROLES
  await db.schema.createTable('roles', (t) => {
    t.string('id', 36).primary();
    t.string('name', 50).unique().notNullable();
    t.string('description', 255).nullable();
    t.timestamp('created_at').defaultTo(db.fn.now());
  });

  // 3. PERMISSIONS
  await db.schema.createTable('permissions', (t) => {
    t.string('id', 36).primary();
    t.string('role_id', 36).notNullable().references('id').inTable('roles').onDelete('CASCADE');
    t.string('permission_key', 100).notNullable();
    t.string('description', 255).nullable();
  });

  // 4. USERS
  await db.schema.createTable('users', (t) => {
    t.string('id', 36).primary();
    t.string('email', 255).unique().notNullable();
    t.string('password_hash', 255).notNullable();
    t.string('full_name', 255).notNullable();
    t.string('role_id', 36).notNullable().references('id').inTable('roles');
    t.string('organization_id', 36).nullable().references('id').inTable('organizations').onDelete('SET NULL');
    t.string('status', 50).defaultTo('active'); // active, suspended, locked
    t.timestamp('last_login_at').nullable();
    t.timestamp('created_at').defaultTo(db.fn.now());
    t.timestamp('updated_at').defaultTo(db.fn.now());
  });

  // 5. STUDENTS
  await db.schema.createTable('students', (t) => {
    t.string('id', 36).primary();
    t.string('organization_id', 36).notNullable().references('id').inTable('organizations').onDelete('CASCADE');
    t.string('user_id', 36).nullable().references('id').inTable('users').onDelete('SET NULL');
    t.string('full_name', 255).notNullable();
    t.string('university_reg_no', 100).unique().notNullable();
    t.string('roll_number', 100).unique().notNullable();
    t.string('department', 100).notNullable();
    t.string('course', 100).notNullable();
    t.integer('semester').notNullable();
    t.timestamp('created_at').defaultTo(db.fn.now());
  });

  // 6. LAB SYSTEMS
  await db.schema.createTable('lab_systems', (t) => {
    t.string('id', 36).primary();
    t.string('organization_id', 36).notNullable().references('id').inTable('organizations').onDelete('CASCADE');
    t.string('system_id', 100).unique().notNullable(); // e.g. PC-01
    t.string('hostname', 100).nullable(); // e.g. LAB304-PC01.presidency.local
    t.string('lab_name', 100).notNullable();
    t.string('ip_address', 45).notNullable();
    t.string('mac_address', 50).nullable();
    t.string('status', 50).defaultTo('online'); // online, offline, quarantined, in_exam
    t.timestamp('last_heartbeat').defaultTo(db.fn.now());
    t.timestamp('created_at').defaultTo(db.fn.now());
  });

  // 7. EXAM SESSIONS
  await db.schema.createTable('exam_sessions', (t) => {
    t.string('id', 36).primary();
    t.string('organization_id', 36).notNullable().references('id').inTable('organizations').onDelete('CASCADE');
    t.string('title', 255).notNullable();
    t.string('subject_code', 50).notNullable();
    t.string('department', 100).notNullable();
    t.integer('semester').notNullable();
    t.timestamp('start_time').notNullable();
    t.timestamp('end_time').notNullable();
    t.string('status', 50).defaultTo('scheduled'); // scheduled, active, paused, completed
    t.string('created_by', 36).nullable().references('id').inTable('users').onDelete('SET NULL');
    t.timestamp('created_at').defaultTo(db.fn.now());
  });

  // 8. STUDENT SYSTEM ASSIGNMENTS
  await db.schema.createTable('student_system_assignments', (t) => {
    t.string('id', 36).primary();
    t.string('exam_session_id', 36).notNullable().references('id').inTable('exam_sessions').onDelete('CASCADE');
    t.string('student_id', 36).notNullable().references('id').inTable('students').onDelete('CASCADE');
    t.string('lab_system_id', 36).notNullable().references('id').inTable('lab_systems').onDelete('CASCADE');
    t.timestamp('login_time').nullable();
    t.timestamp('logout_time').nullable();
    t.string('assigned_by', 36).nullable().references('id').inTable('users').onDelete('SET NULL');
    t.string('status', 50).defaultTo('assigned'); // assigned, checked_in, completed, disqualified
    t.timestamp('created_at').defaultTo(db.fn.now());
    t.unique(['exam_session_id', 'lab_system_id']);
    t.unique(['exam_session_id', 'student_id']);
  });

  // 9. ASSETS
  await db.schema.createTable('assets', (t) => {
    t.string('id', 36).primary();
    t.string('organization_id', 36).notNullable().references('id').inTable('organizations').onDelete('CASCADE');
    t.string('name', 255).notNullable();
    t.string('asset_type', 50).notNullable(); // server, workstation, gateway, firewall, database
    t.string('ip_address', 45).notNullable();
    t.string('mac_address', 50).nullable();
    t.string('criticality', 50).defaultTo('medium'); // low, medium, high, critical
    t.string('os_info', 100).nullable();
    t.string('status', 50).defaultTo('active');
    t.string('owner_name', 100).nullable();
    t.string('location', 100).nullable();
    t.timestamp('created_at').defaultTo(db.fn.now());
  });

  // 10. SECURITY EVENTS
  await db.schema.createTable('security_events', (t) => {
    t.string('id', 36).primary();
    t.string('organization_id', 36).notNullable().references('id').inTable('organizations').onDelete('CASCADE');
    t.string('source_type', 50).notNullable(); // lab_system, asset, gateway, auth_system
    t.string('source_id', 100).notNullable();
    t.string('event_category', 100).notNullable(); // authentication, network, ai_assistant_access, etc.
    t.string('severity', 50).defaultTo('low'); // info, low, medium, high, critical
    t.text('raw_payload').nullable();
    t.boolean('is_simulated').defaultTo(false);
    t.timestamp('timestamp').defaultTo(db.fn.now());
  });

  // 11. AUTHENTICATION EVENTS
  await db.schema.createTable('authentication_events', (t) => {
    t.string('id', 36).primary();
    t.string('security_event_id', 36).nullable().references('id').inTable('security_events').onDelete('CASCADE');
    t.string('user_identifier', 255).nullable();
    t.string('system_id', 100).nullable();
    t.string('ip_address', 45).nullable();
    t.string('event_type', 50).notNullable(); // login_success, login_failure, logout, privilege_escalation
    t.string('failure_reason', 255).nullable();
    t.integer('consecutive_failures').defaultTo(0);
    t.timestamp('timestamp').defaultTo(db.fn.now());
  });

  // 12. NETWORK EVENTS
  await db.schema.createTable('network_events', (t) => {
    t.string('id', 36).primary();
    t.string('security_event_id', 36).nullable().references('id').inTable('security_events').onDelete('CASCADE');
    t.string('source_ip', 45).notNullable();
    t.integer('source_port').nullable();
    t.string('destination_ip', 45).nullable();
    t.integer('destination_port').nullable();
    t.string('protocol', 20).defaultTo('TCP');
    t.string('domain_name', 255).nullable();
    t.bigInteger('bytes_sent').defaultTo(0);
    t.bigInteger('bytes_received').defaultTo(0);
    t.string('action_taken', 50).defaultTo('observed'); // observed, blocked, dropped
    t.timestamp('timestamp').defaultTo(db.fn.now());
  });

  // 13. DETECTION RESULTS
  await db.schema.createTable('detection_results', (t) => {
    t.string('id', 36).primary();
    t.string('security_event_id', 36).notNullable().references('id').inTable('security_events').onDelete('CASCADE');
    t.string('detection_engine', 50).notNullable(); // rule_engine, isolation_forest_ml, behavioral_engine
    t.boolean('is_anomaly').defaultTo(false);
    t.float('anomaly_score').defaultTo(0.0);
    t.string('rule_name', 255).nullable();
    t.text('feature_contributions').nullable();
    t.text('explanation').nullable();
    t.timestamp('timestamp').defaultTo(db.fn.now());
  });

  // 14. RISK ASSESSMENTS
  await db.schema.createTable('risk_assessments', (t) => {
    t.string('id', 36).primary();
    t.string('detection_result_id', 36).notNullable().references('id').inTable('detection_results').onDelete('CASCADE');
    t.string('severity', 50).notNullable(); // Critical, High, Medium, Low, Informational
    t.integer('risk_score').notNullable(); // 0 to 100
    t.text('factors').nullable();
    t.timestamp('created_at').defaultTo(db.fn.now());
  });

  // 15. INCIDENTS
  await db.schema.createTable('incidents', (t) => {
    t.string('id', 36).primary();
    t.string('organization_id', 36).notNullable().references('id').inTable('organizations').onDelete('CASCADE');
    t.string('environment', 50).notNullable(); // academic, business, it_operations
    t.string('title', 255).notNullable();
    t.text('technical_description').notNullable();
    t.text('plain_english_summary').notNullable();
    t.string('category', 100).notNullable();
    t.string('severity', 50).notNullable(); // Critical, High, Medium, Low, Informational
    t.string('status', 50).defaultTo('New'); // New, Under Review, Confirmed, False Positive, Resolved
    t.string('student_id', 36).nullable().references('id').inTable('students').onDelete('SET NULL');
    t.string('lab_system_id', 36).nullable().references('id').inTable('lab_systems').onDelete('SET NULL');
    t.string('exam_session_id', 36).nullable().references('id').inTable('exam_sessions').onDelete('SET NULL');
    t.string('asset_id', 36).nullable().references('id').inTable('assets').onDelete('SET NULL');
    t.string('assigned_to', 36).nullable().references('id').inTable('users').onDelete('SET NULL');
    t.text('resolution_notes').nullable();
    t.boolean('is_simulated').defaultTo(false);
    t.timestamp('created_at').defaultTo(db.fn.now());
    t.timestamp('updated_at').defaultTo(db.fn.now());
  });

  // 16. INCIDENT EVIDENCE
  await db.schema.createTable('incident_evidence', (t) => {
    t.string('id', 36).primary();
    t.string('incident_id', 36).notNullable().references('id').inTable('incidents').onDelete('CASCADE');
    t.string('evidence_type', 100).notNullable();
    t.text('evidence_data').notNullable();
    t.timestamp('collected_at').defaultTo(db.fn.now());
    t.string('hash_sha256', 64).notNullable();
  });

  // 17. ALERTS
  await db.schema.createTable('alerts', (t) => {
    t.string('id', 36).primary();
    t.string('incident_id', 36).notNullable().references('id').inTable('incidents').onDelete('CASCADE');
    t.string('target_role', 50).notNullable(); // Examiner, Business Owner, IT Administrator
    t.string('alert_title', 255).notNullable();
    t.text('alert_message').notNullable();
    t.text('recommended_action').nullable();
    t.string('risk_level', 50).notNullable();
    t.boolean('is_acknowledged').defaultTo(false);
    t.string('acknowledged_by', 36).nullable().references('id').inTable('users').onDelete('SET NULL');
    t.timestamp('acknowledged_at').nullable();
    t.timestamp('created_at').defaultTo(db.fn.now());
  });

  // 18. NOTIFICATIONS
  await db.schema.createTable('notifications', (t) => {
    t.string('id', 36).primary();
    t.string('alert_id', 36).notNullable().references('id').inTable('alerts').onDelete('CASCADE');
    t.string('user_id', 36).notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('channel', 50).defaultTo('in_app'); // in_app, email_simulated, email_smtp
    t.string('delivery_status', 50).defaultTo('delivered');
    t.timestamp('read_at').nullable();
    t.timestamp('created_at').defaultTo(db.fn.now());
  });

  // 19. RESPONSE ACTIONS
  await db.schema.createTable('response_actions', (t) => {
    t.string('id', 36).primary();
    t.string('incident_id', 36).nullable().references('id').inTable('incidents').onDelete('SET NULL');
    t.string('action_type', 100).notNullable(); // block_ip, isolate_endpoint, lock_account, block_domain
    t.string('target_identifier', 255).notNullable();
    t.string('target_name', 255).nullable();
    t.text('reason').notNullable();
    t.string('authorized_by', 36).notNullable().references('id').inTable('users');
    t.string('status', 50).defaultTo('pending'); // pending, executed, failed, simulated_success, reverted
    t.text('execution_details').nullable();
    t.timestamp('executed_at').defaultTo(db.fn.now());
  });

  // 20. THREAT INTELLIGENCE
  await db.schema.createTable('threat_intelligence', (t) => {
    t.string('id', 36).primary();
    t.string('indicator', 255).notNullable();
    t.string('type', 50).notNullable(); // ip, domain, file_hash
    t.string('category', 100).notNullable(); // restricted_ai, c2_server, brute_force_source, etc.
    t.string('threat_level', 50).defaultTo('High');
    t.text('description').nullable();
    t.timestamp('created_at').defaultTo(db.fn.now());
  });

  // 21. AUDIT LOGS
  await db.schema.createTable('audit_logs', (t) => {
    t.string('id', 36).primary();
    t.string('user_id', 36).nullable().references('id').inTable('users').onDelete('SET NULL');
    t.string('action', 100).notNullable();
    t.string('resource_type', 100).notNullable();
    t.string('resource_id', 100).nullable();
    t.string('ip_address', 45).nullable();
    t.text('details').nullable();
    t.timestamp('timestamp').defaultTo(db.fn.now());
  });

  console.log('[CyberMind] Successfully created all 21 relational database tables!');

  // =========================================================================
  // SEED INITIAL PRODUCTION & DEMONSTRATION DATA
  // =========================================================================
  console.log('[CyberMind] Seeding default organizations, roles, and accounts...');

  // Organizations
  const orgAcademic = {
    id: 'org-academic-01',
    name: 'Apex Institute of Engineering & Technology',
    name: 'Presidency University - School of Computer Science & Information Science',
    type: 'academic',
    restricted_domains: JSON.stringify([
      'chatgpt.com',
      'chat.openai.com',
      'api.openai.com',
      'gemini.google.com',
      'claude.ai',
      'anthropic.com',
      'deepseek.com',
      'perplexity.ai',
      'copilot.microsoft.com',
      'quillbot.com'
    ])
  };

  const orgBusiness = {
    id: 'org-business-01',
    name: 'Apex Horizon Logistics & Retail Pvt Ltd',
    type: 'business',
    restricted_domains: JSON.stringify([])
  };

  const orgEnterprise = {
    id: 'org-enterprise-01',
    name: 'CyberMind Security Operations Center (HQ)',
    type: 'enterprise',
    restricted_domains: JSON.stringify([])
  };

  await db('organizations').insert([orgAcademic, orgBusiness, orgEnterprise]);

  // Roles
  const rolesList = [
    { id: 'role-superadmin', name: 'Super Administrator', description: 'Full platform administrative access' },
    { id: 'role-college-admin', name: 'College Administrator', description: 'Manages labs, exams, and institutional settings' },
    { id: 'role-examiner', name: 'Examiner', description: 'Monitors student exams and reviews academic misconduct alerts' },
    { id: 'role-student', name: 'Student', description: 'Restricted student view for assigned examination terminals' },
    { id: 'role-business-owner', name: 'Business Owner', description: 'Plain-English business threat insights and executive reports' },
    { id: 'role-it-admin', name: 'IT Administrator', description: 'Deep technical monitoring, logs, and prevention execution' },
    { id: 'role-security-analyst', name: 'Security Analyst', description: 'SOC incident investigation and anomaly analysis' }
  ];

  await db('roles').insert(rolesList);

  // Users with hashed password "Password@123"
  const defaultPasswordHash = bcrypt.hashSync('Password@123', 10);

  const usersList = [
    {
      id: 'usr-superadmin',
      email: 'admin@cybermind.local',
      password_hash: defaultPasswordHash,
      full_name: 'Dr. Evelyn Reed (Super Admin)',
      role_id: 'role-superadmin',
      organization_id: 'org-enterprise-01',
      status: 'active'
    },
    {
      id: 'usr-college-admin',
      email: 'college.admin@cybermind.local',
      password_hash: defaultPasswordHash,
      full_name: 'Prof. K. R. Nambiar (Dean Academics)',
      role_id: 'role-college-admin',
      organization_id: 'org-academic-01',
      status: 'active'
    },
    {
      id: 'usr-examiner',
      email: 'examiner@cybermind.local',
      password_hash: defaultPasswordHash,
      full_name: 'Dr. Aris Thorne (Chief Invigilator)',
      role_id: 'role-examiner',
      organization_id: 'org-academic-01',
      status: 'active'
    },
    {
      id: 'usr-business-owner',
      email: 'business.owner@cybermind.local',
      password_hash: defaultPasswordHash,
      full_name: 'Rajesh Singhania (Managing Director)',
      role_id: 'role-business-owner',
      organization_id: 'org-business-01',
      status: 'active'
    },
    {
      id: 'usr-business-direct',
      email: 'business@cybermind.com',
      password_hash: defaultPasswordHash,
      full_name: 'Rajesh Singhania (Business Owner)',
      role_id: 'role-business-owner',
      organization_id: 'org-business-01',
      status: 'active'
    },
    {
      id: 'usr-examiner-direct',
      email: 'examiner@cybermind.com',
      password_hash: defaultPasswordHash,
      full_name: 'Dr. Aris Thorne (Chief Invigilator)',
      role_id: 'role-examiner',
      organization_id: 'org-academic-01',
      status: 'active'
    },
    {
      id: 'usr-admin-direct',
      email: 'admin@cybermind.com',
      password_hash: defaultPasswordHash,
      full_name: 'Vikramaditya Rao (Lead IT Systems Engineer)',
      role_id: 'role-it-admin',
      organization_id: 'org-enterprise-01',
      status: 'active'
    },
    {
      id: 'usr-it-admin',
      email: 'it.admin@cybermind.local',
      password_hash: defaultPasswordHash,
      full_name: 'Vikramaditya Rao (Lead IT Systems Engineer)',
      role_id: 'role-it-admin',
      organization_id: 'org-enterprise-01',
      status: 'active'
    },
    {
      id: 'usr-security-analyst',
      email: 'security.analyst@cybermind.local',
      password_hash: defaultPasswordHash,
      full_name: 'Elena Rostova (SOC Security Analyst)',
      role_id: 'role-security-analyst',
      organization_id: 'org-enterprise-01',
      status: 'active'
    },
    {
      id: 'usr-student-rahul',
      email: 'rahul.sharma@student.apex.edu',
      password_hash: defaultPasswordHash,
      full_name: 'Rahul Sharma',
      role_id: 'role-student',
      organization_id: 'org-academic-01',
      status: 'active'
    }
  ];

  await db('users').insert(usersList);

  // Students (Academic Guardian - 30 Monitored Students for Lab 304)
  const studentRoster = [
    { name: 'Aarav Sharma', reg: 'REG2024MCA001', roll: 'MCA-2024-001' },
    { name: 'Diya Patel', reg: 'REG2024MCA002', roll: 'MCA-2024-002' },
    { name: 'Rohan Verma', reg: 'REG2024MCA003', roll: 'MCA-2024-003' },
    { name: 'Ananya Iyer', reg: 'REG2024MCA004', roll: 'MCA-2024-004' },
    { name: 'Ishaan Reddy', reg: 'REG2024MCA005', roll: 'MCA-2024-005' },
    { name: 'Pooja Nair', reg: 'REG2024MCA006', roll: 'MCA-2024-006' },
    { name: 'Vikram Singhania', reg: 'REG2024MCA007', roll: 'MCA-2024-007' },
    { name: 'Sneha Kulkarni', reg: 'REG2024MCA008', roll: 'MCA-2024-008' },
    { name: 'Aditya Joshi', reg: 'REG2024MCA009', roll: 'MCA-2024-009' },
    { name: 'Riya Sen', reg: 'REG2024MCA010', roll: 'MCA-2024-010' },
    { name: 'Siddharth Rao', reg: 'REG2024MCA011', roll: 'MCA-2024-011' },
    { name: 'Meera Kapoor', reg: 'REG2024MCA012', roll: 'MCA-2024-012' },
    { name: 'Tanvi Bhatt', reg: 'REG2024MCA013', roll: 'MCA-2024-013' },
    { name: 'Rahul Mehra', reg: 'REG2024MCA014', roll: 'MCA-2024-014' },
    { name: 'Nishant Gupta', reg: 'REG2024MCA015', roll: 'MCA-2024-015' },
    { name: 'Karthik Hegde', reg: 'REG2024MCA016', roll: 'MCA-2024-016' },
    { name: 'Priya Menon', reg: 'REG2024MCA017', roll: 'MCA-2024-017' },
    { name: 'Siddhant Dubey', reg: 'REG2024MCA018', roll: 'MCA-2024-018' },
    { name: 'Rhea Sengupta', reg: 'REG2024MCA019', roll: 'MCA-2024-019' },
    { name: 'Harsh Vardhan', reg: 'REG2024MCA020', roll: 'MCA-2024-020' },
    { name: 'Anushka Das', reg: 'REG2024MCA021', roll: 'MCA-2024-021' },
    { name: 'Devansh Saxena', reg: 'REG2024MCA022', roll: 'MCA-2024-022' },
    { name: 'Nandini Dixit', reg: 'REG2024MCA023', roll: 'MCA-2024-023' },
    { name: 'Gaurav Tiwari', reg: 'REG2024MCA024', roll: 'MCA-2024-024' },
    { name: 'Shreya Malviya', reg: 'REG2024MCA025', roll: 'MCA-2024-025' },
    { name: 'Varun Nambiar', reg: 'REG2024MCA026', roll: 'MCA-2024-026' },
    { name: 'Simran Gill', reg: 'REG2024MCA027', roll: 'MCA-2024-027' },
    { name: 'Karan Chawla', reg: 'REG2024MCA028', roll: 'MCA-2024-028' },
    { name: 'Alok Pandey', reg: 'REG2024MCA029', roll: 'MCA-2024-029' },
    { name: 'Bhavya Shah', reg: 'REG2024MCA030', roll: 'MCA-2024-030' }
  ];

  const studentsList = studentRoster.map((s, idx) => {
    const pad = String(idx + 1).padStart(2, '0');
    return {
      id: `stu-${pad}`,
      organization_id: 'org-academic-01',
      user_id: idx === 0 ? 'usr-student-rahul' : null,
      full_name: s.name,
      university_reg_no: s.reg,
      roll_number: s.roll,
      department: 'School of Computer Science & Information Science',
      course: 'Master of Computer Applications (MCA)',
      semester: 4
    };
  });

  await db('students').insert(studentsList);

  // Lab Systems (30 Monitored Workstations for Computer Lab 304)
  const labSystemsList = [];
  for (let i = 1; i <= 30; i++) {
    const pad = String(i).padStart(2, '0');
    labSystemsList.push({
      id: `sys-pc-${pad}`,
      organization_id: 'org-academic-01',
      system_id: `PC-${pad}`,
      hostname: `LAB304-PC${pad}.presidency.local`,
      lab_name: 'Computer Lab 304 (MCA Wing)',
      ip_address: `192.168.10.${100 + i}`,
      mac_address: `00:1A:2B:3C:4D:${pad}`,
      status: 'in_exam',
      last_heartbeat: new Date()
    });
  }

  await db('lab_systems').insert(labSystemsList);

  // Exam Sessions
  const now = new Date();
  const examStart = new Date(now.getTime() - 45 * 60 * 1000); // 45 mins ago
  const examEnd = new Date(now.getTime() + 75 * 60 * 1000); // 75 mins from now

  const examSessionsList = [
    {
      id: 'exam-session-01',
      organization_id: 'org-academic-01',
      title: 'MCA-402: Cloud Security & Distributed Systems Examination (Lab 304)',
      subject_code: 'MCA-402',
      department: 'School of Computer Science & Information Science',
      semester: 4,
      start_time: examStart,
      end_time: examEnd,
      status: 'active',
      created_by: 'usr-examiner'
    },
    {
      id: 'exam-session-02',
      organization_id: 'org-academic-01',
      title: 'MCA-401: Enterprise Operating Systems Lab Practical',
      subject_code: 'MCA-401',
      department: 'Computer Applications',
      department: 'School of Computer Science & Information Science',
      semester: 4,
      start_time: new Date(now.getTime() - 24 * 3600 * 1000),
      end_time: new Date(now.getTime() - 21 * 3600 * 1000),
      status: 'completed',
      created_by: 'usr-examiner'
    }
  ];

  await db('exam_sessions').insert(examSessionsList);

  // Student System Assignments (All 30 Desks Assigned and Active)
  const assignmentsList = studentRoster.map((_, idx) => {
    const pad = String(idx + 1).padStart(2, '0');
    return {
      id: `assign-${pad}`,
      exam_session_id: 'exam-session-01',
      student_id: `stu-${pad}`,
      lab_system_id: `sys-pc-${pad}`,
      login_time: new Date(now.getTime() - (45 - (idx % 10)) * 60 * 1000),
      logout_time: null,
      assigned_by: 'usr-examiner',
      status: 'checked_in'
    };
  });

  await db('student_system_assignments').insert(assignmentsList);

  // IT Infrastructure Assets (Business & IT Ops)
  const assetsList = [
    {
      id: 'ast-01',
      organization_id: 'org-enterprise-01',
      name: 'SRV-DC-01 (Primary Domain Controller)',
      asset_type: 'server',
      ip_address: '192.168.10.5',
      mac_address: '52:54:00:12:34:56',
      criticality: 'critical',
      os_info: 'Windows Server 2022 Datacenter',
      status: 'active'
    },
    {
      id: 'ast-02',
      organization_id: 'org-enterprise-01',
      name: 'SRV-DB-PROD (Enterprise SQL Database)',
      asset_type: 'database',
      ip_address: '192.168.10.12',
      mac_address: '52:54:00:23:45:67',
      criticality: 'critical',
      os_info: 'Ubuntu Linux 24.04 LTS (MySQL 8.0 Cluster)',
      status: 'active'
    },
    {
      id: 'ast-03',
      organization_id: 'org-enterprise-01',
      name: 'GW-EDGE-01 (Main Perimeter Gateway)',
      asset_type: 'gateway',
      ip_address: '192.168.10.1',
      mac_address: '00:0C:29:4F:8E:10',
      criticality: 'high',
      os_info: 'PFSense Hardened Firewall OS',
      status: 'active'
    },
    {
      id: 'ast-04',
      organization_id: 'org-business-01',
      name: 'WS-FINANCE-04 (Payroll & Accounts PC)',
      asset_type: 'workstation',
      ip_address: '192.168.10.45',
      mac_address: '00:25:96:FF:FE:12',
      criticality: 'high',
      os_info: 'Windows 11 Pro',
      status: 'active'
    },
    {
      id: 'ast-05',
      organization_id: 'org-business-01',
      name: 'POS-COUNTER-01 (Retail Billing Terminal)',
      asset_type: 'workstation',
      ip_address: '192.168.20.14',
      mac_address: 'B8:27:EB:1A:3B:5C',
      criticality: 'medium',
      os_info: 'Debian Embedded POS Linux',
      status: 'active'
    }
  ];

  await db('assets').insert(assetsList);

  // Threat Intelligence
  const threatIntelList = [
    {
      id: 'ti-01',
      indicator: 'chatgpt.com',
      type: 'domain',
      category: 'restricted_ai',
      threat_level: 'High',
      description: 'OpenAI ChatGPT conversational web interface'
    },
    {
      id: 'ti-02',
      indicator: 'claude.ai',
      type: 'domain',
      category: 'restricted_ai',
      threat_level: 'High',
      description: 'Anthropic Claude AI assistance platform'
    },
    {
      id: 'ti-03',
      indicator: 'gemini.google.com',
      type: 'domain',
      category: 'restricted_ai',
      threat_level: 'High',
      description: 'Google Gemini AI assistant interface'
    },
    {
      id: 'ti-04',
      indicator: '198.51.100.42',
      type: 'ip',
      category: 'brute_force_source',
      threat_level: 'Critical',
      description: 'External host flagged in global threat feed for high-volume SSH dictionary attacks'
    },
    {
      id: 'ti-05',
      indicator: '203.0.113.88',
      type: 'ip',
      category: 'c2_server',
      threat_level: 'Critical',
      description: 'Known botnet Command & Control rendezvous point'
    }
  ];

  await db('threat_intelligence').insert(threatIntelList);

  // Initial Security Telemetry Events
  await db('security_events').insert([
    {
      id: 'sec-evt-ai-01',
      organization_id: 'org-academic-01',
      source_type: 'lab_system',
      source_id: 'PC-12',
      event_category: 'ai_assistant_access',
      severity: 'High',
      raw_payload: JSON.stringify({
        domain: 'chatgpt.com',
        destination_ip: '104.18.2.161',
        protocol: 'UDP/DNS',
        process_context: 'managed-browser-tab-spawn',
        window_title: 'ChatGPT - Active Window',
        outcome: 'Access Blocked',
        evidence_source: 'Institutional DNS Gateway Filter'
      })
    }
  ]);

  // Demonstration Incidents & Alerts (Clearly tagged as is_simulated: true)
  // Incident 1: Academic Guardian (Restricted AI Assistant Access)
  const incAcademicId = 'inc-academic-demo-01';
  await db('incidents').insert({
    id: incAcademicId,
    organization_id: 'org-academic-01',
    environment: 'academic',
    title: 'Restricted AI Tool Access Attempt During Exam',
    technical_description: 'Gateway DNS and managed browser monitor intercepted outbound DNS queries to restricted host "chatgpt.com" during active examination session MCA-402.',
    plain_english_summary: 'Computer PC-12 assigned to student Meera Kapoor attempted to connect to ChatGPT during an active examination. The connection was blocked by the gateway.',
    category: 'ai_assistant_access',
    severity: 'High',
    status: 'New',
    student_id: 'stu-12',
    lab_system_id: 'sys-pc-12',
    exam_session_id: 'exam-session-01',
    is_simulated: true
  });

  await db('incident_evidence').insert({
    id: 'evid-01',
    incident_id: incAcademicId,
    evidence_type: 'dns_query',
    evidence_data: JSON.stringify({
      domain: 'chatgpt.com',
      destination_ip: '104.18.2.161',
      protocol: 'DNS/UDP',
      port: 53,
      system_id: 'PC-12',
      student_roll: 'MCA-2024-012',
      student_name: 'Meera Kapoor',
      exam_title: 'MCA-402: Cloud Security & Distributed Systems Examination (Lab 304)',
      gateway_action: 'Access Blocked'
    }),
    hash_sha256: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08'
  });

  const alertAcademicId = 'alt-academic-01';
  await db('alerts').insert({
    id: alertAcademicId,
    incident_id: incAcademicId,
    target_role: 'Examiner',
    alert_title: 'CYBERMIND – EXAMINATION SECURITY ALERT',
    alert_message: 'Student: Meera Kapoor | Roll: MCA-2024-012 | System: PC-12 | Lab: Computer Lab 304 (MCA Wing) | Activity: Attempted access to restricted AI website (chatgpt.com) | Status: Access Blocked',
    recommended_action: 'Review the event evidence and verify the incident before taking disciplinary action. Check whether the student opened an unauthorized tab.',
    risk_level: 'High',
    is_acknowledged: false
  });

  await db('notifications').insert({
    id: 'notif-01',
    alert_id: alertAcademicId,
    user_id: 'usr-examiner',
    channel: 'in_app',
    delivery_status: 'delivered'
  });

  // Incident 2: Business Guardian (Brute-Force / Unauthorized Login)
  const incBusinessId = 'inc-business-demo-01';
  await db('incidents').insert({
    id: incBusinessId,
    organization_id: 'org-business-01',
    environment: 'business',
    title: 'Repeated Failed Logins from Unrecognized Source',
    technical_description: 'Authentication subsystem registered 14 sequential SSH credential failures within 60 seconds against server asset SRV-DC-01 from IP 198.51.100.42.',
    plain_english_summary: 'Someone is repeatedly trying to guess the password to enter your company computer system without permission. The activity looks suspicious and needs attention.',
    category: 'authentication',
    severity: 'High',
    status: 'New',
    asset_id: 'ast-01',
    is_simulated: true
  });

  await db('alerts').insert({
    id: 'alt-business-01',
    incident_id: incBusinessId,
    target_role: 'Business Owner',
    alert_title: 'Alert: Multiple Unauthorized Login Attempts',
    alert_message: 'Someone repeatedly entered an incorrect password while trying to access your company computer accounts. The attempts were stopped, but your IT support should verify and block the source.',
    recommended_action: '1. What happened? Repeated failed login attempts. 2. Why care? Someone may be attempting to guess employee passwords. 3. How serious? High. 4. What to do? Contact your IT specialist to block the offending IP address. 5. Immediate action required? Yes. 6. IT team notified? Automatically notified.',
    risk_level: 'High',
    is_acknowledged: false
  });

  // Incident 3: IT Security Operations Console (Isolation Forest Anomaly / Egress Spike)
  const incITId = 'inc-it-demo-01';
  await db('incidents').insert({
    id: incITId,
    organization_id: 'org-enterprise-01',
    environment: 'it_operations',
    title: 'Abnormal High-Volume Data Egress Detected',
    technical_description: 'Unsupervised ML (Isolation Forest) identified significant deviation in outbound telemetry from workstation WS-FINANCE-04. Egress volume reached 3.84 GB during non-business hours (02:14 AM), exceeding the 7-day baseline mean by 11.8x.',
    plain_english_summary: 'An office workstation uploaded an extraordinarily large volume of files during midnight hours.',
    category: 'data_transfer',
    severity: 'Critical',
    status: 'New',
    asset_id: 'ast-04',
    is_simulated: true
  });

  await db('alerts').insert({
    id: 'alt-it-01',
    incident_id: incITId,
    target_role: 'IT Administrator',
    alert_title: 'CRITICAL: Off-Hours Outbound Exfiltration Anomaly Detected',
    alert_message: 'Anomaly Score: -0.68 | Asset: WS-FINANCE-04 (192.168.10.45) | Destination: 203.0.113.88:443 | Egress: 3.84 GB | Isolation Forest Top Contributor: byte_egress_ratio (0.88), off_hours_weight (0.74)',
    recommended_action: 'Quarantine endpoint WS-FINANCE-04, review active process sockets, and inspect egress firewall logs for payload destination.',
    risk_level: 'Critical',
    is_acknowledged: false
  });

  // Seed Initial Audit Logs
  await db('audit_logs').insert([
    {
      id: 'audit-01',
      user_id: 'usr-superadmin',
      action: 'PLATFORM_INITIALIZED',
      resource_type: 'SYSTEM',
      resource_id: 'GLOBAL',
      ip_address: '127.0.0.1',
      details: JSON.stringify({ message: 'CyberMind platform database initialized with dual relational engine.' })
    },
    {
      id: 'audit-02',
      user_id: 'usr-examiner',
      action: 'EXAM_SESSION_ACTIVATED',
      resource_type: 'EXAM_SESSION',
      resource_id: 'exam-session-01',
      ip_address: '10.100.1.5',
      details: JSON.stringify({ title: 'MCA-402 Exam Session activated with 4 registered student seats.' })
    }
  ]);

  const { ensureMonitoringSchema } = require('./migrate_monitoring');
  await ensureMonitoringSchema();

  console.log('[CyberMind] Database initialization & seeding completed successfully!');
}

// Allow direct CLI execution
if (require.main === module) {
  initializeDatabase()
    .then(() => {
      console.log('[CyberMind] Done.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[CyberMind] Database initialization failed:', err);
      process.exit(1);
    });
}

module.exports = initializeDatabase;

