import React, { useEffect, useState, useCallback } from 'react';
import {
  X,
  BookOpen,
  CheckCircle2,
  Circle,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
  Wifi,
  Terminal,
  Laptop,
  RefreshCw,
  Plus,
  Wrench,
  Lock
} from 'lucide-react';
import { apiGetNetworkInfo } from '../../services/api';

interface ConnectionGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  labSystems: any[];
  onRefreshSystems: () => void;
  onOpenAddDemoPc: () => void;
}

const STORAGE_KEY = 'cybermind_demo_connection_guide_checks_v1';

const STEP_TITLES = [
  'Understand the Setup',
  'Find Server IP Address',
  'Start CyberMind AI SOC',
  'Configure Network Access',
  'Test Network Connectivity',
  'Install Windows Agent',
  'Register & Connect PC',
  'Verify Live Monitoring'
];

type DeviceConnectionState =
  | 'Not Registered'
  | 'Pending Connection'
  | 'Connecting'
  | 'Online'
  | 'Offline'
  | 'Authentication Failed';

function deriveDeviceState(sys: any | undefined): DeviceConnectionState {
  if (!sys) return 'Not Registered';
  if (sys.approval_status === 'rejected' || sys.approval_status === 'revoked') {
    return 'Authentication Failed';
  }
  if (sys.connection_status === 'online') {
    return 'Online';
  }
  if (!sys.hasDeviceCredential && !sys.last_heartbeat) {
    return 'Pending Connection';
  }
  if (sys.hasDeviceCredential && !sys.last_heartbeat) {
    return 'Connecting';
  }
  return 'Offline';
}

function extractLanIp(lanInfo: any): string | null {
  const urls: string[] = lanInfo?.lanUrls || [];
  if (urls.length === 0) return null;
  try {
    return new URL(urls[0]).hostname;
  } catch {
    return null;
  }
}

