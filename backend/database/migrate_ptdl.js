/**
 * CyberMind PTDL – Pre-Firewall Threat Detection Layer Migration
 * Safe idempotent schema creator for PTDL network detection and gateway models
 */

const db = require('../src/models/db');
const logger = require('../src/utils/logger');

async function migratePtdl() {
  logger.info('[PTDL] Starting database migration for Pre-Firewall Threat Detection Layer...');

  // 1. ptdl_deployment_config
  const hasConfig = await db.schema.hasTable('ptdl_deployment_config');
  if (!hasConfig) {
    await db.schema.createTable('ptdl_deployment_config', (t) => {
      t.string('id', 36).primary();
      t.string('organization_id', 36).notNullable().references('id').inTable('organizations').onDelete('CASCADE');
      t.string('deployment_mode', 50).defaultTo('passive'); // passive, inline_testbed
      t.string('sensor_health', 50).defaultTo('healthy'); // healthy, degraded, offline
      t.string('fail_policy', 50).defaultTo('fail_open'); // fail_open, fail_closed
      t.string('tap_interface', 100).defaultTo('eth0-mirror (SPAN Port 24)');
      t.string('inline_ingress_interface', 100).defaultTo('eth1-in (Virtual Lab)');
      t.string('inline_egress_interface', 100).defaultTo('eth2-out (To Firewall)');
      t.string('forward_target_firewall', 100).defaultTo('192.168.10.1 (pfSense-GW)');
      t.bigInteger('packets_processed').defaultTo(4829104);
      t.bigInteger('flows_inspected').defaultTo(384210);
      t.timestamp('last_heartbeat').defaultTo(db.fn.now());
      t.timestamp('created_at').defaultTo(db.fn.now());
      t.timestamp('updated_at').defaultTo(db.fn.now());
    });
    logger.info('[PTDL] Created table: ptdl_deployment_config');
  }

  // 2. ptdl_network_flows
  const hasFlows = await db.schema.hasTable('ptdl_network_flows');
  if (!hasFlows) {
    await db.schema.createTable('ptdl_network_flows', (t) => {
      t.string('id', 36).primary();
      t.string('organization_id', 36).notNullable().references('id').inTable('organizations').onDelete('CASCADE');
      t.string('source_ip', 45).notNullable();
      t.string('destination_ip', 45).notNullable();
      t.integer('source_port').nullable();
      t.integer('destination_port').nullable();
      t.string('protocol', 20).defaultTo('TCP');
      t.string('domain_name', 255).nullable();
      t.bigInteger('bytes_in').defaultTo(0);
      t.bigInteger('bytes_out').defaultTo(0);
      t.integer('packets').defaultTo(1);
      t.integer('duration_ms').defaultTo(120);
      t.string('tcp_flags', 50).nullable();
      t.string('flow_state', 50).defaultTo('ESTABLISHED');
      t.string('sensor_mode', 50).defaultTo('passive');
      t.string('action_taken', 50).defaultTo('observed');
      t.boolean('is_simulated').defaultTo(false);
      t.timestamp('timestamp').defaultTo(db.fn.now());
    });
    logger.info('[PTDL] Created table: ptdl_network_flows');
  }

  // 3. ptdl_detections (10 Categories A-J)
  const hasDetections = await db.schema.hasTable('ptdl_detections');
  if (!hasDetections) {
    await db.schema.createTable('ptdl_detections', (t) => {
      t.string('id', 36).primary();
      t.string('organization_id', 36).notNullable().references('id').inTable('organizations').onDelete('CASCADE');
      t.string('event_id', 100).unique().notNullable();
      t.string('flow_id', 36).nullable();
      t.string('source_ip', 45).notNullable();
      t.string('destination_ip', 45).notNullable();
      t.integer('source_port').nullable();
      t.integer('destination_port').nullable();
      t.string('protocol', 20).defaultTo('TCP');
      t.string('detection_category', 100).notNullable();
      t.string('detection_method', 100).notNullable();
      t.integer('risk_score').notNullable(); // 0 to 100
      t.string('severity', 50).notNullable(); // Critical, High, Medium, Low, Informational
      t.text('evidence').notNullable();
      t.text('explanation').notNullable();
      t.text('recommended_action').notNullable();
      t.string('status', 50).defaultTo('New');
      t.string('action_taken', 50).defaultTo('observed');
      t.boolean('is_simulated').defaultTo(false);
      t.timestamp('created_at').defaultTo(db.fn.now());
    });
    logger.info('[PTDL] Created table: ptdl_detections');
  }

  // 4. ptdl_dns_queries
  const hasDns = await db.schema.hasTable('ptdl_dns_queries');
  if (!hasDns) {
    await db.schema.createTable('ptdl_dns_queries', (t) => {
      t.string('id', 36).primary();
      t.string('organization_id', 36).notNullable().references('id').inTable('organizations').onDelete('CASCADE');
      t.string('client_ip', 45).notNullable();
      t.string('query_domain', 255).notNullable();
      t.string('query_type', 20).defaultTo('A');
      t.string('response_code', 50).defaultTo('NOERROR');
      t.string('response_ip', 45).nullable();
      t.boolean('is_suspicious').defaultTo(false);
      t.string('threat_category', 100).nullable();
      t.timestamp('timestamp').defaultTo(db.fn.now());
    });
    logger.info('[PTDL] Created table: ptdl_dns_queries');
  }

  // 5. ptdl_prevention_requests (8-step SOAR Workflow)
  const hasPrevention = await db.schema.hasTable('ptdl_prevention_requests');
  if (!hasPrevention) {
    await db.schema.createTable('ptdl_prevention_requests', (t) => {
      t.string('id', 36).primary();
      t.string('detection_id', 36).nullable();
      t.string('target_type', 50).notNullable();
      t.string('target_value', 255).notNullable();
      t.string('action_type', 50).notNullable();
      t.string('target_firewall', 100).notNullable();
      t.text('reason').notNullable();
      t.string('proposed_by', 100).notNullable();
      t.string('confirmed_by', 100).nullable();
      t.string('authorization_status', 50).defaultTo('pending_review');
      t.string('execution_status', 50).defaultTo('pending');
      t.text('verification_result').nullable();
      t.timestamp('created_at').defaultTo(db.fn.now());
      t.timestamp('executed_at').nullable();
    });
    logger.info('[PTDL] Created table: ptdl_prevention_requests');
  }

  // Seed default configuration if empty
  const configCount = await db('ptdl_deployment_config').count('id as count').first();
  if (parseInt(configCount.count || 0) === 0) {
    await db('ptdl_deployment_config').insert([
      {
        id: 'ptdl-cfg-academic',
        organization_id: 'org-academic-01',
        deployment_mode: 'passive',
        sensor_health: 'healthy',
        fail_policy: 'fail_open',
        tap_interface: 'eth0-span (Lab 304 Edge Switch Mirror)',
        inline_ingress_interface: 'eth1-lab-testbed',
        inline_egress_interface: 'eth2-to-gateway',
        forward_target_firewall: '192.168.10.1 (Campus Core Gateway)',
        packets_processed: 1248920,
        flows_inspected: 84310
      },
      {
        id: 'ptdl-cfg-business',
        organization_id: 'org-business-01',
        deployment_mode: 'passive',
        sensor_health: 'healthy',
        fail_policy: 'fail_open',
        tap_interface: 'wan0-span (Office Edge Router TAP)',
        inline_ingress_interface: 'lan-testbed-in',
        inline_egress_interface: 'lan-firewall-out',
        forward_target_firewall: '192.168.1.1 (Branch Edge Router)',
        packets_processed: 641200,
        flows_inspected: 32400
      },
      {
        id: 'ptdl-cfg-enterprise',
        organization_id: 'org-enterprise-01',
        deployment_mode: 'passive',
        sensor_health: 'healthy',
        fail_policy: 'fail_open',
        tap_interface: 'ix0-core-span (DataCenter Core TAP Port 12)',
        inline_ingress_interface: 'ix1-inline-testbed',
        inline_egress_interface: 'ix2-to-pfsense-cluster',
        forward_target_firewall: '192.168.10.1 (pfSense HA Cluster)',
        packets_processed: 9840210,
        flows_inspected: 814900
      }
    ]);
    logger.info('[PTDL] Seeded default deployment configurations.');
  }

  // Seed initial high-fidelity demonstrations across detection categories
  const detCount = await db('ptdl_detections').count('id as count').first();
  if (parseInt(detCount.count || 0) === 0) {
    const now = new Date();
    await db('ptdl_detections').insert([
      {
        id: 'det-ptdl-01',
        organization_id: 'org-enterprise-01',
        event_id: 'PTDL-EVT-2026-081',
        source_ip: '198.51.100.42',
        destination_ip: '192.168.10.5',
        source_port: 54312,
        destination_port: 22,
        protocol: 'TCP',
        detection_category: 'repeated_auth_failures',
        detection_method: 'stateful_auth_tracker',
        risk_score: 88,
        severity: 'High',
        evidence: JSON.stringify({
          attempts: 24,
          window_seconds: 60,
          usernames_tested: ['root', 'admin', 'service_backup', 'oracle'],
          source_reputation: 'Known SSH dictionary brute-force origin in threat feed'
        }),
        explanation: 'Rapid authentication failures exceeded baseline threshold by 12x within a 60-second window, matching automated SSH dictionary scanning patterns.',
        recommended_action: 'Stage IP block on perimeter firewall; enforce 15-minute host lockout and inspect auth.log.',
        status: 'Action Proposed',
        action_taken: 'staged_for_confirmation',
        is_simulated: true,
        created_at: new Date(now.getTime() - 12 * 60 * 1000)
      },
      {
        id: 'det-ptdl-02',
        organization_id: 'org-enterprise-01',
        event_id: 'PTDL-EVT-2026-082',
        source_ip: '203.0.113.88',
        destination_ip: '192.168.10.0/24',
        source_port: 41209,
        destination_port: 445,
        protocol: 'TCP',
        detection_category: 'port_scanning',
        detection_method: 'heuristic_scanner',
        risk_score: 92,
        severity: 'Critical',
        evidence: JSON.stringify({
          probed_hosts: 48,
          probed_ports: [21, 22, 23, 80, 443, 445, 3389, 8080],
          syn_without_ack_ratio: 0.98,
          duration_ms: 1420
        }),
        explanation: 'SYN scan detected probing 8 administrative service ports across 48 internal IP addresses within 1.4 seconds with zero completed handshakes.',
        recommended_action: 'Quarantine source IP at perimeter edge and check honeypot logs for lateral progression.',
        status: 'Action Confirmed',
        action_taken: 'blocked',
        is_simulated: true,
        created_at: new Date(now.getTime() - 34 * 60 * 1000)
      },
      {
        id: 'det-ptdl-03',
        organization_id: 'org-enterprise-01',
        event_id: 'PTDL-EVT-2026-083',
        source_ip: '192.168.10.45',
        destination_ip: '203.0.113.195',
        source_port: 49821,
        destination_port: 443,
        protocol: 'TCP',
        detection_category: 'abnormal_outbound',
        detection_method: 'isolation_forest_ml',
        risk_score: 94,
        severity: 'Critical',
        evidence: JSON.stringify({
          egress_bytes: 3840000000,
          egress_gb: 3.84,
          anomaly_score: -0.68,
          time_of_day: '02:14 AM (Off-hours)',
          top_contributor: 'egress_bytes_mb (Z-Score: +11.8)'
        }),
        explanation: 'Isolation Forest flagged severe behavioral divergence: off-hours outbound data volume exceeded normal financial workstation baseline by 11.8 standard deviations.',
        recommended_action: 'Immediately isolate endpoint WS-FINANCE-04 from the LAN; inspect process network sockets and memory dump for exfiltration agents.',
        status: 'Investigating',
        action_taken: 'observed',
        is_simulated: true,
        created_at: new Date(now.getTime() - 95 * 60 * 1000)
      },
      {
        id: 'det-ptdl-04',
        organization_id: 'org-enterprise-01',
        event_id: 'PTDL-EVT-2026-084',
        source_ip: '192.168.10.104',
        destination_ip: '198.51.100.99',
        source_port: 52104,
        destination_port: 8443,
        protocol: 'TCP',
        detection_category: 'c2_communication',
        detection_method: 'behavioral_engine',
        risk_score: 85,
        severity: 'High',
        evidence: JSON.stringify({
          beacon_interval_seconds: 60,
          jitter_percentage: 2.1,
          payload_size_bytes: 256,
          session_count: 72
        }),
        explanation: 'Regular periodic telemetry bursts with minimal jitter (2.1%) observed connecting to an unclassified external host, characteristic of Command & Control heartbeat beaconing.',
        recommended_action: 'Block destination IP on core firewall, inspect host processes for persistence mechanisms.',
        status: 'Action Proposed',
        action_taken: 'staged_for_confirmation',
        is_simulated: true,
        created_at: new Date(now.getTime() - 180 * 60 * 1000)
      },
      {
        id: 'det-ptdl-05',
        organization_id: 'org-enterprise-01',
        event_id: 'PTDL-EVT-2026-085',
        source_ip: '192.168.10.112',
        destination_ip: '1.1.1.1',
        source_port: 58912,
        destination_port: 53,
        protocol: 'UDP',
        detection_category: 'suspicious_dns',
        detection_method: 'dns_dga_classifier',
        risk_score: 76,
        severity: 'High',
        evidence: JSON.stringify({
          dga_domains: ['xkj94-sync-telemetry.biz', 'wqm81-api-node.info', 'zpl42-dns-tunnel.cc'],
          nxdomain_count: 18,
          entropy_score: 4.82
        }),
        explanation: 'High character entropy and consecutive NXDOMAIN responses indicate algorithmically generated domain (DGA) lookups or DNS tunneling activity.',
        recommended_action: 'Route endpoint DNS requests through internal protective resolver; investigate endpoint browser/binary processes.',
        status: 'New',
        action_taken: 'observed',
        is_simulated: true,
        created_at: new Date(now.getTime() - 220 * 60 * 1000)
      }
    ]);
    logger.info('[PTDL] Seeded initial threat detections across categories.');
  }

  // Seed DNS telemetry if empty
  const dnsCount = await db('ptdl_dns_queries').count('id as count').first();
  if (parseInt(dnsCount.count || 0) === 0) {
    await db('ptdl_dns_queries').insert([
      {
        id: 'dns-01',
        organization_id: 'org-enterprise-01',
        client_ip: '192.168.10.12',
        query_domain: 'api.github.com',
        query_type: 'A',
        response_code: 'NOERROR',
        response_ip: '140.82.121.6',
        is_suspicious: false,
        threat_category: null
      },
      {
        id: 'dns-02',
        organization_id: 'org-enterprise-01',
        client_ip: '192.168.10.112',
        query_domain: 'xkj94-sync-telemetry.biz',
        query_type: 'A',
        response_code: 'NXDOMAIN',
        response_ip: null,
        is_suspicious: true,
        threat_category: 'dga_domain'
      },
      {
        id: 'dns-03',
        organization_id: 'org-academic-01',
        client_ip: '192.168.10.112',
        query_domain: 'chatgpt.com',
        query_type: 'A',
        response_code: 'NOERROR',
        response_ip: '104.18.2.161',
        is_suspicious: true,
        threat_category: 'restricted_ai'
      },
      {
        id: 'dns-04',
        organization_id: 'org-enterprise-01',
        client_ip: '192.168.10.104',
        query_domain: 'sync-c2-beacon.darknet.top',
        query_type: 'A',
        response_code: 'NOERROR',
        response_ip: '198.51.100.99',
        is_suspicious: true,
        threat_category: 'c2_rendezvous'
      }
    ]);
    logger.info('[PTDL] Seeded initial DNS telemetry.');
  }

  // Seed active network flows if empty
  const flowsCount = await db('ptdl_network_flows').count('id as count').first();
  if (parseInt(flowsCount.count || 0) === 0) {
    await db('ptdl_network_flows').insert([
      {
        id: 'flow-01',
        organization_id: 'org-enterprise-01',
        source_ip: '192.168.10.12',
        destination_ip: '140.82.121.6',
        source_port: 51240,
        destination_port: 443,
        protocol: 'TCP',
        domain_name: 'api.github.com',
        bytes_in: 124800,
        bytes_out: 42100,
        packets: 142,
        duration_ms: 2450,
        tcp_flags: 'ACK',
        flow_state: 'ESTABLISHED',
        sensor_mode: 'passive',
        action_taken: 'observed',
        is_simulated: false
      },
      {
        id: 'flow-02',
        organization_id: 'org-enterprise-01',
        source_ip: '198.51.100.42',
        destination_ip: '192.168.10.5',
        source_port: 54312,
        destination_port: 22,
        protocol: 'TCP',
        domain_name: null,
        bytes_in: 4890,
        bytes_out: 2100,
        packets: 68,
        duration_ms: 58000,
        tcp_flags: 'RST',
        flow_state: 'CLOSED',
        sensor_mode: 'passive',
        action_taken: 'observed',
        is_simulated: true
      },
      {
        id: 'flow-03',
        organization_id: 'org-enterprise-01',
        source_ip: '203.0.113.88',
        destination_ip: '192.168.10.5',
        source_port: 41209,
        destination_port: 445,
        protocol: 'TCP',
        domain_name: null,
        bytes_in: 540,
        bytes_out: 0,
        packets: 12,
        duration_ms: 1420,
        tcp_flags: 'SYN',
        flow_state: 'SYN_SENT',
        sensor_mode: 'inline_testbed',
        action_taken: 'blocked_at_gateway',
        is_simulated: true
      },
      {
        id: 'flow-04',
        organization_id: 'org-enterprise-01',
        source_ip: '192.168.10.45',
        destination_ip: '203.0.113.195',
        source_port: 49821,
        destination_port: 443,
        protocol: 'TCP',
        domain_name: null,
        bytes_in: 4210,
        bytes_out: 3840000000,
        packets: 284910,
        duration_ms: 184000,
        tcp_flags: 'ACK',
        flow_state: 'ESTABLISHED',
        sensor_mode: 'passive',
        action_taken: 'observed',
        is_simulated: true
      }
    ]);
    logger.info('[PTDL] Seeded initial network flow telemetry.');
  }

  logger.info('[PTDL] Migration completed successfully.');
}

if (require.main === module) {
  migratePtdl()
    .then(() => {
      console.log('PTDL migration finished.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('PTDL migration failed:', err);
      process.exit(1);
    });
}

module.exports = migratePtdl;
