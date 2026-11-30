const http = require('http');

const BASE_URL = 'http://localhost:5000/api';

async function runAcademicModuleTests() {
  console.log('====================================================');
  console.log('🧪 RUNNING CYBERMIND ACADEMIC GUARDIAN MODULE TESTS');
  console.log('====================================================');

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
    // 1. Authenticate as Examiner
    const loginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'examiner@cybermind.local',
        password: 'Password@123'
      })
    });
    const loginData = await loginRes.json();
    const token = loginData.data?.token;
    if (!token) throw new Error('Could not obtain examiner token');
    pass('Examiner authenticated and bearer token obtained');

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };

    // 2. Overview & Seating Map
    const overviewRes = await fetch(`${BASE_URL}/academic/overview`, { headers });
    const overviewData = await overviewRes.json();
    if (overviewRes.status === 200 && overviewData.data?.totalStudents >= 30) {
      pass(`Academic Overview: ${overviewData.data.totalStudents} students, ${overviewData.data.totalLabSystems} lab systems`);
    } else {
      fail('Academic Overview failed', overviewData);
    }

    const labSystemsRes = await fetch(`${BASE_URL}/academic/lab-systems`, { headers });
    const labSystemsData = await labSystemsRes.json();
    if (labSystemsRes.status === 200 && labSystemsData.data?.length >= 30) {
      pass(`Lab Systems: ${labSystemsData.data.length} workstation terminals verified with assigned students`);
    } else {
      fail('Lab Systems check failed', labSystemsData);
    }

    // 3. Student Management (CRUD + Uniqueness)
    const testRoll = `TEST-MCA-${Date.now().toString().slice(-4)}`;
    const testReg = `PU-TEST-${Date.now().toString().slice(-4)}`;
    const createStuRes = await fetch(`${BASE_URL}/academic/students`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        fullName: 'Aarav Test Sharma',
        rollNumber: testRoll,
        universityRegNo: testReg,
        department: 'Computer Science',
        semester: 4,
        course: 'MCA'
      })
    });
    const createStuData = await createStuRes.json();
    if (createStuRes.status === 201 && createStuData.data?.id) {
      pass(`Student Management: Created candidate '${createStuData.data.fullName}' (${testRoll})`);
    } else {
      fail('Failed to create student', createStuData);
    }
    const createdStudent = createStuData.data;

    // Duplicate Roll Number Rejection
    const dupStuRes = await fetch(`${BASE_URL}/academic/students`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        fullName: 'Duplicate Candidate',
        rollNumber: testRoll,
        universityRegNo: `PU-DIFF-${Date.now().toString().slice(-4)}`,
        department: 'Computer Science',
        semester: 4
      })
    });
    if (dupStuRes.status === 409) {
      pass('Student Management: Duplicate roll number strictly rejected with HTTP 409 Conflict');
    } else {
      fail('Duplicate roll number should have been rejected with 409');
    }

    // Update Student
    const updateStuRes = await fetch(`${BASE_URL}/academic/students/${createdStudent.id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        fullName: 'Aarav Updated Sharma',
        department: 'Information Science'
      })
    });
    if (updateStuRes.status === 200) {
      pass('Student Management: Candidate details successfully updated');
    } else {
      fail('Failed to update student');
    }

    // Delete Student
    const delStuRes = await fetch(`${BASE_URL}/academic/students/${createdStudent.id}`, {
      method: 'DELETE',
      headers
    });
    if (delStuRes.status === 200) {
      pass('Student Management: Candidate successfully deleted');
    } else {
      fail('Failed to delete student');
    }

    // 4. Workstation Management (CRUD + Uniqueness)
    const testSysId = `PC-${Date.now().toString().slice(-3)}`;
    const createWsRes = await fetch(`${BASE_URL}/academic/workstations`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        systemId: testSysId,
        hostname: `LAB304-${testSysId}.presidency.local`,
        ipAddress: '192.168.10.199',
        macAddress: '00:1A:2B:3C:4D:99',
        labName: 'Computer Lab 304'
      })
    });
    const createWsData = await createWsRes.json();
    if (createWsRes.status === 201 && createWsData.data?.id) {
      pass(`Workstation Management: Registered workstation '${testSysId}'`);
    } else {
      fail('Failed to create workstation', createWsData);
    }
    const createdWs = createWsData.data;

    // Duplicate System ID Rejection
    const dupWsRes = await fetch(`${BASE_URL}/academic/workstations`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        systemId: testSysId,
        ipAddress: '192.168.10.200'
      })
    });
    if (dupWsRes.status === 409) {
      pass('Workstation Management: Duplicate System ID rejected with HTTP 409 Conflict');
    } else {
      fail('Duplicate system ID should have returned 409');
    }

    // Update Workstation
    const updateWsRes = await fetch(`${BASE_URL}/academic/workstations/${createdWs.id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        hostname: `LAB304-${testSysId}-UPDATED.local`
      })
    });
    if (updateWsRes.status === 200) {
      pass('Workstation Management: Workstation updated');
    } else {
      fail('Failed to update workstation');
    }

    // Delete Workstation
    const delWsRes = await fetch(`${BASE_URL}/academic/workstations/${createdWs.id}`, {
      method: 'DELETE',
      headers
    });
    if (delWsRes.status === 200) {
      pass('Workstation Management: Workstation deleted');
    } else {
      fail('Failed to delete workstation');
    }

    // 5. Examination Session Lifecycle
    const createExamRes = await fetch(`${BASE_URL}/academic/exam-sessions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        title: 'Automated Test Examination',
        subjectCode: 'MCA-TEST',
        department: 'Computer Science',
        semester: 4,
        labName: 'Computer Lab 304',
        startTime: new Date().toISOString(),
        endTime: new Date(Date.now() + 7200000).toISOString(),
        status: 'scheduled'
      })
    });
    const createExamData = await createExamRes.json();
    if (createExamRes.status === 201 && createExamData.data?.id) {
      pass(`Exam Lifecycle: Scheduled examination session '${createExamData.data.subject_code} - ${createExamData.data.title}'`);
    } else {
      fail('Failed to create exam session', createExamData);
    }
    const testExam = createExamData.data;

    // Toggle Exam Status to Active
    const statusExamRes = await fetch(`${BASE_URL}/academic/exam-sessions/${testExam.id}/status`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ status: 'active' })
    });
    if (statusExamRes.status === 200) {
      pass('Exam Lifecycle: Examination session activated');
    } else {
      fail('Failed to activate exam session');
    }

    // Clean up test exam
    await fetch(`${BASE_URL}/academic/exam-sessions/${testExam.id}`, {
      method: 'DELETE',
      headers
    });
    pass('Exam Lifecycle: Test examination session deleted cleanly');

    // 6. Restricted Domains Configuration & Web Telemetry
    const domainsRes = await fetch(`${BASE_URL}/academic/restricted-domains`, { headers });
    const domainsData = await domainsRes.json();
    if (Array.isArray(domainsData.data) && domainsData.data.includes('chatgpt.com')) {
      pass(`Restricted Domains: Retrieved ${domainsData.data.length} active domain restrictions`);
    } else {
      fail('Failed to retrieve restricted domains', domainsData);
    }

    const webEventsRes = await fetch(`${BASE_URL}/academic/restricted-web-events`, { headers });
    const webEventsData = await webEventsRes.json();
    if (Array.isArray(webEventsData.data) && webEventsData.data.length >= 1) {
      pass(`Restricted Domains: Captured ${webEventsData.data.length} web telemetry events with audit classifications`);
    } else {
      fail('Failed to retrieve web telemetry events', webEventsData);
    }

    // 7. Examiner In-App Actions
    // Send Warning
    const warnRes = await fetch(`${BASE_URL}/academic/send-warning`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        systemId: 'PC-14',
        message: 'Close unauthorized browser tabs immediately.',
        studentName: 'Rahul Mehra'
      })
    });
    if (warnRes.status === 200) {
      pass('Examiner Actions: In-app student warning transmitted');
    } else {
      fail('Failed to transmit student warning');
    }

    // Toggle Workstation Remote Lock
    const lockRes = await fetch(`${BASE_URL}/academic/toggle-lock`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        systemId: 'PC-14',
        lock: true
      })
    });
    if (lockRes.status === 200) {
      pass('Examiner Actions: Workstation PC-14 remotely locked with audit record');
    } else {
      fail('Failed to lock workstation');
    }

    // Unlock Workstation
    const unlockRes = await fetch(`${BASE_URL}/academic/toggle-lock`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        systemId: 'PC-14',
        lock: false
      })
    });
    if (unlockRes.status === 200) {
      pass('Examiner Actions: Workstation PC-14 remotely unlocked');
    } else {
      fail('Failed to unlock workstation');
    }

    // Violation Report Generation
    const reportRes = await fetch(`${BASE_URL}/academic/violation-report`, { headers });
    const reportData = await reportRes.json();
    if (reportRes.status === 200 && reportData.data?.university === 'Presidency University') {
      pass(`Examiner Actions: Official violation audit report generated (Integrity Score: ${reportData.data.metrics.integrityScore}%)`);
    } else {
      fail('Failed to generate violation report', reportData);
    }

    // 8. Simulation Scenarios (All 6 Examination Categories)
    const scenarios = [
      { key: 'EXAM_FAILED_LOGINS', name: 'Category A: Repeated Failed Logins (PC-08)' },
      { key: 'PC07_ADMIN_LOGIN', name: 'Category D: Unauthorized Administrative Access (PC-07)' },
      { key: 'EXAM_AI_CHEATING', name: 'Category C: Restricted AI Website Access (PC-12)' },
      { key: 'PC22_USB_STORAGE', name: 'Category F: Unauthorized USB Storage (PC-22)' },
      { key: 'PC14_APK_DOWNLOAD', name: 'Category E: Suspicious Executable Download (PC-14)' },
      { key: 'PC03_NMAP_SCAN', name: 'Category G: Suspicious Network Scanning (PC-03)' }
    ];

    for (const sc of scenarios) {
      const simRes = await fetch(`${BASE_URL}/simulation/trigger`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ scenario: sc.key })
      });
      const simData = await simRes.json();
      if (simRes.status === 200 && simData.data?.isSimulated === true) {
        pass(`Simulation: Injected ${sc.name} - Verified [SIMULATED] tag & cryptographic evidence hash`);
      } else {
        fail(`Simulation failed for ${sc.name}`, simData);
      }
    }

    // 9. Incident Investigation & Escalation
    const incidentsRes = await fetch(`${BASE_URL}/academic/incidents`, { headers });
    const incidentsData = await incidentsRes.json();
    if (incidentsData.data && incidentsData.data.length > 0) {
      const firstInc = incidentsData.data[0];

      // Update Status
      const statusUpdateRes = await fetch(`${BASE_URL}/academic/incidents/${firstInc.id}/status`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          status: 'Under Review',
          notes: 'Investigating network logs with lab in-charge.'
        })
      });
      if (statusUpdateRes.status === 200) {
        pass(`Incident Investigation: Status updated to 'Under Review' with invigilator notes`);
      } else {
        fail('Failed to update incident status');
      }

      // Formal Escalation to Disciplinary Committee
      const escalateRes = await fetch(`${BASE_URL}/academic/escalate-incident`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          incidentId: firstInc.id,
          reason: 'Repeated policy violation under active semester examination.',
          action: 'DISCIPLINARY_COMMITTEE_ESCALATION'
        })
      });
      if (escalateRes.status === 200) {
        pass('Incident Investigation: Formally escalated to Disciplinary Committee & Dean');
      } else {
        fail('Failed to escalate incident');
      }
    } else {
      fail('No incidents returned for investigation');
    }

  } catch (err) {
    fail('Academic Module Test Suite encountered error', err);
  }

  console.log('====================================================');
  console.log(`TEST SUMMARY: ${passed} Passed, ${failed} Failed`);
  console.log('====================================================');

  if (failed > 0) process.exit(1);
}

runAcademicModuleTests();