export const ConnectionGuideModal: React.FC<ConnectionGuideModalProps> = ({
  isOpen,
  onClose,
  labSystems,
  onRefreshSystems,
  onOpenAddDemoPc
}) => {
  const [currentStep, setCurrentStep] = useState(0); // 0..7
  const [modalTab, setModalTab] = useState<'guide' | 'troubleshooting'>('guide');
  const [lanInfo, setLanInfo] = useState<any | null>(null);
  const [backendHealthy, setBackendHealthy] = useState<boolean | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  // Manual completion checkboxes ONLY for steps 1..6 (index 0..5).
  // Steps 7 and 8 (index 6..7) are verified strictly from real backend data!
  const [manualChecks, setManualChecks] = useState<Record<number, boolean>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const refreshSystemChecks = useCallback(async () => {
    setChecking(true);
    try {
      const [info, healthRes] = await Promise.all([
        apiGetNetworkInfo().catch(() => null),
        fetch('/api/health').then((r) => r.ok).catch(() => false)
      ]);
      if (info) setLanInfo(info);
      setBackendHealthy(Boolean(healthRes));
      onRefreshSystems();
    } finally {
      setChecking(false);
    }
  }, [onRefreshSystems]);

  useEffect(() => {
    if (!isOpen) return;
    refreshSystemChecks();
  }, [isOpen, refreshSystemChecks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(manualChecks));
    } catch {
      // Ignore storage failures
    }
  }, [manualChecks]);

  if (!isOpen) return null;

  const demoPc1 = labSystems.find((s) => s.system_id === 'DEMO-PC-01' && s.data_source === 'real_agent');
  const demoPc2 = labSystems.find((s) => s.system_id === 'DEMO-PC-02' && s.data_source === 'real_agent');

  const state1 = deriveDeviceState(demoPc1);
  const state2 = deriveDeviceState(demoPc2);

  const events1: any[] = demoPc1?.recentEvents || [];
  const events2: any[] = demoPc2?.recentEvents || [];
  const hasProcessEvent1 = events1.some((e) => e.eventType === 'PROCESS_STARTED' || e.eventType === 'PROCESS_STOPPED');
  const hasProcessEvent2 = events2.some((e) => e.eventType === 'PROCESS_STARTED' || e.eventType === 'PROCESS_STOPPED');

  // Step completion map: steps 0..5 use explicit user checkboxes; steps 6 & 7 require actual backend confirmation
  const isStepCompleted = (idx: number): boolean => {
    if (idx < 6) return Boolean(manualChecks[idx]);
    if (idx === 6) return state1 === 'Online' || state2 === 'Online';
    if (idx === 7) return hasProcessEvent1 || hasProcessEvent2;
    return false;
  };

  const completedCount = Array.from({ length: 8 }).filter((_, i) => isStepCompleted(i)).length;

  const detectedIp = extractLanIp(lanInfo);
  const backendPort = Number(lanInfo?.port || 5000);
  const serverUrlDisplay = lanInfo?.recommendedAgentServerUrl || (detectedIp ? `http://${detectedIp}:${backendPort}` : `http://<SERVER_IP>:${backendPort}`);
  const testHostArg = detectedIp || 'SERVER_IP';

  const handleCopy = (key: string, value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const toggleManualCheck = (idx: number) => {
    if (idx >= 6) return; // Steps 7 & 8 are strictly backend-verified
    setManualChecks((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleRestartGuide = () => {
    setManualChecks({});
    setCurrentStep(0);
    setModalTab('guide');
  };

  const CopyCmdButton = ({ id, text, label = 'Copy' }: { id: string; text: string; label?: string }) => (
    <button
      type="button"
      onClick={() => handleCopy(id, text)}
      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-slate-100 text-[10px] font-medium transition shrink-0"
    >
      {copiedKey === id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
      <span>{copiedKey === id ? 'Copied' : label}</span>
    </button>
  );

  const renderStateBadge = (state: DeviceConnectionState) => {
    const styles: Record<DeviceConnectionState, string> = {
      Online: 'bg-status-successBg text-status-success border-status-successBorder',
      Connecting: 'bg-status-warningBg text-status-warning border-status-warningBorder',
      'Pending Connection': 'bg-status-warningBg text-status-warning border-status-warningBorder',
      Offline: 'bg-slate-100 text-content-secondary border-border',
      'Not Registered': 'bg-slate-100 text-content-tertiary border-border',
      'Authentication Failed': 'bg-status-criticalBg text-status-critical border-status-criticalBorder'
    };
    return (
      <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold uppercase ${styles[state]}`}>
        {state}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 font-sans">
      <div className="bg-white border border-border rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Top Header */}
        <div className="px-5 py-4 border-b border-border bg-surface-subtle flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-brand-primary/10 text-brand-primary flex items-center justify-center border border-brand-200">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-content-primary">
                  Windows PC Live Connection Guide
                </h2>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-brand-50 text-brand-primary border border-brand-200">
                  {completedCount} / 8 Completed
                </span>
              </div>
              <p className="text-[11px] text-content-secondary">
                Step-by-step setup to connect DEMO-PC-01 &amp; DEMO-PC-02 on your trusted private Wi-Fi/LAN
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-white border border-border rounded-lg p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setModalTab('guide')}
                className={`px-2.5 py-1 rounded-md font-medium transition ${
                  modalTab === 'guide' ? 'bg-brand-primary text-white' : 'text-content-secondary hover:text-content-primary'
                }`}
              >
                8-Step Guide
              </button>
              <button
                type="button"
                onClick={() => setModalTab('troubleshooting')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium transition ${
                  modalTab === 'troubleshooting' ? 'bg-brand-primary text-white' : 'text-content-secondary hover:text-content-primary'
                }`}
              >
                <Wrench className="w-3 h-3" />
                <span>Troubleshooting &amp; Privacy</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleRestartGuide}
              title="Restart Guide"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-border rounded-md text-[11px] font-medium text-content-secondary hover:text-content-primary hover:bg-surface-subtle transition"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">Restart</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Connection Guide"
              className="p-1.5 rounded-md bg-white border border-border text-content-tertiary hover:text-content-primary transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Progress Strip & Stepper */}
        {modalTab === 'guide' && (
          <div className="px-5 py-3 border-b border-border bg-white space-y-2.5 shrink-0">
            <div className="w-full h-1.5 bg-surface-subtle rounded-full overflow-hidden border border-border/60">
              <div
                className="h-full bg-status-success transition-all duration-300"
                style={{ width: `${(completedCount / 8) * 100}%` }}
              />
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
              {STEP_TITLES.map((title, idx) => {
                const done = isStepCompleted(idx);
                const active = currentStep === idx;
                return (
                  <button
                    key={title}
                    type="button"
                    onClick={() => setCurrentStep(idx)}
                    title={`Step ${idx + 1}: ${title}`}
                    className={`px-2 py-1.5 rounded-md border text-left transition flex items-center gap-1.5 ${
                      active
                        ? 'border-brand-primary bg-brand-50 text-brand-primary font-semibold'
                        : done
                        ? 'border-status-successBorder bg-status-successBg/60 text-status-success font-medium'
                        : 'border-border bg-surface-subtle/60 text-content-secondary hover:bg-surface-subtle'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-status-success shrink-0" />
                    ) : (
                      <span className="text-[10px] font-mono font-bold shrink-0">{idx + 1}</span>
                    )}
                    <span className="text-[10px] truncate">{title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Main Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 text-xs text-content-secondary space-y-4">
          {modalTab === 'troubleshooting' ? (
            <div className="space-y-5">
              {/* Troubleshooting Table */}
              <div className="border border-border rounded-lg overflow-hidden">
                <div className="px-4 py-2.5 bg-surface-subtle border-b border-border flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-status-warning" />
                  <h3 className="font-semibold text-content-primary text-xs">
                    Common LAN &amp; Agent Troubleshooting
                  </h3>
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="bg-surface-subtle/70 text-[10px] uppercase text-content-tertiary border-b border-border">
                    <tr>
                      <th className="py-2 px-4">Problem</th>
                      <th className="py-2 px-4">Suggested Solution</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    <tr>
                      <td className="py-2.5 px-4 font-semibold text-content-primary">PC not connecting</td>
                      <td className="py-2.5 px-4">Check IP address and network (confirm same private Wi-Fi/LAN &amp; no AP/client isolation).</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-semibold text-content-primary">Backend unreachable</td>
                      <td className="py-2.5 px-4">Verify backend is running on main laptop (<code className="font-mono">node src/server.js</code> on port <code className="font-mono">{backendPort}</code>).</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-semibold text-content-primary">Connection refused</td>
                      <td className="py-2.5 px-4">Check server binding (<code className="font-mono">HOST=0.0.0.0</code>) and Windows Firewall Private inbound rule for port <code className="font-mono">{backendPort}</code>.</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-semibold text-content-primary">Authentication failed</td>
                      <td className="py-2.5 px-4">Verify device registration token matches the target Device ID (<code className="font-mono">DEMO-PC-01</code> / <code className="font-mono">DEMO-PC-02</code>) and is not expired or revoked.</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-semibold text-content-primary">PC remains offline</td>
                      <td className="py-2.5 px-4">Check agent process is running (<code className="font-mono">start-agent.bat</code>) and sending periodic heartbeats.</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-semibold text-content-primary">Events not appearing</td>
                      <td className="py-2.5 px-4">Check agent permissions and event API output in terminal; verify <code className="font-mono">chrome.exe</code> or <code className="font-mono">notepad.exe</code> actually launched after the agent started.</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Connection Status Meanings */}
              <div className="border border-border rounded-lg p-4 space-y-2.5">
                <h3 className="font-semibold text-content-primary text-xs">Connection Status Legend</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                  <div className="flex items-center justify-between p-2 rounded bg-surface-subtle border border-border">
                    {renderStateBadge('Not Registered')}
                    <span>Slot not created yet in Computer Lab grid</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded bg-surface-subtle border border-border">
                    {renderStateBadge('Pending Connection')}
                    <span>Registered in UI, awaiting agent enrollment</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded bg-surface-subtle border border-border">
                    {renderStateBadge('Connecting')}
                    <span>Enrolled credential issued, waiting for heartbeat</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded bg-surface-subtle border border-border">
                    {renderStateBadge('Online')}
                    <span>Valid authenticated heartbeat received</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded bg-surface-subtle border border-border">
                    {renderStateBadge('Offline')}
                    <span>Agent stopped or heartbeat timeout reached</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded bg-surface-subtle border border-border">
                    {renderStateBadge('Authentication Failed')}
                    <span>Registration revoked or credential rejected</span>
                  </div>
                </div>
              </div>

              {/* Security & Privacy */}
              <div className="border border-brand-200 bg-brand-50/50 rounded-lg p-4 space-y-2">
                <div className="flex items-center gap-2 text-brand-primary font-semibold text-xs">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Security, Privacy &amp; Institutional Authorization</span>
                </div>
                <p className="text-[11px] text-content-primary leading-relaxed">
                  Obtain explicit permission from the computer owner and college IT administrator before deploying agents on college computers. The agent uses authenticated per-device tokens and collects ONLY authorized telemetry (hostname, LAN IP, OS version, heartbeats, and Chrome/Notepad start/stop events).
                </p>
                <p className="text-[11px] text-status-critical font-medium">
                  Strictly Never Collected: Passwords, Keystrokes, Browser history, Personal files, Private messages, or Screenshots.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Step Title & Interactive Completion Checkbox */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border">
                <div>
                  <span className="text-[10px] font-mono font-bold uppercase text-brand-primary">
                    Step {currentStep + 1} of 8
                  </span>
                  <h3 className="text-sm font-bold text-content-primary">
                    STEP {currentStep + 1} – {STEP_TITLES[currentStep]}
                  </h3>
                </div>

                {currentStep < 6 ? (
                  <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-border bg-surface-subtle cursor-pointer hover:bg-white transition select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(manualChecks[currentStep])}
                      onChange={() => toggleManualCheck(currentStep)}
                      className="rounded border-border text-brand-primary focus:ring-brand-primary"
                    />
                    <span className="text-[11px] font-medium text-content-primary">
                      Mark Step Completed
                    </span>
                  </label>
                ) : (
                  <div className="inline-flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold ${
                        isStepCompleted(currentStep)
                          ? 'bg-status-successBg text-status-success border-status-successBorder'
                          : 'bg-status-warningBg text-status-warning border-status-warningBorder'
                      }`}
                    >
                      {isStepCompleted(currentStep) ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Verified by Live Backend</span>
                        </>
                      ) : (
                        <>
                          <Circle className="w-3.5 h-3.5" />
                          <span>Waiting for Real Backend Verification</span>
                        </>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={refreshSystemChecks}
                      disabled={checking}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-border rounded-md bg-white hover:bg-surface-subtle text-[11px] font-medium"
                    >
                      <RefreshCw className={`w-3 h-3 ${checking ? 'animate-spin' : ''}`} />
                      <span>Check</span>
                    </button>
                  </div>
                )}
              </div>

              {/* STEP 1: Understand the Setup */}
              {currentStep === 0 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-lg border border-border bg-surface-subtle space-y-1">
                      <div className="font-semibold text-content-primary flex items-center gap-1.5">
                        <Laptop className="w-3.5 h-3.5 text-brand-primary" />
                        <span>Main Laptop</span>
                      </div>
                      <p className="text-[11px]">Runs CyberMind AI SOC frontend, backend, and database.</p>
                    </div>
                    <div className="p-3.5 rounded-lg border border-border bg-surface-subtle space-y-1">
                      <div className="font-semibold text-content-primary flex items-center gap-1.5">
                        <Terminal className="w-3.5 h-3.5 text-brand-primary" />
                        <span>Demo PC 01</span>
                      </div>
                      <p className="text-[11px]">Authorized Windows PC running the monitoring agent as <code className="font-mono">DEMO-PC-01</code>.</p>
                    </div>
                    <div className="p-3.5 rounded-lg border border-border bg-surface-subtle space-y-1">
                      <div className="font-semibold text-content-primary flex items-center gap-1.5">
                        <Terminal className="w-3.5 h-3.5 text-brand-primary" />
                        <span>Demo PC 02</span>
                      </div>
                      <p className="text-[11px]">Authorized Windows PC running the monitoring agent as <code className="font-mono">DEMO-PC-02</code>.</p>
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-brand-50/60 border border-brand-200 flex items-center gap-2 text-[11px] text-content-primary">
                    <Wifi className="w-4 h-4 text-brand-primary shrink-0" />
                    <span>All three computers must be connected to the <strong>same trusted private Wi-Fi/LAN network</strong>.</span>
                  </div>

                  <div className="bg-slate-900 text-slate-100 rounded-lg p-4 font-mono text-xs overflow-x-auto">
                    <pre className="leading-relaxed">{`Main Laptop (CyberMind Server)
          |
       Private LAN
       /        \\
Demo PC 01    Demo PC 02
  Agent          Agent`}</pre>
                  </div>
                </div>
              )}

              {/* STEP 2: Find the Server IP Address */}
              {currentStep === 1 && (
                <div className="space-y-4">
                  <div className="p-4 rounded-lg border border-brand-200 bg-brand-50/60 space-y-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="font-semibold text-content-primary">
                        Detected Main Laptop Server LAN Address
                      </span>
                      {detectedIp ? (
                        <span className="px-2 py-0.5 rounded bg-status-successBg text-status-success border border-status-successBorder text-[10px] font-semibold">
                          LAN Interface Active
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-status-warningBg text-status-warning border border-status-warningBorder text-[10px] font-semibold">
                          Check ipconfig Manually
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between bg-slate-900 text-slate-100 px-3 py-2 rounded font-mono text-xs">
                      <span>{detectedIp || 'Not detected automatically — run ipconfig below'}</span>
                      {detectedIp && <CopyCmdButton id="copy-lan-ip" text={detectedIp} label="Copy IP" />}
                    </div>
                  </div>

                  <ol className="list-decimal list-inside space-y-2 text-content-primary">
                    <li>Open <strong>Command Prompt</strong> on the main laptop.</li>
                    <li>Type <code className="font-mono px-1.5 py-0.5 bg-surface-subtle border border-border rounded">ipconfig</code> and press Enter.</li>
                    <li>Find the <strong>IPv4 Address</strong> under the active Wi-Fi adapter (<code className="font-mono">Wireless LAN adapter Wi-Fi</code>).</li>
                    <li>Enter this address into the monitoring agent configuration (never use <code className="font-mono">localhost</code> on remote demo PCs).</li>
                  </ol>

                  <div className="p-3 rounded-lg bg-status-warningBg/50 border border-status-warningBorder text-[11px] text-content-primary">
                    <strong>Example only (not a fixed address):</strong> <code className="font-mono">192.168.1.105</code> — always use your laptop&apos;s real Wi-Fi IPv4 address.
                  </div>
                </div>
              )}

              {/* STEP 3: Start CyberMind AI SOC */}
              {currentStep === 2 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-surface-subtle">
                    <div>
                      <p className="font-semibold text-content-primary">Live Backend Health Check (Port {backendPort})</p>
                      <p className="text-[11px] text-content-tertiary">Backend listens on <code className="font-mono">0.0.0.0:{backendPort}</code> to accept authorized private LAN agents.</p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded border text-[10px] font-semibold uppercase ${
                        backendHealthy
                          ? 'bg-status-successBg text-status-success border-status-successBorder'
                          : 'bg-status-criticalBg text-status-critical border-status-criticalBorder'
                      }`}
                    >
                      {backendHealthy ? 'Backend Running' : 'Backend Unreachable'}
                    </span>
                  </div>

                  <p className="text-content-primary">
                    Actual startup commands defined in root <code className="font-mono">package.json</code> (run in separate terminals on the main laptop):
                  </p>

                  <div className="space-y-2">
                    <div className="bg-slate-900 text-slate-100 rounded-md p-2.5 font-mono text-[11px] flex items-center justify-between gap-2">
                      <span><strong className="text-sky-400">Backend:</strong> cd backend &amp;&amp; node src/server.js</span>
                      <CopyCmdButton id="cmd-backend" text="cd backend && node src/server.js" />
                    </div>
                    <div className="bg-slate-900 text-slate-100 rounded-md p-2.5 font-mono text-[11px] flex items-center justify-between gap-2">
                      <span><strong className="text-sky-400">Frontend:</strong> cd frontend &amp;&amp; npm run dev</span>
                      <CopyCmdButton id="cmd-frontend" text="cd frontend && npm run dev" />
                    </div>
                    <div className="bg-slate-900 text-slate-100 rounded-md p-2.5 font-mono text-[11px] flex items-center justify-between gap-2">
                      <span><strong className="text-sky-400">AI Service (Optional):</strong> cd ai-service &amp;&amp; python app.py</span>
                      <CopyCmdButton id="cmd-ai" text="cd ai-service && python app.py" />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: Configure Network Access */}
              {currentStep === 3 && (
                <div className="space-y-4">
                  <p className="text-content-primary leading-relaxed">
                    Windows Firewall on the main laptop must permit inbound TCP traffic on configured backend port{' '}
                    <code className="font-mono font-bold px-1.5 py-0.5 rounded bg-surface-subtle border border-border">{backendPort}</code>{' '}
                    strictly from your trusted <strong>Private</strong> local subnet (<code className="font-mono">LocalSubnet</code>).
                  </p>

                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold text-content-primary">Run in Administrator PowerShell on Main Laptop:</p>
                    <div className="bg-slate-900 text-slate-100 rounded-md p-3 font-mono text-[11px] flex items-start justify-between gap-2">
                      <pre className="whitespace-pre-wrap">{`Set-NetConnectionProfile -InterfaceAlias "Wi-Fi" -NetworkCategory Private
New-NetFirewallRule -DisplayName "CyberMind LAN Port ${backendPort}" -Direction Inbound -Protocol TCP -LocalPort ${backendPort} -Profile Private -RemoteAddress LocalSubnet -Action Allow`}</pre>
                      <CopyCmdButton
                        id="cmd-fw"
                        text={`Set-NetConnectionProfile -InterfaceAlias "Wi-Fi" -NetworkCategory Private\nNew-NetFirewallRule -DisplayName "CyberMind LAN Port ${backendPort}" -Direction Inbound -Protocol TCP -LocalPort ${backendPort} -Profile Private -RemoteAddress LocalSubnet -Action Allow`}
                      />
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-status-criticalBg/50 border border-status-criticalBorder flex items-start gap-2 text-[11px] text-content-primary">
                    <Lock className="w-4 h-4 text-status-critical shrink-0 mt-0.5" />
                    <span>
                      <strong>Security Rule:</strong> Never disable Windows Firewall completely and never expose port <code className="font-mono">{backendPort}</code> publicly on the internet.
                    </span>
                  </div>
                </div>
              )}

              {/* STEP 5: Test Network Connectivity */}
              {currentStep === 4 && (
                <div className="space-y-4">
                  <p className="text-content-primary">Run these commands in PowerShell on <strong>DEMO-PC-01</strong> and <strong>DEMO-PC-02</strong> before installing agents:</p>

                  <div className="space-y-2">
                    <div className="bg-slate-900 text-slate-100 rounded-md p-2.5 font-mono text-[11px] flex items-center justify-between gap-2">
                      <span>ping {testHostArg}</span>
                      <CopyCmdButton id="cmd-ping" text={`ping ${testHostArg}`} />
                    </div>
                    <div className="bg-slate-900 text-slate-100 rounded-md p-2.5 font-mono text-[11px] flex items-center justify-between gap-2">
                      <span>Test-NetConnection {testHostArg} -Port {backendPort}</span>
                      <CopyCmdButton id="cmd-tnc" text={`Test-NetConnection ${testHostArg} -Port ${backendPort}`} />
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-status-successBg/60 border border-status-successBorder text-[11px]">
                    <p className="font-semibold text-status-success mb-1">Expected Successful Output:</p>
                    <code className="font-mono text-content-primary">TcpTestSucceeded : True</code> (and <code className="font-mono">0% loss</code> on ping)
                  </div>

                  <div className="border border-border rounded-lg p-3 space-y-1.5 text-[11px]">
                    <p className="font-semibold text-content-primary">Common Connection Errors:</p>
                    <ul className="list-disc list-inside space-y-1">
                      <li>Incorrect IP address (re-verify <code className="font-mono">ipconfig</code> on main laptop).</li>
                      <li>Backend not running on port <code className="font-mono">{backendPort}</code>.</li>
                      <li>Firewall blocking the connection (re-run Step 4 Private rule).</li>
                      <li>Different Wi-Fi SSIDs or router AP/client isolation enabled.</li>
                    </ul>
                  </div>
                </div>
              )}

              {/* STEP 6: Install Windows Monitoring Agent */}
              {currentStep === 5 && (
                <div className="space-y-4">
                  <div className="p-3 rounded-lg bg-surface-subtle border border-border space-y-1.5">
                    <p className="font-semibold text-content-primary">Generated Agent Package (<code className="font-mono">endpoint-agent/</code>):</p>
                    <p className="font-mono text-[11px] text-content-secondary">
                      endpoint-agent/agent.py • config.json • requirements.txt • install.bat • start-agent.bat • README.md
                    </p>
                  </div>

                  <div className="space-y-2">
                    <p className="font-semibold text-content-primary">1. Copy <code className="font-mono">endpoint-agent/</code> to both PCs &amp; install dependencies:</p>
                    <div className="bg-slate-900 text-slate-100 rounded-md p-2.5 font-mono text-[11px] flex items-center justify-between gap-2">
                      <span>py -m pip install -r requirements.txt</span>
                      <CopyCmdButton id="cmd-pip" text="py -m pip install -r requirements.txt" />
                    </div>
                    <p className="text-[11px] text-content-tertiary">Or double-click <code className="font-mono">install.bat</code> inside <code className="font-mono">endpoint-agent\</code>.</p>
                  </div>

                  <div className="space-y-2">
                    <p className="font-semibold text-content-primary">2. Configure separate Device IDs, Backend URL, and one-time Registration Tokens:</p>
                    <div className="bg-slate-900 text-slate-100 rounded-md p-2.5 font-mono text-[11px] flex items-center justify-between gap-2">
                      <span>python agent.py --device-id DEMO-PC-01 --token &quot;&lt;DEMO_PC_01_TOKEN&gt;&quot; --server &quot;{serverUrlDisplay}&quot;</span>
                      <CopyCmdButton
                        id="cmd-pc1-ex"
                        text={`python agent.py --device-id DEMO-PC-01 --token "<DEMO_PC_01_TOKEN>" --server "${serverUrlDisplay}"`}
                      />
                    </div>
                    <div className="bg-slate-900 text-slate-100 rounded-md p-2.5 font-mono text-[11px] flex items-center justify-between gap-2">
                      <span>python agent.py --device-id DEMO-PC-02 --token &quot;&lt;DEMO_PC_02_TOKEN&gt;&quot; --server &quot;{serverUrlDisplay}&quot;</span>
                      <CopyCmdButton
                        id="cmd-pc2-ex"
                        text={`python agent.py --device-id DEMO-PC-02 --token "<DEMO_PC_02_TOKEN>" --server "${serverUrlDisplay}"`}
                      />
                    </div>
                  </div>

                  <p className="text-[11px] text-content-tertiary">
                    Security rule: Tokens are generated one-time in <strong>+ Add Demo PC</strong> and are never stored in plaintext or exposed inside this guide.
                  </p>
                </div>
              )}

              {/* STEP 7: Register and Connect the PC */}
              {currentStep === 6 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-lg border border-border bg-surface-subtle space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-content-primary">DEMO-PC-01</span>
                        {renderStateBadge(state1)}
                      </div>
                      <p className="text-[11px]">
                        Hostname: <span className="font-mono">{demoPc1?.hostname || '—'}</span>
                      </p>
                      <p className="text-[11px]">
                        IP: <span className="font-mono">{demoPc1?.last_ip || demoPc1?.ip_address || '—'}</span>
                      </p>
                      <p className="text-[11px]">
                        Last Heartbeat: <span className="font-mono">{demoPc1?.last_heartbeat ? new Date(demoPc1.last_heartbeat).toLocaleTimeString() : 'None'}</span>
                      </p>
                    </div>

                    <div className="p-3.5 rounded-lg border border-border bg-surface-subtle space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-content-primary">DEMO-PC-02</span>
                        {renderStateBadge(state2)}
                      </div>
                      <p className="text-[11px]">
                        Hostname: <span className="font-mono">{demoPc2?.hostname || '—'}</span>
                      </p>
                      <p className="text-[11px]">
                        IP: <span className="font-mono">{demoPc2?.last_ip || demoPc2?.ip_address || '—'}</span>
                      </p>
                      <p className="text-[11px]">
                        Last Heartbeat: <span className="font-mono">{demoPc2?.last_heartbeat ? new Date(demoPc2.last_heartbeat).toLocaleTimeString() : 'None'}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-white">
                    <ol className="list-decimal list-inside space-y-1 text-[11px] text-content-primary">
                      <li>Click <strong>Add Demo PC</strong> and choose <code className="font-mono">DEMO-PC-01</code> or <code className="font-mono">DEMO-PC-02</code>.</li>
                      <li>Enter computer label (optional) and verify LAN URL (<code className="font-mono">{serverUrlDisplay}</code>).</li>
                      <li>Click <strong>Register &amp; Generate Token</strong> to assign unique ID &amp; one-time token.</li>
                      <li>Run the generated command on the Windows PC and verify status transitions to <strong>Online</strong> after heartbeat.</li>
                    </ol>
                  </div>

                  <div className="flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAddDemoPc();
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-primary/90 transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Open Add Demo PC</span>
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 8: Verify Live Monitoring */}
              {currentStep === 7 && (
                <div className="space-y-4">
                  <ol className="list-decimal list-inside space-y-1.5 text-content-primary text-[11px] sm:text-xs">
                    <li>Open <strong>Chrome</strong> on <code className="font-mono">DEMO-PC-01</code>.</li>
                    <li>Open <strong>Notepad</strong> on <code className="font-mono">DEMO-PC-02</code>.</li>
                    <li>Check the existing PC cards in the Computer Lab Monitoring grid.</li>
                    <li>Click each Demo PC card to open its activity history drawer.</li>
                    <li>Verify actual <code className="font-mono">PROCESS_STARTED</code> events and timestamps.</li>
                    <li>Close Chrome and Notepad and verify <code className="font-mono">PROCESS_STOPPED</code> events appear.</li>
                    <li>Stop one agent (<code className="font-mono">Ctrl+C</code>) and verify the PC transitions to <strong>Offline</strong>.</li>
                    <li>Restart the agent (<code className="font-mono">start-agent.bat</code>) and verify reconnection.</li>
                  </ol>

                  <div className="bg-slate-900 text-slate-100 rounded-lg p-3.5 font-mono text-[11px] space-y-1">
                    <div className="text-slate-400 text-[10px] uppercase">Sample Live Event Format</div>
                    <div>Computer: DEMO-PC-01</div>
                    <div>Event: PROCESS_STARTED</div>
                    <div>Application: chrome.exe</div>
                    <div>Timestamp: Actual event timestamp</div>
                  </div>

                  <div className="p-3 rounded-lg bg-brand-50/70 border border-brand-200 text-[11px] text-content-primary">
                    <strong>Note:</strong> Opening Chrome or Notepad is normal application activity and is recorded as a permitted telemetry event — not automatically flagged as a security incident.
                  </div>

                  {(events1.length > 0 || events2.length > 0) && (
                    <div className="border border-status-successBorder bg-status-successBg/40 rounded-lg p-3 space-y-1.5">
                      <p className="text-[11px] font-semibold text-status-success">
                        Verified Live Events Received ({events1.length + events2.length})
                      </p>
                      {[...events1, ...events2].slice(0, 4).map((ev: any) => (
                        <div key={ev.id} className="text-[11px] font-mono text-content-primary flex justify-between gap-2">
                          <span>{ev.workstationId}: {ev.eventType} ({ev.application})</span>
                          <span className="text-content-tertiary">{new Date(ev.timestamp).toLocaleTimeString()}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="px-5 py-3.5 border-t border-border bg-surface-subtle flex items-center justify-between shrink-0">
          <div className="text-[11px] text-content-tertiary">
            {modalTab === 'guide'
              ? `Step ${currentStep + 1} of 8 • Complete required checks to verify setup`
              : 'Review common issues or switch back to 8-Step Guide'}
          </div>

          <div className="flex items-center gap-2">
            {modalTab === 'guide' ? (
              <>
                <button
                  type="button"
                  onClick={() => setCurrentStep((s) => Math.max(0, s - 1))}
                  disabled={currentStep === 0}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-border bg-white text-xs font-medium text-content-secondary hover:bg-surface-subtle disabled:opacity-40 transition"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>
                {currentStep < 7 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentStep((s) => Math.min(7, s + 1))}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-primary/90 transition"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3.5 py-1.5 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-primary/90 transition"
                  >
                    Done
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => setModalTab('guide')}
                className="px-3.5 py-1.5 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-primary/90 transition"
              >
                Back to Guide
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
