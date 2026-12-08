#!/usr/bin/env node
/**
 * CyberMind Academic Guardian — Authorized Windows Lab Endpoint Agent
 *
 * Designed for authorized institutional lab computers and two-PC live demonstration.
 * Strictly prohibits keylogging, password capture, screenshots, personal files,
 * and browser-history collection. Collects ONLY:
 *   - Real device identity (hostname, local LAN IPv4, Windows OS version)
 *   - Periodic heartbeats (liveness, CPU, memory, disk free)
 *   - Explicit process lifecycle events for Chrome and Notepad (Started / Stopped)
 *   - Agent Connected / Agent Disconnected status
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const http = require('http');
const https = require('https');
const { URL } = require('url');
const { execFile } = require('child_process');

const AGENT_VERSION = '1.1.0';
const DEFAULT_CONFIG_PATH = path.join(__dirname, 'config.json');
const DEFAULT_STATE_PATH = path.join(__dirname, 'agent_state.json');

const MONITORED_PROCESSES = [
  { proc: 'chrome', exe: 'chrome.exe', startLabel: 'Chrome Started', stopLabel: 'Chrome Stopped' },
  { proc: 'notepad', exe: 'notepad.exe', startLabel: 'Notepad Started', stopLabel: 'Notepad Stopped' }
];

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        args[key] = true;
      } else {
        args[key] = next;
        i += 1;
      }
    }
  }
  return args;
}

function loadJson(filePath, fallback = null) {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    }
  } catch (err) {
    console.warn(`[Agent] Failed to read ${filePath}: ${err.message}`);
  }
  return fallback;
}

function saveJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function getPrimaryNetworkInfo(includeMac = false) {
  const ifaces = os.networkInterfaces();
  const candidates = [];
  for (const name of Object.keys(ifaces)) {
    for (const iface of ifaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        candidates.push({
          name,
          address: iface.address,
          mac: includeMac && iface.mac && iface.mac !== '00:00:00:00:00:00' ? iface.mac.toUpperCase() : null
        });
      }
    }
  }
  // Prefer typical LAN subnets (192.168.x.x / 10.x.x.x / 172.16-31.x.x) over virtual adapters
  const preferred = candidates.find(c => /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(c.address)) || candidates[0];
  if (preferred) {
    return { ipAddress: preferred.address, macAddress: preferred.mac };
  }
  return { ipAddress: '127.0.0.1', macAddress: null };
}

function getCpuPercentSample() {
  const cpus = os.cpus() || [];
  if (cpus.length === 0) return 0;
  let idle = 0;
  let total = 0;
  for (const cpu of cpus) {
    const t = cpu.times;
    idle += t.idle;
    total += t.user + t.nice + t.sys + t.irq + t.idle;
  }
  if (!total) return 0;
  return Number((((total - idle) / total) * 100).toFixed(1));
}

function getWindowsOsLabel() {
  return new Promise((resolve) => {
    const fallback = `${os.type()} ${os.release()} (${os.arch()})`;
    if (process.platform !== 'win32') return resolve(fallback);
    execFile(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        '(Get-CimInstance Win32_OperatingSystem | Select-Object -First 1).Caption'
      ],
      { timeout: 4000 },
      (err, stdout) => {
        if (err || !stdout || !stdout.trim()) return resolve(fallback);
        const caption = stdout.trim().replace(/\s+/g, ' ');
        resolve(`${caption} (${os.release()} ${os.arch()})`);
      }
    );
  });
}

function getDiskFreeGbWindows() {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') return resolve(null);
    execFile(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        '(Get-PSDrive -Name ($env:SystemDrive.Substring(0,1))).Free / 1GB'
      ],
      { timeout: 4000 },
      (err, stdout) => {
        if (err || !stdout) return resolve(null);
        const val = parseFloat(stdout.trim());
        resolve(Number.isFinite(val) ? Number(val.toFixed(2)) : null);
      }
    );
  });
}

/**
 * Check ONLY Chrome and Notepad process existence (never window titles, URLs, keystrokes, or files).
 */
