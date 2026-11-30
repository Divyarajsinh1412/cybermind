# CyberMind – AI-Powered Intelligent Threat Detection, Monitoring and Prevention Platform

**CyberMind** is a unified cybersecurity and behavioral monitoring platform engineered to act as an intelligent security monitoring, behavioral analysis, and threat prevention layer between monitored endpoints/gateways and organizational security infrastructure.

Rather than acting as a replacement for firewalls or endpoint security, CyberMind integrates directly with existing infrastructure (gateways, active directory, firewalls, and DNS resolvers) to identify unauthorized access, analyze anomalous telemetry, correlate student-to-system examination sessions, and execute authorized prevention actions through verified enforcement points.

---

## 1. Supported Environments

CyberMind serves three specialized operational environments from a single platform:

### Module 1: Academic Guardian (College Lab & Examination Security)
* **Student & Lab Terminal Management**: Uniquely maps student records (`Full Name`, `University Reg No`, `Roll Number`, `Department`, `Course`, `Semester`) to specific laboratory computers (`System ID` e.g., `LAB-PC-12`, `IP Address`, `MAC Address`, `Lab Name`) during active examination sessions.
* **Unauthorized Access Detection**: Identifies repeated failed logins, unauthorized account switching, attempts to access restricted examination file shares, unregistered laptops on the exam subnet, and privilege escalation.
* **Unauthorized AI Assistant Detection**: Monitors network and DNS metadata for queries directed at institution-prohibited AI tools (`chatgpt.com`, `gemini.google.com`, `claude.ai`, `deepseek.com`, etc.) during active examination windows.
* **Privacy-Preserving Architecture**: Inspects network FQDN and destination metadata only; never inspects private personal messages, browser keystrokes, or unencrypted contents.
* **Examiner Alert System**: Real-time alerts with full evidence chain and lifecycle workflow (`New` ➔ `Under Review` ➔ `Confirmed` ➔ `False Positive` ➔ `Resolved`).

### Module 2: Business Guardian (Non-IT Business Security)
* **Plain-English Threat Translation**: Translates technical jargon into actionable business intelligence (e.g. converting *"14 sequential SSH authentication failures followed by sudo enumeration"* into *"Someone is repeatedly trying to guess the password to enter your company accounts without permission. The activity looks suspicious and needs attention."*).
* **Standardized 6-Point Business Alert Format**:
  1. *What happened?*
  2. *Why should the owner care?*
  3. *How serious is it?*
  4. *What should the owner do?*
  5. *Is immediate action required?*
  6. *Has the IT team been notified?*
* **Executive Security Health Posture**: Color-coded shield widget (`Safe`, `Attention Required`, `Critical Risk`), affected devices counter, recommended checklist, and downloadable/printable executive PDF summary report.
* **Technical Details Toggle**: Keeps the executive view clean while offering a 1-click technical breakdown when consulting external IT support.

### Module 3: IT Security Operations Console (Advanced IT Administration)
* **Full-Spectrum Telemetry**: Real-time hardware load (CPU, RAM, Disk I/O, Uptime), active network connections, egress bytes, and running process inspection.
* **MITRE ATT&CK Correlation**: Categorizes events by tactics (*Initial Access*, *Reconnaissance*, *Credential Access*, *Exfiltration*, *Policy Violation*).
* **Isolation Forest AI Anomaly Detection**: Evaluates multivariate telemetry vectors using `scikit-learn` Isolation Forest trained against normal operating baselines.
* **Explainable AI (XAI)**: Generates clear natural language explanations of statistical deviations (e.g., *"Egress data transfer (3.84 GB) was 11.8x higher than the system 7-day average, coupled with off-hours activity at 02:14 AM"*).
* **Controlled Prevention Engine**: Guardrail-enforced remediation (*Firewall IP Block*, *Endpoint Quarantine*, *Account Suspension*, *DNS Sinkhole*) requiring explicit administrator confirmation and immutable audit logging.

---

## 2. System Architecture

```
AUTHORIZED DATA SOURCES
  ├── College Lab Terminals (LAB-PC-01 to LAB-PC-16)
  ├── Exam Gateway & DNS Proxy Logs
  ├── Office Workstations & Domain Controllers
  └── Network Firewalls & Auth Logs
         │
         ▼
DATA COLLECTION LAYER
  ├── Event Normalization (JSON Schema)
  └── High-Fidelity Telemetry Simulator
         │
         ▼
PROCESSING & HYBRID DETECTION LAYER
  ├── Deterministic Rule Engine (Domain Blacklists, Brute-Force Thresholds)
  ├── Python AI Anomaly Service (Isolation Forest)
  └── Student-to-Seat Behavioral Correlation Engine
         │
         ▼
INTELLIGENCE & RISK LAYER
  ├── Multi-Factor Risk Matrix (Asset Criticality × Severity × Frequency)
  ├── Explainable AI (XAI) Translator
  └── Cryptographic Evidence Vault (SHA-256 Hashes)
         │
         ▼
RESPONSE & NOTIFICATION LAYER
  ├── WebSocket Real-Time Alert Dispatcher
  ├── Guardrail-Enforced Prevention Engine (IP Block, Quarantine, Lockout)
  └── Tamper-Evident Immutable Audit Log
         │
         ▼
ROLE-BASED USER PORTALS
  ├── Academic Guardian (Examiner & Dean View)
  ├── Business Guardian (Executive & Business Owner View)
  └── IT Security Operations Console (SOC & Systems Engineer View)
```

---

## 3. Technology Stack

