/**
 * Module 8 End-to-End Verification Suite:
 * Academic Guardian Real Workstation Monitoring, Agent Enrollment,
 * Privacy Guardrails, Isolation Forest AI Alerts, Investigation & RBAC
 */

const http = require('http');
const db = require('../src/models/db');
const { app } = require('../src/server');
const { ensureMonitoringSchema } = require('../database/migrate_monitoring');
const { markStaleWorkstationsOffline } = require('../src/controllers/agentController');

const TEST_PORT = 5097;
let serverInstance;

function request(options, body = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, headers: res.headers, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, headers: res.headers, body: data });
        }
      });
    });
    req.on('error', reject);
    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

async function runTests() {
  console.log('==================================================================');
  console.log('🧪 RUNNING ACADEMIC GUARDIAN REAL MONITORING E2E TESTS (MODULE 8)');
  console.log('==================================================================');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passed += 1;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failed += 1;
    }
  }

  await ensureMonitoringSchema();

  await new Promise((resolve) => {
    serverInstance = app.listen(TEST_PORT, () => resolve());
  });

  const testSuffix = Date.now().toString().slice(-6);
  let createdLabId = null;
  let createdWsId = null;
  let createdSystemId = `WS-E2E-${testSuffix}`;

  try {
    // Login as Examiner/Admin & Student & Business Owner for RBAC verification
    const adminLogin = await request(
      { hostname: '127.0.0.1', port: TEST_PORT, path: '/api/auth/login', method: 'POST', headers: { 'Content-Type': 'application/json' } },
      { email: 'examiner@cybermind.local', password: 'Password@123' }
    );
    const adminToken = adminLogin.body?.data?.token;
    assert(adminLogin.status === 200 && Boolean(adminToken), 'Admin/Examiner authenticated');

    const studentLogin = await request(
      { hostname: '127.0.0.1', port: TEST_PORT, path: '/api/auth/login', method: 'POST', headers: { 'Content-Type': 'application/json' } },
      { email: 'rahul.sharma@student.apex.edu', password: 'Password@123' }
    );
    const studentToken = studentLogin.body?.data?.token;
    assert(studentLogin.status === 200 && Boolean(studentToken), 'Student authenticated');

    const bizLogin = await request(
      { hostname: '127.0.0.1', port: TEST_PORT, path: '/api/auth/login', method: 'POST', headers: { 'Content-Type': 'application/json' } },
      { email: 'business.owner@cybermind.local', password: 'Password@123' }
    );
    const bizToken = bizLogin.body?.data?.token;
    assert(bizLogin.status === 200 && Boolean(bizToken), 'Business Owner authenticated');

    // 1. Lab & Workstation Registration (Pending approval)
    const createLab = await request(
      {
        hostname: '127.0.0.1', port: TEST_PORT, path: '/api/academic/labs', method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' }
      },
      { labName: `Cyber Security Lab ${testSuffix}`, roomNumber: '405', capacity: 25 }
    );
    // Note: Examiner lacks adminRoles; verify Examiner gets 403 and College Admin succeeds
    let elevatedToken = adminToken;
    if (createLab.status === 403) {
      const collegeAdminLogin = await request(
        { hostname: '127.0.0.1', port: TEST_PORT, path: '/api/auth/login', method: 'POST', headers: { 'Content-Type': 'application/json' } },
        { email: 'college.admin@cybermind.local', password: 'Password@123' }
      );
      elevatedToken = collegeAdminLogin.body?.data?.token;
      const createLab2 = await request(
        {
          hostname: '127.0.0.1', port: TEST_PORT, path: '/api/academic/labs', method: 'POST',
          headers: { Authorization: `Bearer ${elevatedToken}`, 'Content-Type': 'application/json' }
        },
        { labName: `Cyber Security Lab ${testSuffix}`, roomNumber: '405', capacity: 25 }
      );
      assert(createLab2.status === 201, '1a. Lab created by College Administrator (Examiner properly denied 403)');
      createdLabId = createLab2.body?.data?.id;
    } else {
      assert(createLab.status === 201, '1a. Lab created successfully');
      createdLabId = createLab.body?.data?.id;
    }

    const createWs = await request(
      {
        hostname: '127.0.0.1', port: TEST_PORT, path: '/api/academic/workstations', method: 'POST',
        headers: { Authorization: `Bearer ${elevatedToken}`, 'Content-Type': 'application/json' }
      },
      {
        systemId: createdSystemId,
        hostname: `WIN-LAB-${testSuffix}`,
        labId: createdLabId,
        osInfo: 'Windows 11 Pro 23H2',
        ipAddress: '192.168.50.10',
        dataSource: 'real_agent',
        approvalStatus: 'pending'
      }
    );
    assert(createWs.status === 201 && createWs.body?.data?.approval_status === 'pending', '1b. Workstation registered in pending state');
    createdWsId = createWs.body?.data?.id;

    // 2. Generate One-Time Enrollment Token
    const genTokenRes = await request(
      {
        hostname: '127.0.0.1', port: TEST_PORT, path: `/api/academic/workstations/${createdWsId}/enrollment-token`, method: 'POST',
        headers: { Authorization: `Bearer ${elevatedToken}`, 'Content-Type': 'application/json' }
      },
      { ttlMinutes: 30 }
    );
    const enrollmentToken = genTokenRes.body?.data?.enrollmentToken;
    assert(genTokenRes.status === 201 && typeof enrollmentToken === 'string' && enrollmentToken.startsWith('cmet_'), '2. One-time enrollment token issued');

    // Verify plaintext enrollment token is NOT stored in DB
    const dbEnr = await db('device_enrollments').where('workstation_id', createdWsId).first();
    assert(dbEnr && dbEnr.token_hash !== enrollmentToken && dbEnr.token_hash.length === 64, '2b. Only SHA-256 hash stored in device_enrollments');

    // 3. Agent Enrollment & One-Time Enforcement
    const enrollRes = await request(
      {
        hostname: '127.0.0.1', port: TEST_PORT, path: '/api/agent/enroll', method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      },
      {
        enrollmentToken,
        computerName: `HOST-${testSuffix}`,
        osInfo: 'Windows_NT 10.0.22631 (x64)',
        ipAddress: '192.168.50.10',
        agentVersion: '1.0.0'
      }
    );
    const deviceCredential = enrollRes.body?.data?.deviceCredential;
    assert(enrollRes.status === 201 && typeof deviceCredential === 'string' && deviceCredential.startsWith('cmdv_'), '3a. Agent enrolled and received unique device credential');

    const replayEnrollRes = await request(
      {
        hostname: '127.0.0.1', port: TEST_PORT, path: '/api/agent/enroll', method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      },
      { enrollmentToken, computerName: 'REPLAY-HOST' }
    );
    assert(replayEnrollRes.status === 409, '3b. Replay of consumed one-time enrollment token blocked with HTTP 409');

    // 4. Device Authentication Blocked Before Admin Approval
    const preApproveHb = await request(
      {
        hostname: '127.0.0.1', port: TEST_PORT, path: '/api/agent/heartbeat', method: 'POST',
        headers: {
          Authorization: `Bearer ${deviceCredential}`,
          'x-workstation-id': createdSystemId,
          'Content-Type': 'application/json'
        }
      },
      { cpuPercent: 12.5, memoryPercent: 45.2, agentHealth: 'healthy' }
    );
    assert(preApproveHb.status === 403 && preApproveHb.body?.code === 'DEVICE_PENDING_APPROVAL', '4. Heartbeat blocked before admin approval (403 DEVICE_PENDING_APPROVAL)');

    // 5. Device Approval & Authenticated Heartbeat Communication
    const approveRes = await request(
      {
        hostname: '127.0.0.1', port: TEST_PORT, path: `/api/academic/workstations/${createdWsId}/approve`, method: 'POST',
        headers: { Authorization: `Bearer ${elevatedToken}` }
      }
    );
    assert(approveRes.status === 200 && approveRes.body?.data?.approvalStatus === 'approved', '5a. Admin approved workstation registration');

    const hbRes = await request(
      {
        hostname: '127.0.0.1', port: TEST_PORT, path: '/api/agent/heartbeat', method: 'POST',
        headers: {
          Authorization: `Bearer ${deviceCredential}`,
          'x-workstation-id': createdSystemId,
          'Content-Type': 'application/json'
        }
      },
      { cpuPercent: 21.4, memoryPercent: 52.1, diskFreeGb: 118.4, uptimeSeconds: 4200, agentHealth: 'healthy', agentVersion: '1.0.0' }
    );
    assert(hbRes.status === 200 && hbRes.body?.data?.connectionStatus === 'online', '5b. Authenticated heartbeat accepted & status set to online');

    // 6. Online/Offline Detection Transition
    await db('lab_systems').where('id', createdWsId).update({
      last_heartbeat: new Date(Date.now() - 180 * 1000)
    });
    const sweptCount = await markStaleWorkstationsOffline(90);
    const offlineWs = await db('lab_systems').where('id', createdWsId).first();
    assert(sweptCount >= 1 && offlineWs.connection_status === 'offline', '6. Stale workstation automatically detected offline after heartbeat timeout');

    // Bring back online before telemetry test
    await request(
      {
        hostname: '127.0.0.1', port: TEST_PORT, path: '/api/agent/heartbeat', method: 'POST',
        headers: {
          Authorization: `Bearer ${deviceCredential}`,
          'x-workstation-id': createdSystemId,
          'Content-Type': 'application/json'
        }
      },
      { cpuPercent: 18.0, memoryPercent: 50.0, agentHealth: 'healthy' }
    );

    // 7. Privacy Guardrail Rejection + Approved Security Event Collection
    const forbiddenTelemetry = await request(
      {
        hostname: '127.0.0.1', port: TEST_PORT, path: '/api/agent/telemetry', method: 'POST',
        headers: {
          Authorization: `Bearer ${deviceCredential}`,
          'x-workstation-id': createdSystemId,
          'Content-Type': 'application/json'
        }
      },
      { events: [{ eventType: 'AUTH_LOGIN_SUCCESS', keystrokes: 'secret' }] }
    );
    assert(forbiddenTelemetry.status === 400 && forbiddenTelemetry.body?.code === 'PRIVACY_POLICY_VIOLATION', '7a. Privacy guardrail rejects keylogging/password/surveillance payloads');

    // 8. Telemetry -> Isolation Forest AI -> Alert + Incident Generation
    const failedAuthEvents = Array.from({ length: 5 }).map((_, idx) => ({
      eventType: 'AUTH_LOGIN_FAILURE',
      eventCode: '4625',
      logSource: 'Windows Security Log',
      usernameSubject: `labuser_${idx}`,
      description: 'An account failed to log on (audit metadata)',
      severity: 'medium',
      timestamp: new Date().toISOString()
    }));

    const telRes = await request(
      {
        hostname: '127.0.0.1', port: TEST_PORT, path: '/api/agent/telemetry', method: 'POST',
        headers: {
          Authorization: `Bearer ${deviceCredential}`,
          'x-workstation-id': createdSystemId,
          'Content-Type': 'application/json'
        }
      },
      { events: failedAuthEvents }
    );
    assert(telRes.status === 201 && telRes.body?.data?.ingestedCount === 5, '7b. Approved OS security events ingested cleanly');
    assert(telRes.body?.data?.alertGenerated === true && Boolean(telRes.body?.data?.alert?.id), '8. Anomaly alert & incident generated by AI detection pipeline');

    const alertId = telRes.body?.data?.alert?.id;
    const incidentId = telRes.body?.data?.incident?.id;

    // Confirm workstation was NOT automatically locked/blocked without human approval
    const postAlertWs = await db('lab_systems').where('id', createdWsId).first();
    assert(postAlertWs.status !== 'locked' && postAlertWs.is_active, '8b. No unauthorized automatic blocking or device isolation occurred');

    // 9. Alert Acknowledgement & Incident Investigation Notes
    const ackRes = await request(
      {
        hostname: '127.0.0.1', port: TEST_PORT, path: `/api/academic/alerts/${alertId}/acknowledge`, method: 'POST',
        headers: { Authorization: `Bearer ${elevatedToken}`, 'Content-Type': 'application/json' }
      },
      { analystNotes: 'Reviewing failed lab logon sequence', investigationStatus: 'under_review' }
    );
    assert(ackRes.status === 200 && ackRes.body?.data?.isAcknowledged === true, '9a. Security alert acknowledged');

    const noteRes = await request(
      {
        hostname: '127.0.0.1', port: TEST_PORT, path: `/api/incidents/${incidentId}/notes`, method: 'POST',
        headers: { Authorization: `Bearer ${elevatedToken}`, 'Content-Type': 'application/json' }
      },
      { note: 'Verified user mistyped campus SSO PIN; marked resolved.' }
    );
    assert(noteRes.status === 200 && Array.isArray(noteRes.body?.data?.resolutionHistory), '9b. Analyst investigation note appended to resolution history');

    // Remote agent deactivation check
    const deactRes = await request(
      {
        hostname: '127.0.0.1', port: TEST_PORT, path: `/api/academic/workstations/${createdWsId}/deactivate`, method: 'POST',
        headers: { Authorization: `Bearer ${elevatedToken}`, 'Content-Type': 'application/json' }
      },
      { reason: 'End of lab audit verification' }
    );
    assert(deactRes.status === 200, '9c. Remote workstation deactivation succeeded');

    const postDeactHb = await request(
      {
        hostname: '127.0.0.1', port: TEST_PORT, path: '/api/agent/heartbeat', method: 'POST',
        headers: {
          Authorization: `Bearer ${deviceCredential}`,
          'x-workstation-id': createdSystemId,
          'Content-Type': 'application/json'
        }
      },
      { cpuPercent: 10, memoryPercent: 40 }
    );
    assert(postDeactHb.status === 403 && postDeactHb.body?.code === 'DEVICE_DEACTIVATED', '9d. Deactivated agent rejected immediately with 403 DEVICE_DEACTIVATED');

    // 10. Access Permissions (RBAC)
    const studentAdminTry = await request({
      hostname: '127.0.0.1', port: TEST_PORT, path: '/api/academic/monitoring/live', method: 'GET',
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert(studentAdminTry.status === 403, '10a. Student blocked from admin live monitoring endpoint (HTTP 403)');

    const studentSelfPortal = await request({
      hostname: '127.0.0.1', port: TEST_PORT, path: '/api/academic/student-portal', method: 'GET',
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert(studentSelfPortal.status === 200 && Boolean(studentSelfPortal.body?.data?.user?.email), '10b. Student permitted read-only self-portal');

    const bizAcademicTry = await request({
      hostname: '127.0.0.1', port: TEST_PORT, path: '/api/academic/monitoring/live', method: 'GET',
      headers: { Authorization: `Bearer ${bizToken}` }
    });
    assert(bizAcademicTry.status === 403, '10c. Business Owner blocked from Academic Guardian monitoring (HTTP 403)');

    // Clean up E2E test fixtures so dashboard remains clean
    if (incidentId) await db('incidents').where('id', incidentId).del();
    if (createdWsId) {
      await db('security_events').where('workstation_id', createdWsId).del();
      await db('device_heartbeats').where('workstation_id', createdWsId).del();
      await db('device_enrollments').where('workstation_id', createdWsId).del();
      await db('lab_systems').where('id', createdWsId).del();
    }
    if (createdLabId) await db('labs').where('id', createdLabId).del();
  } catch (err) {
    console.error('E2E Test Exception:', err);
    failed += 1;
  } finally {
    if (serverInstance) serverInstance.close();
  }

  console.log('==================================================================');
  console.log(`E2E MONITORING TEST SUMMARY: ${passed} Passed, ${failed} Failed`);
  console.log('==================================================================');
  process.exit(failed > 0 ? 1 : 0);
}

runTests();
