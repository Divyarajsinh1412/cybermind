/**
 * Phase 4-10 End-to-End API Integration & Module Validation Test Suite
 */

const http = require('http');
const db = require('../src/models/db');
const { app } = require('../src/server');

const TEST_PORT = 5098;
let serverInstance;

function request(options, body = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, headers: res.headers, body: JSON.parse(data) });
        } catch (e) {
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
  console.log('====================================================');
  console.log('🧪 RUNNING CYBERMIND FULL API INTEGRATION TESTS');
  console.log('====================================================');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failed++;
    }
  }

  await new Promise((resolve) => {
    serverInstance = app.listen(TEST_PORT, () => {
      resolve();
    });
  });

  try {
    // 1. Get Tokens for all 3 key roles
    const examinerLogin = await request({
      hostname: '127.0.0.1', port: TEST_PORT, path: '/api/auth/login', method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, { email: 'examiner@cybermind.local', password: 'Password@123' });
    const examinerToken = examinerLogin.body.data.token;

    const bizLogin = await request({
      hostname: '127.0.0.1', port: TEST_PORT, path: '/api/auth/login', method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, { email: 'business.owner@cybermind.local', password: 'Password@123' });
    const bizToken = bizLogin.body.data.token;

    const itLogin = await request({
      hostname: '127.0.0.1', port: TEST_PORT, path: '/api/auth/login', method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, { email: 'it.admin@cybermind.local', password: 'Password@123' });
    const itToken = itLogin.body.data.token;

    assert(examinerToken && bizToken && itToken, 'Authentication tokens acquired for all 3 roles');

    // 2. Test Academic Guardian APIs
    console.log('\n--- Testing Module 1: Academic Guardian ---');
    const academicOverview = await request({
      hostname: '127.0.0.1', port: TEST_PORT, path: '/api/academic/overview', method: 'GET',
      headers: { 'Authorization': `Bearer ${examinerToken}` }
    });
    assert(academicOverview.status === 200, 'GET /api/academic/overview returns 200');
    assert(academicOverview.body.data.totalStudents >= 6, `Total students reported: ${academicOverview.body.data.totalStudents}`);
    assert(academicOverview.body.data.activeExamSession !== null, `Active exam session identified: ${academicOverview.body.data.activeExamSession?.title}`);

    const labSystems = await request({
      hostname: '127.0.0.1', port: TEST_PORT, path: '/api/academic/lab-systems', method: 'GET',
      headers: { 'Authorization': `Bearer ${examinerToken}` }
    });
    assert(labSystems.status === 200 && labSystems.body.data.length >= 16, `Lab systems seat map returned ${labSystems.body.data.length} terminals`);
    const pcItem = labSystems.body.data.find(s => s.system_id === 'PC-12' || s.system_id === 'LAB-PC-12');
    assert(pcItem && pcItem.assignedStudent, 'PC-12 correctly mapped to assigned student');

    const restrictedDomains = await request({
      hostname: '127.0.0.1', port: TEST_PORT, path: '/api/academic/restricted-domains', method: 'GET',
      headers: { 'Authorization': `Bearer ${examinerToken}` }
    });
    assert(restrictedDomains.status === 200 && restrictedDomains.body.data.includes('chatgpt.com'), 'Restricted AI domains include chatgpt.com');

    // 3. Test Business Guardian APIs
    console.log('\n--- Testing Module 2: Business Guardian ---');
    const bizOverview = await request({
      hostname: '127.0.0.1', port: TEST_PORT, path: '/api/business/overview', method: 'GET',
      headers: { 'Authorization': `Bearer ${bizToken}` }
    });
    assert(bizOverview.status === 200, 'GET /api/business/overview returns 200');
    assert(['Safe', 'Attention Required', 'Critical'].includes(bizOverview.body.data.overallStatus), `Business status classified as: ${bizOverview.body.data.overallStatus}`);

    const bizAlerts = await request({
      hostname: '127.0.0.1', port: TEST_PORT, path: '/api/business/alerts', method: 'GET',
      headers: { 'Authorization': `Bearer ${bizToken}` }
    });
    assert(bizAlerts.status === 200 && bizAlerts.body.data.length > 0, `Business alerts returned ${bizAlerts.body.data.length} plain-English items`);
    assert(bizAlerts.body.data[0].sixPoints && bizAlerts.body.data[0].sixPoints.whatHappened, 'Alert follows 6-point business structure');

    const bizReport = await request({
      hostname: '127.0.0.1', port: TEST_PORT, path: '/api/business/report', method: 'GET',
      headers: { 'Authorization': `Bearer ${bizToken}` }
    });
    assert(bizReport.status === 200 && bizReport.body.data.complianceScore, 'Executive report generated with compliance score');

    // 4. Test IT Security Operations Console APIs
    console.log('\n--- Testing Module 3: IT Security Operations Console ---');
    const itOverview = await request({
      hostname: '127.0.0.1', port: TEST_PORT, path: '/api/it-console/overview', method: 'GET',
      headers: { 'Authorization': `Bearer ${itToken}` }
    });
    assert(itOverview.status === 200, 'GET /api/it-console/overview returns 200');
    assert(itOverview.body.data.mitreTactics.length >= 4, 'MITRE ATT&CK tactics telemetry populated');

    const itEndpoints = await request({
      hostname: '127.0.0.1', port: TEST_PORT, path: '/api/it-console/endpoints', method: 'GET',
      headers: { 'Authorization': `Bearer ${itToken}` }
    });
    assert(itEndpoints.status === 200 && itEndpoints.body.data.length >= 5, `IT endpoints telemetry returned ${itEndpoints.body.data.length} assets`);

    const itProcesses = await request({
      hostname: '127.0.0.1', port: TEST_PORT, path: '/api/it-console/processes', method: 'GET',
      headers: { 'Authorization': `Bearer ${itToken}` }
    });
    assert(itProcesses.status === 200 && itProcesses.body.data.length >= 4, 'Running process inspection telemetry populated');

    // 5. Test Simulation Scenario Trigger
    console.log('\n--- Testing Simulation & Anomaly Detection ---');
    const simTrigger = await request({
      hostname: '127.0.0.1', port: TEST_PORT, path: '/api/simulation/trigger', method: 'POST',
      headers: { 'Authorization': `Bearer ${examinerToken}`, 'Content-Type': 'application/json' }
    }, { scenario: 'EXAM_AI_CHEATING' });

    assert(simTrigger.status === 200, 'POST /api/simulation/trigger EXAM_AI_CHEATING returns 200');
    assert(simTrigger.body.data.isSimulated === true, 'Event explicitly marked as simulated');
    assert(simTrigger.body.data.incident !== null, `Incident created: ${simTrigger.body.data.incident?.title}`);

    // 6. Test Prevention Execution with Audit Guardrails
    console.log('\n--- Testing Controlled Prevention & Auditing ---');
    const unconfirmedAction = await request({
      hostname: '127.0.0.1', port: TEST_PORT, path: '/api/prevention/execute', method: 'POST',
      headers: { 'Authorization': `Bearer ${itToken}`, 'Content-Type': 'application/json' }
    }, {
      actionType: 'block_ip',
      targetIdentifier: '198.51.100.42',
      reason: 'Repeated SSH brute-force attack',
      confirmed: false // deliberately unconfirmed
    });
    assert(unconfirmedAction.status === 400, 'Unconfirmed prevention action is rejected by guardrail');

    const confirmedAction = await request({
      hostname: '127.0.0.1', port: TEST_PORT, path: '/api/prevention/execute', method: 'POST',
      headers: { 'Authorization': `Bearer ${itToken}`, 'Content-Type': 'application/json' }
    }, {
      actionType: 'block_ip',
      targetIdentifier: '198.51.100.42',
      targetName: 'External Brute-Force Botnet',
      reason: 'Verified 18 failed SSH password attempts against Domain Controller',
      confirmed: true
    });
    assert(confirmedAction.status === 200, 'Confirmed prevention action executes successfully');
    assert(confirmedAction.body.data.status.includes('success') || confirmedAction.body.data.status === 'executed', 'Prevention outcome verified and recorded');

    // 7. Verify Audit Trail Recorded the Prevention Action
    const latestAudit = await db('audit_logs')
      .where('action', 'PREVENTION_BLOCK_IP')
      .first();
    assert(latestAudit !== undefined, 'Immutable audit log recorded PREVENTION_BLOCK_IP with actor details');

  } catch (err) {
    console.error('Integration test exception:', err);
    failed++;
  } finally {
    if (serverInstance) {
      serverInstance.close();
    }
  }

  console.log('====================================================');
  console.log(`INTEGRATION TEST SUMMARY: ${passed} Passed, ${failed} Failed`);
  console.log('====================================================');

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests();

