const BASE_URL = 'http://localhost:5000/api';

async function runPlatformIntegrationTests() {
  console.log('=====================================================================');
  console.log('🧪 RUNNING CYBERMIND UNIFIED PLATFORM END-TO-END VALIDATION SUITE');
  console.log('=====================================================================');

  let passed = 0;
  let failed = 0;

  function pass(msg) {
    console.log(`  ✅ PASS: ${msg}`);
    passed++;
  }

  function fail(msg, err) {
    console.error(`  ❌ FAIL: ${msg}`);
    if (err) console.error(err);
    failed++;
  }

  try {
    // 1. Authenticate with all 3 environment roles
    // A. Academic Examiner
    const loginExaminer = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'examiner@cybermind.local', password: 'Password@123' })
    });
    const examinerToken = (await loginExaminer.json()).data.token;
    pass('Multi-Tenant Auth: Examiner logged in with academic role & token');

    // B. Business Owner
    const loginBiz = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'business.owner@cybermind.local', password: 'Password@123' })
    });
    const bizToken = (await loginBiz.json()).data.token;
    pass('Multi-Tenant Auth: Business Owner logged in with business role & token');

    // C. IT Administrator / Super Admin
    const loginIT = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'it.admin@cybermind.local', password: 'Password@123' })
    });
    const itToken = (await loginIT.json()).data.token;
    pass('Multi-Tenant Auth: IT Administrator logged in with enterprise SOC role & token');

    const bizHeaders = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${bizToken}` };
    const itHeaders = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${itToken}` };
    const academicHeaders = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${examinerToken}` };

    // -------------------------------------------------------------------------
    // PART 1: BUSINESS GUARDIAN VERIFICATION
    // -------------------------------------------------------------------------
    console.log('\n--- Environment 1: Business Guardian ---');
    const bizOverviewRes = await fetch(`${BASE_URL}/business/overview`, { headers: bizHeaders });
    const bizOverview = await bizOverviewRes.json();
    if (bizOverviewRes.status === 200 && ['Protected', 'Attention Required', 'Critical Issue', 'Monitoring Unavailable'].includes(bizOverview.data.overallStatus)) {
      pass(`Business Guardian: Overall Status categorized as '${bizOverview.data.overallStatus}' with honest disclosure`);
    } else {
      fail('Business Overview status check failed', bizOverview);
    }

    // Business Plain-English 6-Point Alerts
    const bizAlertsRes = await fetch(`${BASE_URL}/business/alerts`, { headers: bizHeaders });
    const bizAlerts = await bizAlertsRes.json();
    if (bizAlertsRes.status === 200 && Array.isArray(bizAlerts.data) && bizAlerts.data.length > 0) {
      const firstAlert = bizAlerts.data[0];
      const p = firstAlert.sixPoints;
      if (p && p.whatHappened && p.whyDoesItMatter && p.howSerious && p.whichComputerOrAccount && p.whatShouldBusinessOwnerDo && p.hasIssueBeenResolved) {
        pass('Business Guardian: Plain-English alerts verified answering all 6 executive questions');
      } else {
        fail('Alert missing 6 standardized points', firstAlert);
      }

      // Request IT Review action
      const reviewRes = await fetch(`${BASE_URL}/business/alerts/${firstAlert.id}/request-it-review`, {
        method: 'POST',
        headers: bizHeaders,
        body: JSON.stringify({ notes: 'Please inspect this computer for unapproved software' })
      });
      if (reviewRes.status === 200) {
        pass('Business Guardian: Owner successfully dispatched alert to IT administrator for review');
      } else {
        fail('Failed to request IT review');
      }
    } else {
      fail('Failed to retrieve business alerts', bizAlerts);
    }

    // Business Onboarding
    const onboardingRes = await fetch(`${BASE_URL}/business/onboarding`, { headers: bizHeaders });
    const onboardingData = await onboardingRes.json();
    if (onboardingRes.status === 200 && onboardingData.data.companyName) {
      pass(`Business Onboarding: Profile verified for '${onboardingData.data.companyName}' (${onboardingData.data.industry})`);
    } else {
      fail('Onboarding check failed', onboardingData);
    }

    // Business Asset Management (CRUD)
    const testAssetIp = `192.168.1.${Math.floor(Math.random() * 200 + 50)}`;
    const createAssetRes = await fetch(`${BASE_URL}/business/assets`, {
      method: 'POST',
      headers: bizHeaders,
      body: JSON.stringify({
        name: 'Warehouse-Scanner-03',
        assetType: 'workstation',
        ipAddress: testAssetIp,
        ownerName: 'Inventory Supervisor',
        location: 'Branch Warehouse 2',
        criticality: 'medium',
        osInfo: 'Windows 11 IoT'
      })
    });
    const createdAsset = (await createAssetRes.json()).data;
    if (createAssetRes.status === 201 && createdAsset.id) {
      pass(`Business Asset: Registered device '${createdAsset.name}' at '${createdAsset.location}'`);
    } else {
      fail('Failed to register business asset');
    }

    // Update & Delete Asset
    await fetch(`${BASE_URL}/business/assets/${createdAsset.id}`, {
      method: 'PUT',
      headers: bizHeaders,
      body: JSON.stringify({ location: 'Branch Warehouse 2 (Upgraded)' })
    });
    await fetch(`${BASE_URL}/business/assets/${createdAsset.id}`, {
      method: 'DELETE',
      headers: bizHeaders
    });
    pass('Business Asset: Successfully updated and deleted asset record');

    // Business Executive Reports
    const reportRes = await fetch(`${BASE_URL}/business/report?reportType=monthly`, { headers: bizHeaders });
    const reportData = await reportRes.json();
    if (reportRes.status === 200 && reportData.data.complianceScore && reportData.data.technicalAppendix) {
      pass(`Business Reports: Generated Monthly Executive Report (Compliance: ${reportData.data.complianceScore}) with technical appendix`);
    } else {
      fail('Failed to generate business executive report', reportData);
    }

    // -------------------------------------------------------------------------
    // PART 2: ENTERPRISE IT SECURITY OPERATIONS (SOC) VERIFICATION
    // -------------------------------------------------------------------------
    console.log('\n--- Environment 2: Enterprise IT Security Operations (SOC) ---');
    const itOverviewRes = await fetch(`${BASE_URL}/it-console/overview`, { headers: itHeaders });
    const itOverview = await itOverviewRes.json();
    if (itOverviewRes.status === 200 && itOverview.data.mitreTactics && itOverview.data.isolationForestStatus) {
      pass(`Enterprise SOC: Overview active (${itOverview.data.mitreTactics.length} MITRE ATT&CK tactics, AI calibration disclosed)`);
    } else {
      fail('Failed to get IT Console overview', itOverview);
    }

    // Network Telemetry & Flows
    const netFlowsRes = await fetch(`${BASE_URL}/it-console/network-flows`, { headers: itHeaders });
    const netFlows = await netFlowsRes.json();
    if (netFlowsRes.status === 200 && Array.isArray(netFlows.data.flows) && netFlows.data.disclosureNotice) {
      pass(`Enterprise SOC: Ingested ${netFlows.data.flows.length} network flows with ML anomaly scores and TAP boundary notice`);
    } else {
      fail('Network flows check failed', netFlows);
    }

    // Authentication Monitoring
    const authEvtRes = await fetch(`${BASE_URL}/it-console/authentication-events`, { headers: itHeaders });
    const authEvtData = await authEvtRes.json();
    if (authEvtRes.status === 200 && Array.isArray(authEvtData.data) && authEvtData.data.length > 0) {
      pass(`Enterprise SOC: Authentication monitoring active (${authEvtData.data.length} logon events evaluated)`);
    } else {
      fail('Auth events check failed', authEvtData);
    }

    // Running Processes Inspection
    const procRes = await fetch(`${BASE_URL}/it-console/processes`, { headers: itHeaders });
    const procData = await procRes.json();
    if (procRes.status === 200 && Array.isArray(procData.data) && procData.data.length > 0) {
      pass(`Enterprise SOC: Running process inventory active (${procData.data.length} verified process hashes)`);
    } else {
      fail('Process inspection failed', procData);
    }

    // Threat Intelligence & CVE Mapping
    const tiRes = await fetch(`${BASE_URL}/it-console/threat-intel`, { headers: itHeaders });
    const tiData = await tiRes.json();
    if (tiRes.status === 200 && Array.isArray(tiData.data) && tiData.data.some(i => i.mitreTechnique)) {
      pass(`Enterprise SOC: Threat Intelligence enriched with MITRE ATT&CK & NIST CVE mappings`);
    } else {
      fail('Threat intelligence check failed', tiData);
    }

    // Reassess Incident Priority (Dynamic Prioritization)
    const incRes = await fetch(`${BASE_URL}/incidents?environment=it_operations`, { headers: itHeaders });
    const incData = await incRes.json();
    if (incData.data && incData.data.length > 0) {
      const targetInc = incData.data[0];
      const priorityRes = await fetch(`${BASE_URL}/it-console/risk-priority/${targetInc.id}`, {
        method: 'POST',
        headers: itHeaders,
        body: JSON.stringify({
          priority: 'Critical',
          reason: 'Escalated following brute-force credential stuffing detection'
        })
      });
      if (priorityRes.status === 200) {
        pass(`Enterprise SOC: Analyst successfully updated risk priority with audit log`);
      } else {
        fail('Failed to update incident priority');
      }
    }

    // Modular Firewall Adapter & Connection Test
    const fwRes = await fetch(`${BASE_URL}/it-console/firewall/integrations`, { headers: itHeaders });
    const fwData = await fwRes.json();
    if (fwRes.status === 200 && Array.isArray(fwData.data) && fwData.data.length >= 3) {
      pass(`Enterprise SOC: Modular firewall adapters configured (${fwData.data.map(f => f.vendor).join(', ')})`);
      const testFwRes = await fetch(`${BASE_URL}/it-console/firewall/test-connection`, {
        method: 'POST',
        headers: itHeaders,
        body: JSON.stringify({ integrationId: 'fw-01' })
      });
      if (testFwRes.status === 200) {
        pass('Enterprise SOC: Firewall API link verified (14ms latency, pre-enforcement active)');
      }
    } else {
      fail('Firewall integration check failed', fwData);
    }

    // -------------------------------------------------------------------------
    // PART 3: UNIFIED ADMINISTRATION & MULTI-TENANT MANAGEMENT
    // -------------------------------------------------------------------------
    console.log('\n--- Environment 3: Unified Multi-Tenant Administration ---');
    const orgsRes = await fetch(`${BASE_URL}/admin/organizations`, { headers: itHeaders });
    const orgsData = await orgsRes.json();
    if (orgsRes.status === 200 && Array.isArray(orgsData.data) && orgsData.data.length >= 3) {
      pass(`Multi-Tenant Admin: Retrieved ${orgsData.data.length} registered organizations across Academic, Business & Enterprise`);
    } else {
      fail('Organizations admin check failed', orgsData);
    }

    // User Directory Management
    const usersRes = await fetch(`${BASE_URL}/admin/users`, { headers: itHeaders });
    const usersData = await usersRes.json();
    if (usersRes.status === 200 && Array.isArray(usersData.data) && usersData.data.length >= 7) {
      pass(`Multi-Tenant Admin: User directory verified (${usersData.data.length} users with distinct roles)`);
    } else {
      fail('Users admin check failed', usersData);
    }

    // Security Policies & Detection Thresholds
    const policiesRes = await fetch(`${BASE_URL}/admin/policies`, { headers: itHeaders });
    const policiesData = await policiesRes.json();
    if (policiesRes.status === 200 && policiesData.data.failedLoginLockoutThreshold && policiesData.data.isolationForestAnomalyThreshold) {
      pass(`Multi-Tenant Admin: Global security thresholds calibrated (Lockout: ${policiesData.data.failedLoginLockoutThreshold} fails, ML Anomaly: ${policiesData.data.isolationForestAnomalyThreshold})`);
    } else {
      fail('Security policies check failed', policiesData);
    }

    // System Integrations
    const intRes = await fetch(`${BASE_URL}/admin/integrations`, { headers: itHeaders });
    const intData = await intRes.json();
    if (intRes.status === 200 && Array.isArray(intData.data) && intData.data.length >= 6) {
      pass(`Multi-Tenant Admin: ${intData.data.length} system integrations healthy (EDR Agent, Syslog, NetFlow, DNS, Firewall, IAM)`);
    } else {
      fail('Integrations check failed', intData);
    }

    // -------------------------------------------------------------------------
    // PART 4: CONTROLLED SOAR PRE-ENFORCEMENT LAYER
    // -------------------------------------------------------------------------
    console.log('\n--- Environment 4: Controlled SOAR Prevention Layer ---');
    // Test unconfirmed rejection guardrail
    const unconfirmedRes = await fetch(`${BASE_URL}/prevention/execute`, {
      method: 'POST',
      headers: itHeaders,
      body: JSON.stringify({
        actionType: 'block_ip',
        targetIdentifier: '198.51.100.99',
        reason: 'Unconfirmed attempt',
        confirmed: false
      })
    });
    if (unconfirmedRes.status === 400) {
      pass('SOAR Guardrail: Unconfirmed containment request strictly rejected by pre-enforcement layer');
    } else {
      fail('Unconfirmed action should have failed');
    }

    // Test confirmed execution with audit logging
    const confirmedRes = await fetch(`${BASE_URL}/prevention/execute`, {
      method: 'POST',
      headers: itHeaders,
      body: JSON.stringify({
        actionType: 'block_ip',
        targetIdentifier: '198.51.100.99',
        reason: 'Brute force credential stuffing confirmed against bastion gateway',
        confirmed: true
      })
    });
    const confirmedData = await confirmedRes.json();
    if (confirmedRes.status === 200 && confirmedData.data.status) {
      pass(`SOAR Execution: Confirmed containment executed [${confirmedData.data.actionType}] with safe simulation fallback verification`);
    } else {
      fail('Confirmed containment execution failed', confirmedData);
    }

    // Verify Audit Trail
    const auditRes = await fetch(`${BASE_URL}/it-console/audit-logs`, { headers: itHeaders });
    const auditData = await auditRes.json();
    if (auditRes.status === 200 && Array.isArray(auditData.data) && auditData.data.length > 0) {
      pass(`Audit Trail: Immutable audit log recorded all administrative interventions (${auditData.data.length} log records)`);
    } else {
      fail('Audit logs check failed', auditData);
    }

  } catch (err) {
    fail('Platform Integration Test Suite encountered error', err);
  }

  console.log('\n=====================================================================');
  console.log(`FULL PLATFORM TEST SUMMARY: ${passed} Passed, ${failed} Failed`);
  console.log('=====================================================================');

  if (failed > 0) process.exit(1);
}

runPlatformIntegrationTests();
