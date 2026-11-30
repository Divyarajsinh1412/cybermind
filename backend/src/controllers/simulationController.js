const { processSecurityEvent } = require('../services/eventCorrelationService');
const initializeDatabase = require('../../database/initDb');
const { successResponse, errorResponse } = require('../utils/response');
const { logAudit } = require('../middleware/auditLogger');
const logger = require('../utils/logger');

/**
 * POST /api/simulation/trigger
 * Dispatches simulated cyber security events for demonstration and testing
 */
const triggerScenario = async (req, res, next) => {
  try {
    const { scenario } = req.body;
    const broadcastFn = req.app.locals.broadcastAlert;

    logger.security(`[Simulation] Triggering Scenario: ${scenario} by user ${req.user.email}`);

    let result;

    switch (scenario) {
      case 'PC07_ADMIN_LOGIN':
        result = await processSecurityEvent({
          organizationId: 'org-academic-01',
          sourceType: 'lab_system',
          sourceId: 'PC-07',
          category: 'unauthorized_access',
          payload: {
            system_id: 'PC-07',
            student_name: 'Vikram Singhania',
            roll_number: 'MCA-2024-007',
            active_window: 'Unauthorized Admin Portal - 192.168.10.1:8443',
            reason: 'Attempted brute-force access to college lab administrative portal 192.168.10.1:8443 with elevated root credentials',
            destination_ip: '192.168.10.1',
            destination_port: 8443,
            protocol: 'TCP/HTTPS',
            consecutive_failures: 9
          },
          features: {
            failed_login_count_15m: 9,
            restricted_domain_queries: 0,
            conn_per_min: 55,
            egress_bytes_mb: 0.5
          },
          isSimulated: true,
          broadcastFn
        });
        break;

      case 'PC14_APK_DOWNLOAD':
        result = await processSecurityEvent({
          organizationId: 'org-academic-01',
          sourceType: 'lab_system',
          sourceId: 'PC-14',
          category: 'file_download_violation',
          payload: {
            system_id: 'PC-14',
            student_name: 'Rahul Mehra',
            roll_number: 'MCA-2024-014',
            active_window: 'File Explorer - Downloads',
            filename: 'exam_hack_tool_v3.apk',
            md5: 'e99a18c428cb612a45d0f',
            reason: "Detected forbidden file in Downloads: 'exam_hack_tool_v3.apk' (MD5: e99a18c428cb) (python/launch)",
            destination_ip: '185.199.110.133',
            destination_port: 443,
            protocol: 'TCP/TLS'
          },
          features: {
            restricted_domain_queries: 0,
            egress_bytes_mb: 28.4,
            conn_per_min: 60
          },
          isSimulated: true,
          broadcastFn
        });
        break;

      case 'PC22_USB_STORAGE':
        result = await processSecurityEvent({
          organizationId: 'org-academic-01',
          sourceType: 'lab_system',
          sourceId: 'PC-22',
          category: 'hardware_violation',
          payload: {
            system_id: 'PC-22',
            student_name: 'Devansh Saxena',
            roll_number: 'MCA-2024-022',
            active_window: 'Unauthorized USB Mass Storage - SanDisk Ultra 32GB',
            hardware: 'SanDisk Ultra 32GB USB Mass Storage',
            reason: 'Hardware device insertion event: unauthorized USB mass storage connected to PC-22 port USB-02',
            serial_number: 'SN-48192-USBMASS'
          },
          features: {
            restricted_domain_queries: 0,
            conn_per_min: 15,
            egress_bytes_mb: 0.0
          },
          isSimulated: true,
          broadcastFn
        });
        break;

      case 'PC03_NMAP_SCAN':
        result = await processSecurityEvent({
          organizationId: 'org-academic-01',
          sourceType: 'lab_system',
          sourceId: 'PC-03',
          category: 'network_reconnaissance',
          payload: {
            system_id: 'PC-03',
            student_name: 'Rohan Verma',
            roll_number: 'MCA-2024-003',
            active_window: 'cmd.exe - nmap -sS -p 22,80,445 192.168.10.0/24',
            process_name: 'nmap.exe',
            targeted_subnet: '192.168.10.0/24',
            scanned_ports: '22, 80, 445',
            reason: "Network Reconnaissance / Port Scan (Process 'nmap.exe' executed SYN scan against local subnet 192.168.10.0/24 (Ports 22, 80, 445))"
          },
          features: {
            unique_dest_ports: 3,
            conn_per_min: 180,
            restricted_domain_queries: 0
          },
          isSimulated: true,
          broadcastFn
        });
        break;

      case 'EXAM_AI_CHEATING':
        result = await processSecurityEvent({
          organizationId: 'org-academic-01',
          sourceType: 'lab_system',
          sourceId: 'PC-12',
          category: 'ai_assistant_access',
          payload: {
            domain: 'chatgpt.com',
            destination_ip: '104.18.2.161',
            protocol: 'UDP/DNS',
            port: 53,
            process_context: 'managed-browser-tab-spawn',
            window_title: 'ChatGPT - Help with Question 3 (Active Window)'
          },
          features: {
            restricted_domain_queries: 2,
            conn_per_min: 24,
            failed_login_count_15m: 0,
            egress_bytes_mb: 1.2
          },
          isSimulated: true,
          broadcastFn
        });
        break;

      case 'EXAM_FAILED_LOGINS':
        result = await processSecurityEvent({
          organizationId: 'org-academic-01',
          sourceType: 'lab_system',
          sourceId: 'PC-08',
          category: 'authentication',
          payload: {
            system_id: 'PC-08',
            student_name: 'Tanvi Nair',
            roll_number: 'MCA-2024-008',
            active_window: 'Windows Logon Screen - Local Exam User',
            reason: 'Excessive consecutive authentication failures: 7 invalid password attempts detected within 3 minutes on PC-08 during active examination session',
            failed_attempts: 7,
            time_window_minutes: 3,
            targeted_account: 'candidate_mca008'
          },
          features: {
            failed_login_count_15m: 7,
            restricted_domain_queries: 0,
            conn_per_min: 15,
            egress_bytes_mb: 0.1
          },
          isSimulated: true,
          broadcastFn
        });
        break;

      case 'SSH_BRUTE_FORCE':
        result = await processSecurityEvent({
          organizationId: 'org-business-01',
          sourceType: 'asset',
          sourceId: 'ast-01', // SRV-DC-01
          category: 'authentication',
          payload: {
            source_ip: '198.51.100.42',
            destination_ip: '192.168.10.5',
            port: 22,
            service: 'OpenSSH_9.2',
            consecutive_failures: 18,
            targeted_usernames: ['admin', 'root', 'administrator', 'backup_user']
          },
          features: {
            failed_login_count_15m: 18,
            conn_per_min: 95,
            off_hours_flag: 1
          },
          isSimulated: true,
          broadcastFn
        });
        break;

      case 'DATA_EXFILTRATION':
        result = await processSecurityEvent({
          organizationId: 'org-enterprise-01',
          sourceType: 'asset',
          sourceId: 'ast-04', // WS-FINANCE-04
          category: 'data_transfer',
          payload: {
            source_ip: '192.168.10.45',
            destination_ip: '203.0.113.88',
            destination_port: 443,
            bytes_transferred_mb: 3840,
            direction: 'outbound',
            protocol: 'TCP/TLS',
            destination_fqdn: 'dropbox-sync-mirror.darkcloud.top'
          },
          features: {
            egress_bytes_mb: 3840,
            off_hours_flag: 1,
            conn_per_min: 42
          },
          isSimulated: true,
          broadcastFn
        });
        break;

      case 'PORT_SCAN_RECON':
        result = await processSecurityEvent({
          organizationId: 'org-enterprise-01',
          sourceType: 'asset',
          sourceId: 'ast-05',
          category: 'network',
          payload: {
            source_ip: '192.168.20.14',
            targeted_subnet: '192.168.10.0/24',
            scanned_ports: [21, 22, 23, 25, 80, 110, 139, 443, 445, 1433, 3306, 3389, 8080],
            scan_type: 'SYN_STEALTH_SWEEP'
          },
          features: {
            unique_dest_ports: 45,
            conn_per_min: 240,
            off_hours_flag: 0
          },
          isSimulated: true,
          broadcastFn
        });
        break;

      default:
        return errorResponse(res, `Unknown scenario code: ${scenario}`, 400);
    }

    await logAudit({
      userId: req.user.id,
      action: 'SIMULATION_SCENARIO_TRIGGERED',
      resourceType: 'SIMULATION',
      resourceId: scenario,
      ipAddress: req.ip,
      details: { scenario, eventId: result.eventId }
    });

    return successResponse(res, {
      scenario,
      isSimulated: true,
      detectionResult: result.aiResult,
      incident: result.incident,
      alert: result.alert,
      message: `[SIMULATED SCENARIO] Scenario '${scenario}' successfully processed and broadcasted to active dashboards.`
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/simulation/reset
 * Resets database back to default demonstration baseline
 */
const resetSimulation = async (req, res, next) => {
  try {
    await initializeDatabase();

    const broadcastFn = req.app.locals.broadcastAlert;
    if (broadcastFn) {
      broadcastFn({
        type: 'SIMULATION_RESET',
        timestamp: new Date().toISOString()
      });
    }

    await logAudit({
      userId: req.user.id,
      action: 'SIMULATION_DATABASE_RESET',
      resourceType: 'SYSTEM',
      resourceId: 'GLOBAL',
      ipAddress: req.ip,
      details: { resetBy: req.user.email }
    });

    return successResponse(res, null, 'Simulation database restored to clean demonstration baseline');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  triggerScenario,
  resetSimulation
};

