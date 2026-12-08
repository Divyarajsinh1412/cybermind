-- =============================================================================
-- CYBERMIND SECURITY PLATFORM - PRODUCTION MYSQL 8.0 RELATIONAL SCHEMA
-- =============================================================================

CREATE DATABASE IF NOT EXISTS cybermind CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE cybermind;

SET FOREIGN_KEY_CHECKS = 0;

-- Drop existing tables if re-initializing
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS threat_intelligence;
DROP TABLE IF EXISTS response_actions;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS alerts;
DROP TABLE IF EXISTS incident_evidence;
DROP TABLE IF EXISTS incidents;
DROP TABLE IF EXISTS risk_assessments;
DROP TABLE IF EXISTS detection_results;
DROP TABLE IF EXISTS network_events;
DROP TABLE IF EXISTS authentication_events;
DROP TABLE IF EXISTS security_events;
DROP TABLE IF EXISTS assets;
DROP TABLE IF EXISTS student_system_assignments;
DROP TABLE IF EXISTS exam_sessions;
DROP TABLE IF EXISTS lab_systems;
DROP TABLE IF EXISTS students;
DROP TABLE IF EXISTS permissions;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS roles;
DROP TABLE IF EXISTS organizations;

SET FOREIGN_KEY_CHECKS = 1;

-- 1. ORGANIZATIONS (Multi-Tenant Scope)
CREATE TABLE organizations (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type ENUM('academic', 'business', 'enterprise') NOT NULL DEFAULT 'academic',
    industry VARCHAR(100) NULL,
    contact_email VARCHAR(255) NULL,
    admin_email VARCHAR(255) NULL,
    onboarding_data JSON NULL,
    onboarding_completed BOOLEAN DEFAULT FALSE,
    restricted_domains JSON NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_org_type (type)
) ENGINE=InnoDB;

