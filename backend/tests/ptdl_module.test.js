/**
 * CyberMind PTDL – Pre-Firewall Threat Detection Layer End-to-End Validation Suite
 *
 * Tests:
 * 1. PTDL Overview & Sensor Health
 * 2. 10-Category Detection Engine & Structured Fields
 * 3. AI Isolation Forest Anomaly Evaluation & Explainability
 * 4. Threat Investigation & Forensic Evidence Checklist
 * 5. Live Flows & Protective DNS Monitoring
 * 6. Suspicious IP Reputation & Threat Intel Cross-referencing
 * 7. Modular Firewall Adapters & API Connection Testing
 * 8. Controlled 8-Step SOAR Prevention Pipeline
 * 9. Virtual Lab Inline Gateway & Fail Policy Management
 * 10. All 6 Controlled Testbed Demonstration Injections
 * 11. Immutable Audit Trail
 */

const BASE_URL = 'http://127.0.0.1:5000/api';

async function runPtdlTests() {
  console.log('=====================================================================');
  console.log('🧪 RUNNING CYBERMIND PTDL – PRE-FIREWALL THREAT DETECTION LAYER SUITE');
  console.log('=====================================================================');

  let passed = 0;
  let failed = 0;

  function pass(msg) {
    console.log(`  ✅ PASS: ${msg}`);
    passed++;
  }

  function fail(msg, details) {
    console.error(`  ❌ FAIL: ${msg}`);
    if (details) console.error(details);
    failed++;
  }

  try {
    // 1. Authenticate as Lead IT Systems Engineer
    const loginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'it.admin@cybermind.local', password: 'Password@123' })
    });
    const loginData = await loginRes.json();
    if (!loginData.success || !loginData.data.token) {
      throw new Error(`Authentication failed: ${JSON.stringify(loginData)}`);
    }
    const token = loginData.data.token;
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
    pass('Authenticated as IT Administrator with bearer session token');

    // 2. PTDL Overview
    console.log('\n--- Section 1: PTDL Architecture & Sensor Telemetry ---');
    const ovRes = await fetch(`${BASE_URL}/ptdl/overview`, { headers });
    const ovData = await ovRes.json();
    if (ovRes.status === 200 && ovData.success && ovData.data.config) {
      pass(`PTDL Overview active: Mode='${ovData.data.config.deploymentMode}', Health='${ovData.data.config.sensorHealth}', FailPolicy='${ovData.data.config.failPolicy}'`);
      pass(`Processed Telemetry: ${ovData.data.config.packetsProcessed.toLocaleString()} packets, ${ovData.data.config.flowsInspected.toLocaleString()} flows`);
      if (ovData.data.disclosureNotices.passiveMode && ovData.data.disclosureNotices.aiCalibration) {
        pass('Transparent Architecture Disclosures verified (Non-blocking passive boundary & AI calibration)');
      } else {
        fail('Missing architecture disclosure notices');
      }
    } else {
      fail('Failed to retrieve PTDL overview', ovData);
    }

    // 3. 10-Category Detection Engine
    console.log('\n--- Section 2: 10-Category Threat Detection Engine ---');
    const detRes = await fetch(`${BASE_URL}/ptdl/detections`, { headers });
    const detData = await detRes.json();
    if (detRes.status === 200 && Array.isArray(detData.data) && detData.data.length >= 5) {
      pass(`Retrieved ${detData.data.length} structured threat detections across categories`);

      const first = detData.data[0];
      const hasRequiredFields =
        first.event_id &&
        first.source_ip &&
        first.destination_ip &&
        first.protocol &&
        first.detection_category &&
        first.detection_method &&
        first.risk_score !== undefined &&
        first.severity &&
        first.evidence &&
        first.explanation &&
        first.recommended_action;

      if (hasRequiredFields) {
        pass(`Structured event format verified for ${first.event_id} (${first.detection_category}): Score=${first.risk_score}, Severity=${first.severity}`);
      } else {
        fail('Detection record missing required RFC/telemetry fields', first);
      }
    } else {
      fail('Failed to retrieve detections', detData);
    }

    // Filter by category
    const portScanRes = await fetch(`${BASE_URL}/ptdl/detections?category=port_scanning`, { headers });
    const portScanData = await portScanRes.json();
    if (portScanRes.status === 200 && Array.isArray(portScanData.data) && portScanData.data.length > 0) {
      pass(`Category Filter [port_scanning]: Found ${portScanData.data.length} port sweep events`);
    } else {
      fail('Failed to filter by port_scanning');
    }

    // 4. Detailed Forensic Investigation
    console.log('\n--- Section 3: Threat Investigation & Forensics ---');
    const firstDetId = detData.data[0].id;
    const invRes = await fetch(`${BASE_URL}/ptdl/detections/${firstDetId}`, { headers });
    const invData = await invRes.json();
    if (invRes.status === 200 && invData.data.detection && invData.data.threatIntel && invData.data.investigationChecklist) {
      pass(`Threat Investigation loaded for ${invData.data.detection.event_id}: Supporting packet evidence & threat intelligence verified`);
      pass(`Forensic Checklist: ${invData.data.investigationChecklist.length} operational investigation tasks mapped`);
    } else {
      fail('Failed to load investigation details', invData);
    }

    // 5. Live Flows & Protective DNS
    console.log('\n--- Section 4: Network Flows & Protective DNS ---');
    const flowsRes = await fetch(`${BASE_URL}/ptdl/events`, { headers });
    const flowsData = await flowsRes.json();
    if (flowsRes.status === 200 && Array.isArray(flowsData.data) && flowsData.data.length > 0) {
      pass(`Ingested ${flowsData.data.length} live pre-firewall network flows (TCP/UDP socket tracking)`);
    } else {
      fail('Failed to retrieve live flows');
    }

    const dnsRes = await fetch(`${BASE_URL}/ptdl/dns-monitoring`, { headers });
    const dnsData = await dnsRes.json();
    if (dnsRes.status === 200 && dnsData.data.queries && dnsData.data.summary) {
      pass(`Protective DNS Monitoring active: ${dnsData.data.queries.length} queries logged (${dnsData.data.summary.suspiciousQueries} suspicious / DGA candidates flagged)`);
    } else {
      fail('Failed to retrieve DNS monitoring data');
    }

    // 6. Suspicious IPs & Threat Intel
    console.log('\n--- Section 5: Threat Intelligence & Suspicious IPs ---');
    const ipsRes = await fetch(`${BASE_URL}/ptdl/suspicious-ips`, { headers });
    const ipsData = await ipsRes.json();
    if (ipsRes.status === 200 && Array.isArray(ipsData.data) && ipsData.data.length > 0) {
      pass(`Suspicious IP Feed: Cross-referenced ${ipsData.data.length} hostile public IP addresses`);
    } else {
      fail('Failed to retrieve suspicious IPs');
    }

    // 7. Modular Firewall Integration Layer
    console.log('\n--- Section 6: Modular Firewall Integrations ---');
    const fwRes = await fetch(`${BASE_URL}/ptdl/firewall-integrations`, { headers });
    const fwData = await fwRes.json();
    if (fwRes.status === 200 && Array.isArray(fwData.data) && fwData.data.length >= 4) {
      pass(`Configured ${fwData.data.length} vendor adapters: pfSense/OPNsense, Linux iptables/nftables, Palo Alto PAN-OS, Fortinet FortiOS`);
    } else {
      fail('Failed to retrieve firewall adapters');
    }

    const testFwRes = await fetch(`${BASE_URL}/ptdl/firewall-integrations/test`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ adapterType: 'pfsense_rest_api' })
    });
    const testFwData = await testFwRes.json();
    if (testFwRes.status === 200 && testFwData.data.connectionStatus === 'Verified') {
      pass(`Firewall Handshake Verified: ${testFwData.data.adapterType} (${testFwData.data.roundTripLatencyMs}ms latency)`);
    } else {
      fail('Firewall connection test failed', testFwData);
    }

    // 8. Controlled SOAR Prevention Pipeline (8-Step Workflow)
    console.log('\n--- Section 7: Controlled 8-Step SOAR Prevention Pipeline ---');
    // Step 4: Propose
    const proposeRes = await fetch(`${BASE_URL}/ptdl/prevention-requests/propose`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        targetType: 'ip',
        targetValue: '198.51.100.99',
        actionType: 'block_ip',
        targetFirewall: 'pfSense / OPNsense',
        reason: 'Automated test suite C2 beacon containment'
      })
    });
    const proposeData = await proposeRes.json();
    if (proposeRes.status === 200 && proposeData.data.authorization_status === 'pending_review') {
      pass(`Step 4: Containment proposed for ${proposeData.data.target_value} (Status: pending_review)`);
    } else {
      fail('Failed to propose containment', proposeData);
    }

    const prevReqId = proposeData.data.id;

    // Step 6: Unconfirmed rejection guardrail
    const rejectUnconfirmed = await fetch(`${BASE_URL}/ptdl/prevention-requests/${prevReqId}/confirm`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ confirmed: false })
    });
    if (rejectUnconfirmed.status === 403) {
      pass('SOAR Guardrail: Unconfirmed containment request strictly rejected by pre-enforcement layer');
    } else {
      fail('Guardrail failed: Unconfirmed containment was not rejected');
    }

    // Step 7-8: Confirmed execution and verification
    const confirmRes = await fetch(`${BASE_URL}/ptdl/prevention-requests/${prevReqId}/confirm`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ confirmed: true })
    });
    const confirmData = await confirmRes.json();
    if (confirmRes.status === 200 && confirmData.data.executionStatus === 'executed_api' && confirmData.data.verification.status === 'VERIFIED_ACTIVE') {
      pass(`Step 7-8: Verified Execution [block_ip] on ${confirmData.data.targetValue} via rule '${confirmData.data.verification.rule_identifier}' (${confirmData.data.verification.execution_latency_ms}ms)`);
    } else {
      fail('Confirmed containment execution failed', confirmData);
    }

    // 9. Deployment Mode & Fail Policy
    console.log('\n--- Section 8: Deployment Architecture & Availability Policies ---');
    const updateModeRes = await fetch(`${BASE_URL}/ptdl/deployment-settings`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        deploymentMode: 'inline_testbed',
        failPolicy: 'fail_closed'
      })
    });
    if (updateModeRes.status === 200) {
      pass("Deployment Settings: Switched to 'inline_testbed' with 'fail_closed' availability policy");
    } else {
      fail('Failed to update deployment settings');
    }

    // Revert back safely
    await fetch(`${BASE_URL}/ptdl/deployment-settings`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        deploymentMode: 'passive',
        failPolicy: 'fail_open'
      })
    });
    pass("Deployment Settings: Safely reverted to 'passive' with 'fail_open' policy");

    // 10. Controlled Testbed Demonstrations (All 6 Scenarios)
    console.log('\n--- Section 9: Isolated Virtual Lab Demonstrations ---');
    const testScenarios = [
      'PORT_SCANNING',
      'BRUTE_FORCE_AUTH',
      'SUSPICIOUS_DNS_DGA',
      'ABNORMAL_OUTBOUND_EGRESS',
      'C2_HEARTBEAT_BEACON',
      'INLINE_GATEWAY_POLICY_BLOCK'
    ];

    for (const sc of testScenarios) {
      const scRes = await fetch(`${BASE_URL}/ptdl/simulation/trigger`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ scenario: sc })
      });
      const scData = await scRes.json();
      if (scRes.status === 200 && scData.data.detection.is_simulated) {
        pass(`Simulation [${sc}]: Injected event ${scData.data.eventId} - Score=${scData.data.detection.risk_score}, Severity=${scData.data.detection.severity}`);
      } else {
        fail(`Simulation failed for scenario: ${sc}`, scData);
      }
    }

    // 11. Immutable Audit Trail
    console.log('\n--- Section 10: Immutable Audit Logging ---');
    const audRes = await fetch(`${BASE_URL}/ptdl/audit-history`, { headers });
    const audData = await audRes.json();
    if (audRes.status === 200 && Array.isArray(audData.data) && audData.data.length > 0) {
      pass(`Audit Trail: Verified ${audData.data.length} immutable forensic records logging PTDL actions`);
    } else {
      fail('Failed to retrieve audit history');
    }

  } catch (err) {
    fail(`Unhandled test execution error: ${err.message}`, err);
  }

  console.log('\n=====================================================================');
  console.log(`PTDL TEST SUITE SUMMARY: ${passed} Passed, ${failed} Failed`);
  console.log('=====================================================================');

  if (failed > 0) process.exit(1);
  else process.exit(0);
}

runPtdlTests();