* **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, Recharts
* **Backend**: Node.js 20, Express.js, Knex SQL Query Builder, WebSocket Server (`ws`), JWT, bcryptjs
* **AI Engine**: Python 3.14, Flask, `scikit-learn` (Isolation Forest), `pandas`, `numpy`, `joblib`
* **Database**: Dual Relational Architecture:
  - **SQLite3** (default zero-configuration local file engine for immediate out-of-the-box demonstration)
  - **MySQL 8.0** (production-ready relational schema script `backend/database/mysql_schema.sql` with foreign keys, constraints, and indexes)

---

## 4. Pre-Configured Demonstration Accounts

All accounts are pre-seeded and share the password: **`Password@123`**

| Role | Email | Target Environment |
|---|---|---|
| **Examiner** | `examiner@cybermind.local` | Academic Guardian (Exam invigilation) |
| **Business Owner** | `business.owner@cybermind.local` | Business Guardian (Plain-English portal) |
| **IT Administrator** | `it.admin@cybermind.local` | IT Security Operations Console (SOC) |
| **Super Administrator** | `admin@cybermind.local` | Platform-wide administrative control |
| **College Administrator** | `college.admin@cybermind.local` | Academic Guardian & Student Roster |
| **Security Analyst** | `security.analyst@cybermind.local` | Forensics & Incident Investigation |
| **Student (Rahul)** | `rahul.sharma@student.apex.edu` | Candidate portal (Restricted view) |

*(Note: The login screen also features 1-click quick login buttons for instant demonstration).*

---

## 5. Quick Start Instructions

### Prerequisites
* Node.js v18+ and npm installed
* Python 3.10+ (with `scikit-learn`, `flask`, `flask-cors`, `pandas`, `numpy`)

### Option A: One-Click Windows Launch
Double-click:
```bat
start_cybermind.bat
```
This script automatically starts the Python AI microservice (port 5001), Express backend (port 5000), and React Vite frontend (port 3000).

### Option B: Manual Command-Line Startup

#### 1. Initialize the Database
```bash
cd backend
npm run init-db
```
*(Creates all 21 relational tables and seeds demonstration data).*

#### 2. Start the AI Microservice
```bash
cd ai-service
python app.py
```
*(Runs on `http://127.0.0.1:5001`).*

#### 3. Start the Backend Server
```bash
cd backend
npm start
```
*(Runs on `http://127.0.0.1:5000` with WebSocket on `/ws/alerts`).*

#### 4. Start the Frontend
```bash
cd frontend
npm run dev
```
*(Open browser at `http://localhost:3000`).*

---

## 6. Demonstration Scenario Triggers

The platform includes a built-in **Scenario Trigger Bar** at the top of the interface for safe laboratory presentations without needing real attacks:

1. **Exam AI Cheating (`EXAM_AI_CHEATING`)**:
   - Monitored computer: `LAB-PC-12` (System ID), assigned to candidate **Rahul Sharma** (`MCA20260045`).
   - Simulates outbound DNS queries to `chatgpt.com` and `claude.ai` during the active exam session.
   - Generates an immediate Examiner Security Alert with student attribution and cryptographic evidence.
2. **SSH Brute-Force (`SSH_BRUTE_FORCE`)**:
   - Simulates 18 failed dictionary login attempts against Domain Controller `SRV-DC-01` from external IP `198.51.100.42`.
   - Generates both a plain-English alert in Business Guardian and a SOC ticket in the IT Console.
3. **Data Exfiltration Spike (`DATA_EXFILTRATION`)**:
   - Simulates 3.84 GB midnight outbound egress from workstation `WS-FINANCE-04` to an unapproved external IP.
   - Isolation Forest scores the statistical anomaly with feature contribution breakdown.
4. **Subnet Port Recon (`PORT_SCAN_RECON`)**:
   - Simulates a SYN port sweep across 45 ports by an internal host.
5. **Reset Simulation Baseline (`RESET`)**:
   - Restores the database back to clean baseline state with 1 click.

---

## 7. Automated Test Suite

Run the full end-to-end automated test suite:
```bash
npm test
```
Or run individual test suites:
* `npm run test:auth`: Validates database schema, 7 roles, bcrypt password validation, JWT issuance, and audit logs (16 tests).
* `npm run test:api`: Validates Academic Guardian APIs, Business Guardian APIs, IT Console endpoints, simulation triggers, and prevention guardrails (23 tests).
* `npm run build:frontend`: Validates TypeScript compilation and Vite production bundling.

---

## 8. Database Schema Overview (21 Relational Tables)

1. `organizations`: Multi-tenant boundary and domain blacklist configuration.
2. `roles`: System roles (`Super Administrator`, `Examiner`, `Business Owner`, etc.).
3. `permissions`: Granular capability flags.
4. `users`: Identity accounts with bcrypt password hashes and status.
5. `students`: Academic candidate records with roll number, reg no, department, semester.
6. `lab_systems`: Workstation terminals with unique System ID, lab room, IP, and status.
7. `exam_sessions`: Scheduled and active examination sessions.
8. `student_system_assignments`: Verified mapping between student, seat, and examination.
9. `assets`: IT enterprise servers, workstations, and network gateways.
10. `security_events`: Normalized ingestion stream.
11. `authentication_events`: Login attempt telemetry and consecutive failure counters.
12. `network_events`: Packet flows, ports, protocols, and FQDN lookups.
13. `detection_results`: Rule hits and Isolation Forest anomaly scores.
14. `risk_assessments`: Calculated risk levels (Critical, High, Medium, Low, Informational).
15. `incidents`: Unified incident vault linking student/system/asset forensics.
16. `incident_evidence`: Cryptographic evidence records with SHA-256 hashes.
17. `alerts`: Role-targeted notifications.
18. `notifications`: In-app deliveries and status.
19. `response_actions`: Controlled prevention audit records.
20. `threat_intelligence`: Prohibited AI domains, malicious IPs, and C2 servers.
21. `audit_logs`: Tamper-evident admin action log.