-- 2. ROLES
CREATE TABLE roles (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    description VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. PERMISSIONS
CREATE TABLE permissions (
    id VARCHAR(36) PRIMARY KEY,
    role_id VARCHAR(36) NOT NULL,
    permission_key VARCHAR(100) NOT NULL,
    description VARCHAR(255),
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
    INDEX idx_perm_role (role_id),
    UNIQUE KEY uq_role_perm (role_id, permission_key)
) ENGINE=InnoDB;

-- 4. USERS
CREATE TABLE users (
    id VARCHAR(36) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role_id VARCHAR(36) NOT NULL,
    organization_id VARCHAR(36) NULL,
    status ENUM('active', 'suspended', 'locked') DEFAULT 'active',
    last_login_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (role_id) REFERENCES roles(id),
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE SET NULL,
    INDEX idx_user_email (email),
    INDEX idx_user_role (role_id)
) ENGINE=InnoDB;

-- 5. STUDENTS (Academic Guardian)
CREATE TABLE students (
    id VARCHAR(36) PRIMARY KEY,
    organization_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NULL,
    full_name VARCHAR(255) NOT NULL,
    university_reg_no VARCHAR(100) UNIQUE NOT NULL,
    roll_number VARCHAR(100) UNIQUE NOT NULL,
    department VARCHAR(100) NOT NULL,
    course VARCHAR(100) NOT NULL,
    semester INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_student_roll (roll_number),
    INDEX idx_student_reg (university_reg_no)
) ENGINE=InnoDB;

-- 6. LAB SYSTEMS (College Terminals)
CREATE TABLE lab_systems (
    id VARCHAR(36) PRIMARY KEY,
    organization_id VARCHAR(36) NOT NULL,
    system_id VARCHAR(100) UNIQUE NOT NULL,
    hostname VARCHAR(100) NULL,
    lab_name VARCHAR(100) NOT NULL,
    ip_address VARCHAR(45) NOT NULL,
    mac_address VARCHAR(50),
    status ENUM('online', 'offline', 'quarantined', 'in_exam') DEFAULT 'online',
    last_heartbeat TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    INDEX idx_lab_sys_id (system_id),
    INDEX idx_lab_status (status)
) ENGINE=InnoDB;

-- 7. EXAM SESSIONS
CREATE TABLE exam_sessions (
    id VARCHAR(36) PRIMARY KEY,
    organization_id VARCHAR(36) NOT NULL,
    title VARCHAR(255) NOT NULL,
    subject_code VARCHAR(50) NOT NULL,
    department VARCHAR(100) NOT NULL,
    semester INT NOT NULL,
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP NOT NULL,
    status ENUM('scheduled', 'active', 'paused', 'completed') DEFAULT 'scheduled',
    created_by VARCHAR(36) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_exam_status (status)
) ENGINE=InnoDB;

-- 8. STUDENT SYSTEM ASSIGNMENTS
CREATE TABLE student_system_assignments (
    id VARCHAR(36) PRIMARY KEY,
    exam_session_id VARCHAR(36) NOT NULL,
    student_id VARCHAR(36) NOT NULL,
    lab_system_id VARCHAR(36) NOT NULL,
    login_time TIMESTAMP NULL,
    logout_time TIMESTAMP NULL,
    assigned_by VARCHAR(36) NULL,
    status ENUM('assigned', 'checked_in', 'completed', 'disqualified') DEFAULT 'assigned',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (exam_session_id) REFERENCES exam_sessions(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    FOREIGN KEY (lab_system_id) REFERENCES lab_systems(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE KEY uq_exam_seat (exam_session_id, lab_system_id),
    UNIQUE KEY uq_exam_student (exam_session_id, student_id),
    INDEX idx_assign_student (student_id),
    INDEX idx_assign_sys (lab_system_id)
) ENGINE=InnoDB;

-- 9. ASSETS (IT Operations / Enterprise Inventory)
CREATE TABLE assets (
    id VARCHAR(36) PRIMARY KEY,
    organization_id VARCHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    asset_type VARCHAR(50) NOT NULL, -- server, workstation, laptop, gateway, firewall, database, cloud_app
    ip_address VARCHAR(45) NOT NULL,
    mac_address VARCHAR(50),
    criticality ENUM('low', 'medium', 'high', 'critical') DEFAULT 'medium',
    os_info VARCHAR(100),
    status ENUM('active', 'maintenance', 'quarantined') DEFAULT 'active',
    owner_name VARCHAR(100) NULL,
    location VARCHAR(100) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    INDEX idx_asset_ip (ip_address)
) ENGINE=InnoDB;

-- 10. SECURITY EVENTS (Normalized Ingest Stream)
CREATE TABLE security_events (
    id VARCHAR(36) PRIMARY KEY,
    organization_id VARCHAR(36) NOT NULL,
    source_type ENUM('lab_system', 'asset', 'gateway', 'auth_system') NOT NULL,
    source_id VARCHAR(100) NOT NULL,
    event_category VARCHAR(100) NOT NULL,
    severity ENUM('info', 'low', 'medium', 'high', 'critical') DEFAULT 'low',
    raw_payload JSON NULL,
    is_simulated BOOLEAN DEFAULT FALSE,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    INDEX idx_evt_time (timestamp),
    INDEX idx_evt_cat (event_category),
    INDEX idx_evt_source (source_id)
) ENGINE=InnoDB;

-- 11. AUTHENTICATION EVENTS
CREATE TABLE authentication_events (
    id VARCHAR(36) PRIMARY KEY,
    security_event_id VARCHAR(36) NULL,
    user_identifier VARCHAR(255),
    system_id VARCHAR(100),
    ip_address VARCHAR(45),
    event_type ENUM('login_success', 'login_failure', 'logout', 'privilege_escalation') NOT NULL,
    failure_reason VARCHAR(255),
    consecutive_failures INT DEFAULT 0,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (security_event_id) REFERENCES security_events(id) ON DELETE CASCADE,
    INDEX idx_auth_user (user_identifier),
    INDEX idx_auth_time (timestamp)
) ENGINE=InnoDB;

-- 12. NETWORK EVENTS
CREATE TABLE network_events (
    id VARCHAR(36) PRIMARY KEY,
    security_event_id VARCHAR(36) NULL,
    source_ip VARCHAR(45) NOT NULL,
    source_port INT,
    destination_ip VARCHAR(45),
    destination_port INT,
    protocol VARCHAR(20) DEFAULT 'TCP',
    domain_name VARCHAR(255),
    bytes_sent BIGINT DEFAULT 0,
    bytes_received BIGINT DEFAULT 0,
    action_taken ENUM('observed', 'blocked', 'dropped') DEFAULT 'observed',
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (security_event_id) REFERENCES security_events(id) ON DELETE CASCADE,
    INDEX idx_net_domain (domain_name),
    INDEX idx_net_src_ip (source_ip)
) ENGINE=InnoDB;

-- 13. DETECTION RESULTS
CREATE TABLE detection_results (
    id VARCHAR(36) PRIMARY KEY,
    security_event_id VARCHAR(36) NOT NULL,
    detection_engine ENUM('rule_engine', 'isolation_forest_ml', 'behavioral_engine') NOT NULL,
    is_anomaly BOOLEAN NOT NULL DEFAULT FALSE,
    anomaly_score FLOAT DEFAULT 0.0,
    rule_name VARCHAR(255),
    feature_contributions JSON NULL,
    explanation TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (security_event_id) REFERENCES security_events(id) ON DELETE CASCADE,
    INDEX idx_detect_anom (is_anomaly)
) ENGINE=InnoDB;

-- 14. RISK ASSESSMENTS
CREATE TABLE risk_assessments (
    id VARCHAR(36) PRIMARY KEY,
    detection_result_id VARCHAR(36) NOT NULL,
    severity ENUM('Critical', 'High', 'Medium', 'Low', 'Informational') NOT NULL,
    risk_score INT NOT NULL,
    factors JSON NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (detection_result_id) REFERENCES detection_results(id) ON DELETE CASCADE,
    INDEX idx_risk_score (risk_score)
) ENGINE=InnoDB;

-- 15. INCIDENTS (Unified Incident Vault)
CREATE TABLE incidents (
    id VARCHAR(36) PRIMARY KEY,
    organization_id VARCHAR(36) NOT NULL,
    environment ENUM('academic', 'business', 'it_operations') NOT NULL,
    title VARCHAR(255) NOT NULL,
    technical_description TEXT NOT NULL,
    plain_english_summary TEXT NOT NULL,
    category VARCHAR(100) NOT NULL,
    severity ENUM('Critical', 'High', 'Medium', 'Low', 'Informational') NOT NULL,
    status ENUM('New', 'Under Review', 'Confirmed', 'False Positive', 'Resolved') DEFAULT 'New',
    student_id VARCHAR(36) NULL,
    lab_system_id VARCHAR(36) NULL,
    exam_session_id VARCHAR(36) NULL,
    asset_id VARCHAR(36) NULL,
    assigned_to VARCHAR(36) NULL,
    resolution_notes TEXT,
    is_simulated BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE SET NULL,
    FOREIGN KEY (lab_system_id) REFERENCES lab_systems(id) ON DELETE SET NULL,
    FOREIGN KEY (exam_session_id) REFERENCES exam_sessions(id) ON DELETE SET NULL,
    FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE SET NULL,
    FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_inc_env (environment),
    INDEX idx_inc_sev (severity),
    INDEX idx_inc_status (status)
) ENGINE=InnoDB;

-- 16. INCIDENT EVIDENCE (Cryptographic Chain of Custody)
CREATE TABLE incident_evidence (
    id VARCHAR(36) PRIMARY KEY,
    incident_id VARCHAR(36) NOT NULL,
    evidence_type VARCHAR(100) NOT NULL,
    evidence_data JSON NOT NULL,
    collected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    hash_sha256 VARCHAR(64) NOT NULL,
    FOREIGN KEY (incident_id) REFERENCES incidents(id) ON DELETE CASCADE,
    INDEX idx_evid_inc (incident_id)
) ENGINE=InnoDB;

-- 17. ALERTS
CREATE TABLE alerts (
    id VARCHAR(36) PRIMARY KEY,
    incident_id VARCHAR(36) NOT NULL,
    target_role VARCHAR(50) NOT NULL,
    alert_title VARCHAR(255) NOT NULL,
    alert_message TEXT NOT NULL,
    recommended_action TEXT,
    risk_level ENUM('Critical', 'High', 'Medium', 'Low', 'Informational') NOT NULL,
    is_acknowledged BOOLEAN DEFAULT FALSE,
    acknowledged_by VARCHAR(36) NULL,
    acknowledged_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (incident_id) REFERENCES incidents(id) ON DELETE CASCADE,
    FOREIGN KEY (acknowledged_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_alert_role (target_role),
    INDEX idx_alert_ack (is_acknowledged)
) ENGINE=InnoDB;

-- 18. NOTIFICATIONS
CREATE TABLE notifications (
    id VARCHAR(36) PRIMARY KEY,
    alert_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL,
    channel ENUM('in_app', 'email_simulated', 'email_smtp') DEFAULT 'in_app',
    delivery_status ENUM('delivered', 'failed', 'pending') DEFAULT 'delivered',
    read_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (alert_id) REFERENCES alerts(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_notif_user (user_id)
) ENGINE=InnoDB;

-- 19. RESPONSE ACTIONS (Controlled Prevention)
CREATE TABLE response_actions (
    id VARCHAR(36) PRIMARY KEY,
    incident_id VARCHAR(36) NULL,
    action_type ENUM('block_ip', 'isolate_endpoint', 'lock_account', 'block_domain') NOT NULL,
    target_identifier VARCHAR(255) NOT NULL,
    target_name VARCHAR(255),
    reason TEXT NOT NULL,
    authorized_by VARCHAR(36) NOT NULL,
    status ENUM('pending', 'executed', 'failed', 'simulated_success', 'reverted') DEFAULT 'pending',
    execution_details JSON NULL,
    executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (incident_id) REFERENCES incidents(id) ON DELETE SET NULL,
    FOREIGN KEY (authorized_by) REFERENCES users(id),
    INDEX idx_action_status (status)
) ENGINE=InnoDB;

-- 20. THREAT INTELLIGENCE
CREATE TABLE threat_intelligence (
    id VARCHAR(36) PRIMARY KEY,
    indicator VARCHAR(255) NOT NULL,
    type ENUM('ip', 'domain', 'file_hash') NOT NULL,
    category VARCHAR(100) NOT NULL,
    threat_level ENUM('Critical', 'High', 'Medium', 'Low') DEFAULT 'High',
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_threat_ind (indicator)
) ENGINE=InnoDB;

-- 21. AUDIT LOGS (Tamper-Evident Admin Action Registry)
CREATE TABLE audit_logs (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NULL,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(100) NOT NULL,
    resource_id VARCHAR(100),
    ip_address VARCHAR(45),
    details JSON NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_audit_time (timestamp),
    INDEX idx_audit_user (user_id)
) ENGINE=InnoDB;


-- =========================================================================
-- CYBERMIND PTDL – PRE-FIREWALL THREAT DETECTION LAYER TABLES
-- =========================================================================

CREATE TABLE IF NOT EXISTS ptdl_deployment_config (
    id VARCHAR(36) PRIMARY KEY,
    organization_id VARCHAR(36) NOT NULL,
    deployment_mode VARCHAR(50) DEFAULT 'passive',
    sensor_health VARCHAR(50) DEFAULT 'healthy',
    fail_policy VARCHAR(50) DEFAULT 'fail_open',
    tap_interface VARCHAR(100) DEFAULT 'eth0-mirror (SPAN Port 24)',
    inline_ingress_interface VARCHAR(100) DEFAULT 'eth1-in (Virtual Lab)',
    inline_egress_interface VARCHAR(100) DEFAULT 'eth2-out (To Firewall)',
    forward_target_firewall VARCHAR(100) DEFAULT '192.168.10.1 (pfSense-GW)',
    packets_processed BIGINT DEFAULT 4829104,
    flows_inspected BIGINT DEFAULT 384210,
    last_heartbeat TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ptdl_network_flows (
    id VARCHAR(36) PRIMARY KEY,
    organization_id VARCHAR(36) NOT NULL,
    source_ip VARCHAR(45) NOT NULL,
    destination_ip VARCHAR(45) NOT NULL,
    source_port INT NULL,
    destination_port INT NULL,
    protocol VARCHAR(20) DEFAULT 'TCP',
    domain_name VARCHAR(255) NULL,
    bytes_in BIGINT DEFAULT 0,
    bytes_out BIGINT DEFAULT 0,
    packets INT DEFAULT 1,
    duration_ms INT DEFAULT 120,
    tcp_flags VARCHAR(50) NULL,
    flow_state VARCHAR(50) DEFAULT 'ESTABLISHED',
    sensor_mode VARCHAR(50) DEFAULT 'passive',
    action_taken VARCHAR(50) DEFAULT 'observed',
    is_simulated BOOLEAN DEFAULT FALSE,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ptdl_detections (
    id VARCHAR(36) PRIMARY KEY,
    organization_id VARCHAR(36) NOT NULL,
    event_id VARCHAR(100) UNIQUE NOT NULL,
    flow_id VARCHAR(36) NULL,
    source_ip VARCHAR(45) NOT NULL,
    destination_ip VARCHAR(45) NOT NULL,
    source_port INT NULL,
    destination_port INT NULL,
    protocol VARCHAR(20) DEFAULT 'TCP',
    detection_category VARCHAR(100) NOT NULL,
    detection_method VARCHAR(100) NOT NULL,
    risk_score INT NOT NULL,
    severity VARCHAR(50) NOT NULL,
    evidence TEXT NOT NULL,
    explanation TEXT NOT NULL,
    recommended_action TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'New',
    action_taken VARCHAR(50) DEFAULT 'observed',
    is_simulated BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ptdl_dns_queries (
    id VARCHAR(36) PRIMARY KEY,
    organization_id VARCHAR(36) NOT NULL,
    client_ip VARCHAR(45) NOT NULL,
    query_domain VARCHAR(255) NOT NULL,
    query_type VARCHAR(20) DEFAULT 'A',
    response_code VARCHAR(50) DEFAULT 'NOERROR',
    response_ip VARCHAR(45) NULL,
    is_suspicious BOOLEAN DEFAULT FALSE,
    threat_category VARCHAR(100) NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ptdl_prevention_requests (
    id VARCHAR(36) PRIMARY KEY,
    detection_id VARCHAR(36) NULL,
    target_type VARCHAR(50) NOT NULL,
    target_value VARCHAR(255) NOT NULL,
    action_type VARCHAR(50) NOT NULL,
    target_firewall VARCHAR(100) NOT NULL,
    reason TEXT NOT NULL,
    proposed_by VARCHAR(100) NOT NULL,
    confirmed_by VARCHAR(100) NULL,
    authorization_status VARCHAR(50) DEFAULT 'pending_review',
    execution_status VARCHAR(50) DEFAULT 'pending',
    verification_result TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    executed_at TIMESTAMP NULL
) ENGINE=InnoDB;

-- =============================================================================
-- ACADEMIC GUARDIAN REAL WORKSTATION MONITORING EXTENSIONS
-- =============================================================================
CREATE TABLE IF NOT EXISTS labs (
    id VARCHAR(36) PRIMARY KEY,
    organization_id VARCHAR(36) NOT NULL,
    lab_name VARCHAR(150) NOT NULL,
    room_number VARCHAR(50) NULL,
    department VARCHAR(150) NULL,
    capacity INT DEFAULT 30,
    status VARCHAR(30) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS device_enrollments (
    id VARCHAR(36) PRIMARY KEY,
    organization_id VARCHAR(36) NOT NULL,
    workstation_id VARCHAR(36) NOT NULL,
    token_hash VARCHAR(128) UNIQUE NOT NULL,
    token_prefix VARCHAR(16) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    used_at TIMESTAMP NULL,
    revoked_at TIMESTAMP NULL,
    created_by VARCHAR(36) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    FOREIGN KEY (workstation_id) REFERENCES lab_systems(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS device_heartbeats (
    id VARCHAR(36) PRIMARY KEY,
    workstation_id VARCHAR(36) NOT NULL,
    agent_version VARCHAR(50) NULL,
    agent_health VARCHAR(30) DEFAULT 'healthy',
    cpu_percent DOUBLE NULL,
    memory_percent DOUBLE NULL,
    disk_free_gb DOUBLE NULL,
    uptime_seconds INT NULL,
    ip_address VARCHAR(64) NULL,
    os_info VARCHAR(255) NULL,
    received_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (workstation_id) REFERENCES lab_systems(id) ON DELETE CASCADE
) ENGINE=InnoDB;
