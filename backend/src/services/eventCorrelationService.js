const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const db = require('../models/db');
const { analyzeTelemetry } = require('./aiDetectionService');
const logger = require('../utils/logger');

/**
 * Event Correlation & Incident Generation Engine
 */
async function processSecurityEvent({
  organizationId,
  sourceType, // 'lab_system', 'asset', 'gateway', 'auth_system'
  sourceId,   // system_id or asset_id or IP
  category,   // 'ai_assistant_access', 'authentication', 'network', 'privilege_escalation', 'data_transfer'
  payload,    // Object with context details
  features = {},
  isSimulated = false,
  broadcastFn = null
}) {
  logger.security(`Ingesting Security Event: [${category}] from ${sourceType}:${sourceId}`);

  // 1. Store Raw Security Event in normalized stream
  const eventId = uuidv4();
  await db('security_events').insert({
    id: eventId,
    organization_id: organizationId,
    source_type: sourceType,
    source_id: sourceId,
    event_category: category,
    severity: 'low',
    raw_payload: JSON.stringify(payload),
    is_simulated: isSimulated,
    timestamp: new Date()
  });

  // 2. Correlation with Active Exam Session & Student Seat Mapping
  let mappedStudent = null;
  let activeExamSession = null;
  let labSystem = null;

  if (sourceType === 'lab_system' || category === 'ai_assistant_access') {
    // Find lab system
    labSystem = await db('lab_systems')
      .where('system_id', sourceId)
      .orWhere('id', sourceId)
      .first();

    if (labSystem) {
      // Find active exam session
      activeExamSession = await db('exam_sessions')
        .where('organization_id', organizationId)
        .andWhere('status', 'active')
        .first();

      if (activeExamSession) {
        // Query verified student assignment
        const assignment = await db('student_system_assignments')
          .join('students', 'student_system_assignments.student_id', 'students.id')
          .where('student_system_assignments.exam_session_id', activeExamSession.id)
          .andWhere('student_system_assignments.lab_system_id', labSystem.id)
          .select(
            'students.id',
            'students.full_name',
            'students.roll_number',
            'students.university_reg_no',
            'students.department',
            'students.course',
            'students.semester',
            'student_system_assignments.login_time',
            'student_system_assignments.status as assignment_status'
          )
          .first();

        if (assignment) {
          mappedStudent = assignment;
        }
      }
    }
  }

  // 3. Query Threat Intelligence for domain or IP matches
  let threatIntelMatch = null;
  const targetDomain = payload.domain || payload.domain_name;
  const targetIp = payload.destination_ip || payload.source_ip;

  if (targetDomain) {
    threatIntelMatch = await db('threat_intelligence')
      .where('indicator', targetDomain.toLowerCase())
      .first();
  } else if (targetIp) {
    threatIntelMatch = await db('threat_intelligence')
      .where('indicator', targetIp)
      .first();
  }

  // 4. Run AI Anomaly Detection Engine (Isolation Forest + XAI)
  if (category === 'ai_assistant_access') {
    features.restricted_domain_queries = features.restricted_domain_queries || 1;
  }
  const aiResult = await analyzeTelemetry(features);

  // 5. Store Detection Results
  const detectionResultId = uuidv4();
  await db('detection_results').insert({
    id: detectionResultId,
    security_event_id: eventId,
    detection_engine: threatIntelMatch ? 'rule_engine' : 'isolation_forest_ml',
    is_anomaly: aiResult.is_anomaly || !!threatIntelMatch,
    anomaly_score: aiResult.anomaly_score,
    rule_name: threatIntelMatch ? `THREAT_INTEL_${threatIntelMatch.category.toUpperCase()}` : 'ISOLATION_FOREST_ANOMALY',
    feature_contributions: JSON.stringify(aiResult.feature_contributions),
    explanation: aiResult.explanation,
    timestamp: new Date()
  });

  // 6. Store Risk Assessment
  const riskAssessmentId = uuidv4();
  await db('risk_assessments').insert({
    id: riskAssessmentId,
    detection_result_id: detectionResultId,
    severity: aiResult.risk_level,
    risk_score: aiResult.risk_score,
    factors: JSON.stringify({
      threat_intel_hit: !!threatIntelMatch,
      anomaly_score: aiResult.anomaly_score,
      is_exam_active: !!activeExamSession
    }),
    created_at: new Date()
  });

  // 7. Formulate Unified Incident if risk is elevated or rule hit
  const isIncidentWorthy = aiResult.is_anomaly || threatIntelMatch || aiResult.risk_level !== 'Informational';
  let createdIncident = null;
  let createdAlert = null;

  if (isIncidentWorthy) {
    const incidentId = uuidv4();
    let environment = 'it_operations';
    let title = 'Suspicious System Activity Detected';
    let technicalDesc = aiResult.explanation;
    let plainEnglishSummary = 'Unusual activity was observed on a computer system.';
    let recommendedAction = 'Investigate system activity and verify recent operations.';

    if (category === 'ai_assistant_access') {
      environment = 'academic';
      title = 'Restricted AI Tool Access Attempt During Exam';
      technicalDesc = `Gateway monitor intercepted outbound request to restricted domain "${targetDomain || 'AI Assistant'}" from system ${labSystem ? labSystem.system_id : sourceId}.`;
      plainEnglishSummary = mappedStudent
        ? `Computer ${labSystem.system_id} assigned to student ${mappedStudent.full_name} (${mappedStudent.roll_number}) attempted to connect to restricted AI tool (${targetDomain || 'AI service'}) during active examination.`
        : `Terminal ${sourceId} attempted to connect to restricted AI tool (${targetDomain || 'AI service'}) during an examination.`;
      recommendedAction = 'Review the event evidence and verify the incident before taking disciplinary action.';
    } else if (category === 'unauthorized_access' && (sourceType === 'lab_system' || labSystem)) {
      environment = 'academic';
      title = 'Unauthorized Admin Login Attempt';
      technicalDesc = payload.reason || `Unauthorized credential attempt against management portal from ${labSystem ? labSystem.system_id : sourceId}.`;
      plainEnglishSummary = mappedStudent
        ? `${mappedStudent.full_name} attempted: Unauthorized Admin Login Attempt (Attempted access to root administrator portal with invalid credentials).`
        : `Unauthorized administrator login attempt from workstation ${sourceId}.`;
      recommendedAction = 'Review student workstation active windows and revoke terminal privileges if persistent.';
    } else if (category === 'file_download_violation' && (sourceType === 'lab_system' || labSystem)) {
      environment = 'academic';
      title = 'Forbidden APK File Download';
      technicalDesc = payload.reason || `Detected forbidden file in Downloads: '${payload.filename || 'exam_hack_tool_v3.apk'}' (MD5: ${payload.md5 || 'e99a18c428cb'}).`;
      plainEnglishSummary = mappedStudent
        ? `${mappedStudent.full_name} attempted: Forbidden APK File Download (Detected forbidden file in Downloads: '${payload.filename || 'exam_hack_tool_v3.apk'}').`
        : `Forbidden APK file download intercepted on workstation ${sourceId}.`;
      recommendedAction = 'Quarantine downloaded payload and verify endpoint file system integrity immediately.';
    } else if (category === 'hardware_violation' && (sourceType === 'lab_system' || labSystem)) {
      environment = 'academic';
      title = 'Unauthorized USB Storage Device';
      technicalDesc = payload.reason || `Hardware device insertion event: unauthorized USB mass storage connected to ${labSystem ? labSystem.system_id : sourceId}.`;
      plainEnglishSummary = mappedStudent
        ? `${mappedStudent.full_name} attempted: Unauthorized USB Storage Device (Hardware plug event: SanDisk Ultra 32GB plugged into workstation ${labSystem ? labSystem.system_id : sourceId}).`
        : `Unauthorized USB storage media connected to workstation ${sourceId}.`;
      recommendedAction = 'Request student to remove external storage immediately; audit transfer logs.';
    } else if (category === 'network_reconnaissance' && (sourceType === 'lab_system' || labSystem)) {
      environment = 'academic';
      title = 'Network Reconnaissance / Port Scan';
      technicalDesc = payload.reason || `Process 'nmap.exe' executed SYN scan against local subnet 192.168.10.0/24 (Ports 22, 80, 445).`;
      plainEnglishSummary = mappedStudent
        ? `${mappedStudent.full_name} attempted: Network Reconnaissance / Port Scan (Process 'nmap.exe' executed SYN scan against local subnet 192.168.10.0/24 (Ports 22, 80, 445)).`
        : `Host scanning and reconnaissance sweep executed from ${sourceId}.`;
      recommendedAction = 'Terminate unauthorized command prompt / terminal process and lock network socket.';
    } else if (category === 'authentication') {
      environment = 'business';
      title = 'Multiple Failed Login Attempts';
      technicalDesc = `Multiple credential failures detected against system ${sourceId}. Potential brute-force dictionary attack.`;
      plainEnglishSummary = 'Someone repeatedly entered an incorrect password while trying to access a company account. The attempt was flagged as suspicious.';
      recommendedAction = 'Verify whether an employee forgot their credentials or if an external party attempted unauthorized access.';
    } else if (category === 'data_transfer') {
      environment = 'business';
      title = 'Unusual High-Volume Data Transfer';
      technicalDesc = `Egress telemetry recorded an abnormal data transfer of ${payload.bytes_transferred_mb || 'several gigabytes'} from ${sourceId}.`;
      plainEnglishSummary = 'A computer transferred an unusually large amount of data outside your network. Please ask your IT team to investigate.';
      recommendedAction = 'Confirm with the device user whether this was legitimate business file backup or cloud transfer.';
    }

    // Insert Incident
    await db('incidents').insert({
      id: incidentId,
      organization_id: organizationId,
      environment,
      title,
      technical_description: technicalDesc,
      plain_english_summary: plainEnglishSummary,
      category,
      severity: aiResult.risk_level,
      status: 'New',
      student_id: mappedStudent ? mappedStudent.id : null,
      lab_system_id: labSystem ? labSystem.id : null,
      exam_session_id: activeExamSession ? activeExamSession.id : null,
      asset_id: sourceType === 'asset' ? sourceId : null,
      is_simulated: isSimulated,
      created_at: new Date(),
      updated_at: new Date()
    });

    // Update Lab System status to violation or suspicious if applicable
    if (labSystem) {
      const newStatus = (aiResult.risk_level === 'Critical' || aiResult.risk_level === 'High') ? 'violation' : 'suspicious';
      await db('lab_systems')
        .where('id', labSystem.id)
        .update({ status: newStatus, last_heartbeat: new Date() });
    }

    // Evidence Cryptographic Preservation
    const evidenceData = {
      event_id: eventId,
      source_id: sourceId,
      student: mappedStudent ? {
        name: mappedStudent.full_name,
        roll_number: mappedStudent.roll_number,
        university_reg_no: mappedStudent.university_reg_no,
        login_time: mappedStudent.login_time
      } : null,
      exam: activeExamSession ? {
        id: activeExamSession.id,
        title: activeExamSession.title,
        subject_code: activeExamSession.subject_code
      } : null,
      raw_payload: payload,
      ai_evaluation: aiResult
    };

    const evidenceHash = crypto
      .createHash('sha256')
      .update(JSON.stringify(evidenceData))
      .digest('hex');

    await db('incident_evidence').insert({
      id: uuidv4(),
      incident_id: incidentId,
      evidence_type: category === 'ai_assistant_access' ? 'dns_query' : 'security_event_payload',
      evidence_data: JSON.stringify(evidenceData),
      collected_at: new Date(),
      hash_sha256: evidenceHash
    });

    // Generate Targeted Alert
    const alertId = uuidv4();
    let targetRole = 'IT Administrator';
    if (environment === 'academic') targetRole = 'Examiner';
    if (environment === 'business') targetRole = 'Business Owner';

    let alertMessage = technicalDesc;
    if (environment === 'academic') {
      alertMessage = `Student: ${mappedStudent ? mappedStudent.full_name : 'Unassigned'} | Roll Number: ${mappedStudent ? mappedStudent.roll_number : 'N/A'} | System ID: ${labSystem ? labSystem.system_id : sourceId} | Lab: ${labSystem ? labSystem.lab_name : 'Exam Lab'} | Activity: Attempted access to restricted AI website (${targetDomain || 'AI Tool'}) | Risk Level: ${aiResult.risk_level}`;
    } else if (environment === 'business') {
      alertMessage = plainEnglishSummary;
    }

    await db('alerts').insert({
      id: alertId,
      incident_id: incidentId,
      target_role: targetRole,
      alert_title: title,
      alert_message: alertMessage,
      recommended_action: recommendedAction,
      risk_level: aiResult.risk_level,
      is_acknowledged: false,
      created_at: new Date()
    });

    createdIncident = {
      id: incidentId,
      title,
      category,
      severity: aiResult.risk_level,
      environment,
      student: mappedStudent,
      lab_system: labSystem,
      system_id: labSystem ? labSystem.system_id : sourceId,
      payload,
      plain_english_summary: plainEnglishSummary,
      evidence_hash: evidenceHash,
      is_simulated: isSimulated
    };

    createdAlert = {
      id: alertId,
      target_role: targetRole,
      alert_title: title,
      alert_message: alertMessage,
      risk_level: aiResult.risk_level,
      system_id: labSystem ? labSystem.system_id : sourceId,
      student_name: mappedStudent ? mappedStudent.full_name : null,
      attempt_description: plainEnglishSummary
    };

    // Broadcast Real-time WebSocket Alert
    if (broadcastFn) {
      broadcastFn({
        type: 'SECURITY_ALERT',
        environment,
        incident: createdIncident,
        alert: createdAlert,
        timestamp: new Date().toISOString()
      });
    }
  }

  return {
    eventId,
    aiResult,
    mappedStudent,
    incident: createdIncident,
    alert: createdAlert
  };
}

module.exports = {
  processSecurityEvent
};

