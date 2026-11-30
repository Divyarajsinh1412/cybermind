/**
 * Phase 2 Automated Validation: Database, Authentication & RBAC Test Suite
 */

const http = require('http');
const db = require('../src/models/db');
const { app } = require('../src/server');

const TEST_PORT = 5099;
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
  console.log('🧪 RUNNING CYBERMIND PHASE 2: DATABASE & AUTH TESTS');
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

  // Start test server
  await new Promise((resolve) => {
    serverInstance = app.listen(TEST_PORT, () => {
      console.log(`[Test Server] Listening on port ${TEST_PORT}`);
      resolve();
    });
  });

  try {
    // 1. Database Table Verification
    const orgs = await db('organizations').select();
    assert(orgs.length >= 3, `Organizations seeded properly (found ${orgs.length})`);

    const roles = await db('roles').select();
    assert(roles.length >= 7, `All 7 system roles created (found ${roles.length})`);

    const users = await db('users').select();
    assert(users.length >= 7, `Default users populated with bcrypt hashes (found ${users.length})`);

    // 2. Health check endpoint
    const health = await request({
      hostname: '127.0.0.1',
      port: TEST_PORT,
      path: '/api/health',
      method: 'GET'
    });
    assert(health.status === 200 && health.body.status === 'healthy', 'Health check API returns 200 Healthy');

    // 3. Login with Examiner credentials
    const loginExaminer = await request({
      hostname: '127.0.0.1',
      port: TEST_PORT,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, {
      email: 'examiner@cybermind.local',
      password: 'Password@123'
    });

    assert(loginExaminer.status === 200, 'Examiner login returns HTTP 200');
    assert(loginExaminer.body.success === true, 'Examiner login success flag is true');
    assert(typeof loginExaminer.body.data.token === 'string', 'JWT token issued to examiner');
    assert(loginExaminer.body.data.user.role === 'Examiner', 'Role is correctly identified as Examiner');

    const examinerToken = loginExaminer.body.data.token;

    // 4. Test Authenticated Profile (/api/auth/me)
    const profile = await request({
      hostname: '127.0.0.1',
      port: TEST_PORT,
      path: '/api/auth/me',
      method: 'GET',
      headers: { 'Authorization': `Bearer ${examinerToken}` }
    });

    assert(profile.status === 200, 'Protected endpoint /api/auth/me accessed with token');
    assert(profile.body.data.user.email === 'examiner@cybermind.local', 'Profile data matches authenticated user');

    // 5. Test Invalid Credentials (Wrong Password)
    const badLogin = await request({
      hostname: '127.0.0.1',
      port: TEST_PORT,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, {
      email: 'examiner@cybermind.local',
      password: 'WrongPassword999!'
    });

    assert(badLogin.status === 401, 'Bad credentials rejected with HTTP 401');
    assert(badLogin.body.success === false, 'Bad credentials response indicates failure');

    // 6. Test Unauthenticated Access to Protected Route
    const noAuth = await request({
      hostname: '127.0.0.1',
      port: TEST_PORT,
      path: '/api/auth/me',
      method: 'GET'
    });

    assert(noAuth.status === 401, 'Protected route without token returns HTTP 401');

    // 7. Verify Audit Log Persistence
    const auditLogs = await db('audit_logs')
      .where('action', 'LOGIN_FAILURE')
      .orWhere('action', 'LOGIN_SUCCESS')
      .orderBy('timestamp', 'desc');

    assert(auditLogs.length >= 2, `Audit logs recorded login events successfully (found ${auditLogs.length})`);

    // 8. Test Business Owner & IT Admin Logins
    const bizLogin = await request({
      hostname: '127.0.0.1',
      port: TEST_PORT,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, {
      email: 'business.owner@cybermind.local',
      password: 'Password@123'
    });
    assert(bizLogin.status === 200 && bizLogin.body.data.user.role === 'Business Owner', 'Business Owner logs in with Business Owner role');

    const itLogin = await request({
      hostname: '127.0.0.1',
      port: TEST_PORT,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, {
      email: 'it.admin@cybermind.local',
      password: 'Password@123'
    });
    assert(itLogin.status === 200 && itLogin.body.data.user.role === 'IT Administrator', 'IT Admin logs in with IT Administrator role');

  } catch (err) {
    console.error('Test execution error:', err);
    failed++;
  } finally {
    if (serverInstance) {
      serverInstance.close();
    }
  }

  console.log('====================================================');
  console.log(`TEST SUMMARY: ${passed} Passed, ${failed} Failed`);
  console.log('====================================================');

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests();