function pollMonitoredProcesses() {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') return resolve(new Set());
    execFile(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        "Get-Process -Name chrome,notepad -ErrorAction SilentlyContinue | Select-Object -ExpandProperty ProcessName -Unique | ConvertTo-Json -Compress"
      ],
      { timeout: 3500 },
      (err, stdout) => {
        if (err) return resolve(null);
        const raw = (stdout || '').trim();
        if (!raw) return resolve(new Set());
        try {
          const parsed = JSON.parse(raw);
          const names = Array.isArray(parsed) ? parsed : [parsed];
          return resolve(new Set(names.map((n) => String(n).toLowerCase())));
        } catch {
          return resolve(new Set());
        }
      }
    );
  });
}

function formatNetworkError(err, serverUrl) {
  const code = err.code || '';
  if (code === 'ECONNREFUSED') {
    return `Connection refused by CyberMind backend at ${serverUrl}. Confirm the backend server is running and port 5000 is open in Windows Firewall.`;
  }
  if (code === 'ETIMEDOUT' || err.message?.includes('timeout')) {
    return `Connection timed out reaching ${serverUrl}. Verify both PCs are on the same LAN / authorized network.`;
  }
  if (code === 'ENOTFOUND' || code === 'EHOSTUNREACH' || code === 'ENETUNREACH') {
    return `Host unreachable (${code}) for ${serverUrl}. Verify the backend server IP address and network route.`;
  }
  return `Network error reaching ${serverUrl}: ${err.message || code}`;
}

function apiRequest(serverUrl, method, apiPath, body = null, headers = {}, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    let target;
    try {
      target = new URL(apiPath, serverUrl);
    } catch (e) {
      return reject(new Error(`Invalid backend URL '${serverUrl}': ${e.message}`));
    }

    const isHttps = target.protocol === 'https:';
    const client = isHttps ? https : http;
    const payload = body ? JSON.stringify(body) : null;

    const req = client.request(
      {
        hostname: target.hostname,
        port: target.port || (isHttps ? 443 : 80),
        path: `${target.pathname}${target.search}`,
        method,
        headers: {
          'User-Agent': `CyberMind-Academic-Agent/${AGENT_VERSION}`,
          'Content-Type': 'application/json',
          ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...headers
        },
        timeout: timeoutMs
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => { raw += chunk; });
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(raw) });
          } catch {
            resolve({ status: res.statusCode, body: { raw } });
          }
        });
      }
    );

    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy(new Error('HTTP request timeout'));
    });

    if (payload) req.write(payload);
    req.end();
  });
}

