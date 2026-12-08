/**
 * Two Real Windows Demo PC (DEMO-PC-01 & DEMO-PC-02) End-to-End Acceptance Test
 */

const http = require('http');
const db = require('../src/models/db');
const { app } = require('../src/server');
const { ensureMonitoringSchema } = require('../database/migrate_monitoring');

const TEST_PORT = 5096;
let serverInstance;

function request(options, body = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function runTests() {
  console.log('==================================================================');
  console.log('🧪 RUNNING TWO-DEMO-PC ACCEPTANCE TEST (DEMO-PC-01 & DEMO-PC-02)');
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

  // Remove any leftover test rows from prior runs
  await db('lab_systems').whereIn('system_id', ['HOST-WIN-01', 'DEMO-PC-01', 'DEMO-PC-02']).del();

  await new Promise((resolve) => {
    serverInstance = app.listen(TEST_PORT, () => resolve());
  });

  try {
    // 1. Login as Examiner (the user shown on Computer Lab Monitoring screen)
    const loginRes = await request(
      { hostname: '127.0.0.1', port: TEST_PORT, path: '/api/auth/login', method: 'POST', headers: { 'Content-Type': 'application/json' } },
      { email: 'examiner@cybermind.local', password: 'Password@123' }
    );
    const token = loginRes.body?.data?.token;
    assert(loginRes.status === 200 && Boolean(token), 'Authenticated as Examiner');

    // Verify LAN info endpoint returns real LAN URL (not just hardcoded localhost)
    const netRes = await request({
      hostname: '127.0.0.1', port: TEST_PORT, path: '/api/academic/network-info', method: 'GET',
      headers: { Authorization: `Bearer ${token}` }
    });
    assert(netRes.status === 200 && Boolean(netRes.body?.data?.recommendedAgentServerUrl), `LAN discovery active (${netRes.body?.data?.recommendedAgentServerUrl})`);

    // 2. Register DEMO-PC-01 & DEMO-PC-02 and issue one-time registration tokens
    const ws1 = await request(
      { hostname: '127.0.0.1', port: TEST_PORT, path: '/api/academic/workstations', method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } },
      { systemId: 'DEMO-PC-01', hostname: 'DEMO-PC-01.local', labName: 'Computer Lab 304', roomNumber: '304', approvalStatus: 'approved', dataSource: 'real_agent' }
    );
    const ws2 = await request(
      { hostname: '127.0.0.1', port: TEST_PORT, path: '/api/academic/workstations', method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } },
      { systemId: 'DEMO-PC-02', hostname: 'DEMO-PC-02.local', labName: 'Computer Lab 304', roomNumber: '304', approvalStatus: 'approved', dataSource: 'real_agent' }
    );
    assert(ws1.status === 201 && ws2.status === 201, 'Both DEMO-PC-01 and DEMO-PC-02 registered cleanly');

    // Enforce 2-demo-PC cap
    const ws3 = await request(
      { hostname: '127.0.0.1', port: TEST_PORT, path: '/api/academic/workstations', method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } },
      { systemId: 'DEMO-PC-03', hostname: 'DEMO-PC-03.local', labName: 'Computer Lab 304', approvalStatus: 'approved', dataSource: 'real_agent' }
    );
    assert(ws3.status === 409, 'Third DEMO-PC rejected cleanly (enforcing max 2 real Demo PCs)');

    const tok1Res = await request(
      { hostname: '127.0.0.1', port: TEST_PORT, path: `/api/academic/workstations/${ws1.body.data.id}/enrollment-token`, method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } },
      { ttlMinutes: 60 }
    );
    const tok2Res = await request(
      { hostname: '127.0.0.1', port: TEST_PORT, path: `/api/academic/workstations/${ws2.body.data.id}/enrollment-token`, method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } },
      { ttlMinutes: 60 }
    );
    assert(tok1Res.status === 201 && tok2Res.status === 201, 'One-time tokens generated for both DEMO-PC-01 & DEMO-PC-02');

    // 3. Enroll both agents
    const enr1 = await request(
      { hostname: '127.0.0.1', port: TEST_PORT, path: '/api/agent/enroll', method: 'POST', headers: { 'Content-Type': 'application/json' } },
      { enrollmentToken: tok1Res.body.data.enrollmentToken, computerName: 'WIN11-LAB-A', osInfo: 'Microsoft Windows 11 Pro (10.0.26200 x64)', ipAddress: '192.168.0.111', agentVersion: '1.1.0' }
    );
    const enr2 = await request(
      { hostname: '127.0.0.1', port: TEST_PORT, path: '/api/agent/enroll', method: 'POST', headers: { 'Content-Type': 'application/json' } },
      { enrollmentToken: tok2Res.body.data.enrollmentToken, computerName: 'WIN11-LAB-B', osInfo: 'Microsoft Windows 10 Enterprise (10.0.19045 x64)', ipAddress: '192.168.0.112', agentVersion: '1.1.0' }
    );
    assert(enr1.status === 201 && enr2.status === 201, 'Both physical Windows agents enrolled with unique credentials');

    const cred1 = enr1.body.data.deviceCredential;
    const cred2 = enr2.body.data.deviceCredential;

    // 4. Both send heartbeats -> both online
    const hb1 = await request(
      { hostname: '127.0.0.1', port: TEST_PORT, path: '/api/agent/heartbeat', method: 'POST', headers: { Authorization: `Bearer ${cred1}`, 'x-workstation-id': 'DEMO-PC-01', 'Content-Type': 'application/json' } },
      { cpuPercent: 18, memoryPercent: 52, agentVersion: '1.1.0', ipAddress: '192.168.0.111' }
    );
    const hb2 = await request(
      { hostname: '127.0.0.1', port: TEST_PORT, path: '/api/agent/heartbeat', method: 'POST', headers: { Authorization: `Bearer ${cred2}`, 'x-workstation-id': 'DEMO-PC-02', 'Content-Type': 'application/json' } },
      { cpuPercent: 14, memoryPercent: 48, agentVersion: '1.1.0', ipAddress: '192.168.0.112' }
    );
    assert(hb1.status === 200 && hb2.status === 200, 'Heartbeats succeeded for both DEMO-PC-01 and DEMO-PC-02');

    // 5. Chrome Started on PC 1, Notepad Started on PC 2
    const ev1 = await request(
      { hostname: '127.0.0.1', port: TEST_PORT, path: '/api/agent/telemetry', method: 'POST', headers: { Authorization: `Bearer ${cred1}`, 'x-workstation-id': 'DEMO-PC-01', 'Content-Type': 'application/json' } },
      { events: [{ eventType: 'PROCESS_STARTED', processName: 'chrome.exe', label: 'Chrome Started', timestamp: new Date().toISOString() }] }
    );
    const ev2 = await request(
      { hostname: '127.0.0.1', port: TEST_PORT, path: '/api/agent/telemetry', method: 'POST', headers: { Authorization: `Bearer ${cred2}`, 'x-workstation-id': 'DEMO-PC-02', 'Content-Type': 'application/json' } },
      { events: [{ eventType: 'PROCESS_STARTED', processName: 'notepad.exe', label: 'Notepad Started', timestamp: new Date().toISOString() }] }
    );
    assert(ev1.status === 201 && ev1.body.data.alertGenerated === false, 'Chrome Started recorded cleanly on DEMO-PC-01 (no false breach alert)');
    assert(ev2.status === 201 && ev2.body.data.alertGenerated === false, 'Notepad Started recorded cleanly on DEMO-PC-02 (no false breach alert)');

    // 6. Stop agent gracefully on DEMO-PC-02 -> Agent Disconnected + Offline
    const disc2 = await request(
      { hostname: '127.0.0.1', port: TEST_PORT, path: '/api/agent/disconnect', method: 'POST', headers: { Authorization: `Bearer ${cred2}`, 'x-workstation-id': 'DEMO-PC-02', 'Content-Type': 'application/json' } },
      {}
    );
    assert(disc2.status === 200 && disc2.body.data.connectionStatus === 'offline', 'Stopping agent on DEMO-PC-02 updates status to Offline');

    // Verify existing grid API (/api/academic/lab-systems) includes both real PCs + actual events alongside all 30 lab PCs
    const gridRes = await request({
      hostname: '127.0.0.1', port: TEST_PORT, path: '/api/academic/lab-systems', method: 'GET',
      headers: { Authorization: `Bearer ${token}` }
    });
    const list = gridRes.body?.data || [];
    const pc1 = list.find(s => s.system_id === 'DEMO-PC-01');
    const pc2 = list.find(s => s.system_id === 'DEMO-PC-02');
    assert(list.length >= 32, `Existing grid preserved (${list.length} total cards = 30 lab PCs + 2 Demo PCs)`);
    assert(pc1 && pc1.connection_status === 'online' && pc1.latestEvent?.label === 'Chrome Started', 'DEMO-PC-01 shows ONLINE & Chrome Started in grid');
    assert(pc2 && pc2.connection_status === 'offline' && pc2.latestEvent?.label === 'Agent Disconnected', 'DEMO-PC-02 shows OFFLINE & Agent Disconnected in grid');

    // 7. Revoke DEMO-PC-01 registration -> blocks further heartbeats
    const rev1 = await request(
      { hostname: '127.0.0.1', port: TEST_PORT, path: `/api/academic/workstations/${pc1.id}/revoke`, method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } },
      { reason: 'End of live verification' }
    );
    assert(rev1.status === 200 && rev1.body.data.approvalStatus === 'revoked', 'Revoke registration succeeded for DEMO-PC-01');

    const blockedHb = await request(
      { hostname: '127.0.0.1', port: TEST_PORT, path: '/api/agent/heartbeat', method: 'POST', headers: { Authorization: `Bearer ${cred1}`, 'x-workstation-id': 'DEMO-PC-01', 'Content-Type': 'application/json' } },
      { cpuPercent: 10, memoryPercent: 40 }
    );
    assert(blockedHb.status === 401 || blockedHb.status === 403, `Revoked Demo PC rejected cleanly (HTTP ${blockedHb.status})`);

    // Cleanup test demo PCs so grid stays clean for user's live demo
    await db('lab_systems').whereIn('system_id', ['DEMO-PC-01', 'DEMO-PC-02']).del();
  } catch (err) {
    console.error('Two-PC E2E Exception:', err);
    failed += 1;
  } finally {
    if (serverInstance) serverInstance.close();
  }

  console.log('==================================================================');
  console.log(`TWO-DEMO-PC TEST SUMMARY: ${passed} Passed, ${failed} Failed`);
  console.log('==================================================================');
  process.exit(failed > 0 ? 1 : 0);
}

runTests();