async function main() {
  const args = parseArgs(process.argv);
  const configPath = args.config ? path.resolve(args.config) : DEFAULT_CONFIG_PATH;
  const statePath = args.state ? path.resolve(args.state) : DEFAULT_STATE_PATH;

  const config = loadJson(configPath, {});
  const state = loadJson(statePath, {});

  const registrationToken = args.enroll || args.token;
  let serverUrl = args.server || config.serverUrl || state.serverUrl || process.env.CYBERMIND_SERVER_URL;
  const includeMac = Boolean(args['mac-authorized'] || config.macAuthorized);

  if (registrationToken && !serverUrl) {
    console.error('[Agent] ERROR: Missing backend URL. Specify --server http://<SERVER_LAN_IP>:5000 (or HTTPS URL).');
    process.exit(1);
  }

  console.log('==============================================================');
  console.log(`CyberMind Academic Guardian Windows Agent v${AGENT_VERSION}`);
  console.log('Authorized Demo & Lab Endpoint Telemetry Agent');
  console.log('Privacy Mode: Only Chrome/Notepad process start/stop + OS health');
  if (serverUrl) console.log(`Backend Server: ${serverUrl}`);
  console.log('==============================================================');

  // Step 1: One-time registration if token provided
  if (registrationToken) {
    const token = String(registrationToken).trim();
    const net = getPrimaryNetworkInfo(includeMac);
    const osLabel = await getWindowsOsLabel();
    console.log(`[Agent] Registering workstation '${os.hostname()}' (${net.ipAddress}) with one-time token...`);

    try {
      const res = await apiRequest(serverUrl, 'POST', '/api/agent/enroll', {
        enrollmentToken: token,
        computerName: os.hostname(),
        hostname: os.hostname(),
        osInfo: osLabel,
        ipAddress: net.ipAddress,
        macAddress: net.macAddress,
        agentVersion: AGENT_VERSION
      });

      if (res.status >= 200 && res.status < 300 && res.body?.data?.deviceCredential) {
        const nextState = {
          serverUrl,
          workstationId: res.body.data.workstationId,
          systemId: res.body.data.systemId,
          computerName: res.body.data.computerName,
          osInfo: osLabel,
          deviceCredential: res.body.data.deviceCredential,
          approvalStatus: res.body.data.approvalStatus
        };
        saveJson(statePath, nextState);
        console.log(`[Agent] Registered successfully as ${nextState.systemId} (Computer: ${nextState.computerName})`);
        if (args['enroll-only']) return;
      } else {
        console.error(`[Agent] Registration failed (HTTP ${res.status}): ${res.body?.message || JSON.stringify(res.body)}`);
        process.exit(1);
      }
    } catch (err) {
      console.error(`[Agent] ${formatNetworkError(err, serverUrl)}`);
      process.exit(1);
    }
  }

  const activeState = loadJson(statePath, null);
  if (!activeState || !activeState.deviceCredential || !activeState.systemId) {
    console.error('[Agent] Not registered yet. Run with:');
    console.error('  node cybermind_agent.js --token <ONE_TIME_TOKEN> --server http://<SERVER_IP>:5000');
    process.exit(1);
  }

  const targetServer = serverUrl || activeState.serverUrl;
  if (!targetServer) {
    console.error('[Agent] Backend URL missing in agent_state.json. Re-run with --server <URL>.');
    process.exit(1);
  }

  const authHeaders = {
    Authorization: `Bearer ${activeState.deviceCredential}`,
    'x-workstation-id': activeState.systemId
  };

  let heartbeatIntervalSec = config.heartbeatIntervalSeconds || 5;
  let running = true;
  let wasDisconnected = false;
  const cachedOsLabel = activeState.osInfo || await getWindowsOsLabel();

  // Baseline currently running Chrome / Notepad processes cleanly
  let knownRunning = await pollMonitoredProcesses();
  if (!knownRunning) knownRunning = new Set();

  async function sendHeartbeat() {
    const net = getPrimaryNetworkInfo(includeMac);
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const memoryPercent = totalMem > 0 ? Number((((totalMem - freeMem) / totalMem) * 100).toFixed(1)) : 0;
    const diskFreeGb = await getDiskFreeGbWindows();

    try {
      const hbRes = await apiRequest(targetServer, 'POST', '/api/agent/heartbeat', {
        cpuPercent: getCpuPercentSample(),
        memoryPercent,
        diskFreeGb,
        uptimeSeconds: Math.round(os.uptime()),
        agentHealth: 'healthy',
        agentVersion: AGENT_VERSION,
        ipAddress: net.ipAddress,
        osInfo: cachedOsLabel
      }, authHeaders);

      if (hbRes.status === 403 && (hbRes.body?.code === 'DEVICE_DEACTIVATED' || hbRes.body?.code === 'DEVICE_REJECTED')) {
        console.error(`[Agent] Registration revoked/deactivated by administrator (${hbRes.body.code}). Exiting.`);
        running = false;
        process.exit(0);
      }

      if (hbRes.status === 401) {
        console.error('[Agent] Device credential rejected (may have been revoked). Re-register with a new token.');
        running = false;
        process.exit(1);
      }

      if (hbRes.status === 403 && hbRes.body?.code === 'DEVICE_PENDING_APPROVAL') {
        console.log('[Agent] Waiting for administrator approval on dashboard...');
        return;
      }

      if (hbRes.status >= 200 && hbRes.status < 300) {
        if (wasDisconnected) {
          console.log(`[Agent] Reconnected to ${targetServer} (${activeState.systemId})`);
          wasDisconnected = false;
        }
        if (hbRes.body?.data?.heartbeatIntervalSeconds) {
          heartbeatIntervalSec = Math.min(hbRes.body.data.heartbeatIntervalSeconds, 10);
        }
        console.log(`[Heartbeat] ${activeState.systemId} (${os.hostname()} | ${net.ipAddress}) ONLINE`);
      } else {
        console.warn(`[Agent] Unexpected server response HTTP ${hbRes.status}: ${hbRes.body?.message || ''}`);
      }
    } catch (err) {
      wasDisconnected = true;
      console.warn(`[Agent] ${formatNetworkError(err, targetServer)} Auto-reconnecting...`);
    }
  }

  async function checkProcessTransitions() {
    const current = await pollMonitoredProcesses();
    if (!current) return;

    const eventsToSend = [];
    const nowIso = new Date().toISOString();

    for (const item of MONITORED_PROCESSES) {
      const isNowRunning = current.has(item.proc);
      const wasRunning = knownRunning.has(item.proc);

      if (isNowRunning && !wasRunning) {
        eventsToSend.push({
          eventType: 'PROCESS_STARTED',
          eventCode: 'PROC_START',
          processName: item.exe,
          label: item.startLabel,
          description: `${item.startLabel} on ${activeState.systemId}`,
          severity: 'low',
          timestamp: nowIso
        });
      } else if (!isNowRunning && wasRunning) {
        eventsToSend.push({
          eventType: 'PROCESS_STOPPED',
          eventCode: 'PROC_STOP',
          processName: item.exe,
          label: item.stopLabel,
          description: `${item.stopLabel} on ${activeState.systemId}`,
          severity: 'low',
          timestamp: nowIso
        });
      }
    }

    knownRunning = current;

    if (eventsToSend.length > 0) {
      try {
        const res = await apiRequest(targetServer, 'POST', '/api/agent/telemetry', {
          events: eventsToSend
        }, authHeaders);

        if (res.status >= 200 && res.status < 300) {
          for (const ev of eventsToSend) {
            console.log(`[Event Sent] ${activeState.systemId}: ${ev.label} @ ${ev.timestamp}`);
          }
        } else {
          console.warn(`[Agent] Event delivery returned HTTP ${res.status}: ${res.body?.message || ''}`);
        }
      } catch (err) {
        wasDisconnected = true;
        console.warn(`[Agent] Could not deliver process event (${formatNetworkError(err, targetServer)})`);
      }
    }
  }

  // Send initial heartbeat immediately
  await sendHeartbeat();

  // Report already-open Chrome/Notepad cleanly right after connecting only if user runs --report-initial,
  // otherwise detect real Start & Stop transitions live from this moment!
  if (args['report-initial'] && knownRunning.size > 0) {
    const initialEvents = [];
    const nowIso = new Date().toISOString();
    for (const item of MONITORED_PROCESSES) {
      if (knownRunning.has(item.proc)) {
        initialEvents.push({
          eventType: 'PROCESS_STARTED',
          eventCode: 'PROC_START',
          processName: item.exe,
          label: item.startLabel,
          description: `${item.startLabel} detected on ${activeState.systemId}`,
          severity: 'low',
          timestamp: nowIso
        });
      }
    }
    if (initialEvents.length > 0) {
      await apiRequest(targetServer, 'POST', '/api/agent/telemetry', { events: initialEvents }, authHeaders).catch(() => {});
    }
  }

  if (args.once) {
    await checkProcessTransitions();
    return;
  }

  // Graceful disconnect on Ctrl+C / SIGTERM so dashboard marks offline immediately
  let shuttingDown = false;
  async function handleShutdown() {
    if (shuttingDown) return;
    shuttingDown = true;
    running = false;
    console.log('\n[Agent] Stopping agent and notifying CyberMind backend...');
    try {
      await apiRequest(targetServer, 'POST', '/api/agent/disconnect', {}, authHeaders, 2500);
      console.log('[Agent] Disconnected cleanly.');
    } catch {
      console.log('[Agent] Backend unreachable during shutdown; dashboard timeout will mark offline.');
    }
    process.exit(0);
  }
  process.on('SIGINT', handleShutdown);
  process.on('SIGTERM', handleShutdown);

  const hbTimer = setInterval(() => {
    if (running) sendHeartbeat();
  }, heartbeatIntervalSec * 1000);

  const procTimer = setInterval(() => {
    if (running) checkProcessTransitions();
  }, 2500);

  // Keep references active until shutdown
  void hbTimer;
  void procTimer;
}

main().catch((err) => {
  console.error('[Agent] Fatal error:', err.message || err);
  process.exit(1);
});
