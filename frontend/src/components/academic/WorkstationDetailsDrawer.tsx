import React, { useState } from 'react';
import {
  X,
  AlertTriangle,
  Lock,
  Unlock,
  ShieldAlert,
  Send,
  Flag,
  FileText,
  CheckCircle2,
  ExternalLink,
  Laptop,
  User,
  Clock,
  Network,
  Cpu,
  Hash,
  AlertCircle
} from 'lucide-react';
import {
  apiToggleWorkstationLock,
  apiSendStudentWarning,
  apiUpdateIncidentStatus,
  apiGenerateEnrollmentToken,
  apiRevokeWorkstation,
  apiDeleteWorkstation,
  apiGetNetworkInfo
} from '../../services/api';

interface WorkstationDetailsDrawerProps {
  system: any | null;
  isOpen: boolean;
  onClose: () => void;
  onRefresh: () => void;
  onGenerateReport?: (system: any) => void;
}

export const WorkstationDetailsDrawer: React.FC<WorkstationDetailsDrawerProps> = ({
  system,
  isOpen,
  onClose,
  onRefresh,
  onGenerateReport
}) => {
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [warningMessage, setWarningMessage] = useState('');
  const [showWarningInput, setShowWarningInput] = useState(false);
  const [confirmLockModal, setConfirmLockModal] = useState(false);
  const [confirmRevokeModal, setConfirmRevokeModal] = useState(false);
  const [issuedTokenInfo, setIssuedTokenInfo] = useState<any | null>(null);
  const [lanServerUrl, setLanServerUrl] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !system) return null;

  const isRealAgent = system.data_source === 'real_agent';
  const student = system.assignedStudent || {};
  const isLocked = system.status === 'locked';
  const isOnlineReal = system.connection_status === 'online';

  const handleGenerateToken = async () => {
    try {
      setSubmitting(true);
      const [tokenData, netData] = await Promise.all([
        apiGenerateEnrollmentToken(system.id, 120),
        apiGetNetworkInfo().catch(() => null)
      ]);
      setIssuedTokenInfo(tokenData);
      setLanServerUrl(netData?.recommendedAgentServerUrl || window.location.origin.replace(':3000', ':5000'));
      setActionFeedback(`One-time registration token generated for ${system.system_id}.`);
      onRefresh();
    } catch (err: any) {
      setActionFeedback(`Failed to generate token: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmRevoke = async () => {
    try {
      setSubmitting(true);
      await apiRevokeWorkstation(system.id, 'Revoked via Computer Lab Monitoring drawer');
      setConfirmRevokeModal(false);
      setActionFeedback(`Registration revoked for ${system.system_id}. Agent access blocked.`);
      onRefresh();
      setTimeout(() => setActionFeedback(null), 4000);
    } catch (err: any) {
      setActionFeedback(`Revoke error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveDemoPc = async () => {
    try {
      setSubmitting(true);
      await apiDeleteWorkstation(system.id);
      onRefresh();
      onClose();
    } catch (err: any) {
      setActionFeedback(`Delete error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendWarning = async () => {
    if (!warningMessage.trim()) return;
    try {
      setSubmitting(true);
      await apiSendStudentWarning({
        systemId: system.system_id,
        message: warningMessage.trim(),
        studentName: student.name
      });
      setShowWarningInput(false);
      setWarningMessage('');
      setActionFeedback(`Warning transmitted to ${system.system_id}: "${warningMessage.trim()}"`);
      setTimeout(() => setActionFeedback(null), 4000);
    } catch (err: any) {
      setActionFeedback(`Warning delivery failed: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkReview = () => {
    setActionFeedback(`Workstation ${system.system_id} marked for invigilator post-exam review.`);
    setTimeout(() => setActionFeedback(null), 4000);
  };

  const handleAcknowledge = async () => {
    try {
      setSubmitting(true);
      if (system.activeIncident?.id) {
        await apiUpdateIncidentStatus(system.activeIncident.id, 'investigating', 'Acknowledged by invigilator');
      }
      setActionFeedback(`Incident on ${system.system_id} acknowledged by examiner.`);
      onRefresh();
      setTimeout(() => setActionFeedback(null), 4000);
    } catch (err: any) {
      setActionFeedback(`Failed: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmLock = async () => {
    try {
      setSubmitting(true);
      await apiToggleWorkstationLock({ systemId: system.system_id, lock: true });
      setConfirmLockModal(false);
      setActionFeedback(`Workstation ${system.system_id} remote session successfully locked.`);
      onRefresh();
      setTimeout(() => setActionFeedback(null), 4000);
    } catch (err: any) {
      setActionFeedback(`Lock execution error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden font-sans">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-content-primary/30 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-xl bg-white border-l border-border shadow-xl flex flex-col justify-between animate-in slide-in-from-right duration-200">
          {/* Drawer Header */}
          <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-surface-subtle">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-lg bg-brand-primary/10 text-brand-primary flex items-center justify-center font-mono font-bold text-sm">
                <Laptop className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="font-semibold text-content-primary text-base">
                    {isRealAgent ? `Demo PC ${system.system_id}` : `Workstation ${system.system_id}`}
                  </h3>
                  {isRealAgent ? (
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                        system.approval_status === 'revoked'
                          ? 'bg-status-critical/15 text-status-critical'
                          : isOnlineReal
                          ? 'bg-status-success/15 text-status-success'
                          : 'bg-slate-200 text-content-secondary'
                      }`}
                    >
                      {system.approval_status === 'revoked' ? 'REVOKED' : isOnlineReal ? 'ONLINE' : 'OFFLINE'}
                    </span>
                  ) : (
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                        system.status === 'locked'
                          ? 'bg-status-critical/15 text-status-critical'
                          : system.status === 'violation'
                          ? 'bg-status-critical/15 text-status-critical'
                          : system.status === 'suspicious'
                          ? 'bg-status-warning/15 text-status-warning'
                          : 'bg-status-success/15 text-status-success'
                      }`}
                    >
                      {system.status === 'in_exam' || system.status === 'compliant'
                        ? 'Normal'
                        : system.status.toUpperCase()}
                    </span>
                  )}
                </div>
                <p className="text-xs text-content-secondary">
                  {isRealAgent
                    ? `Authorized Physical Windows Device • ${system.lab_name || 'Computer Lab 304'}`
                    : `Computer Lab 304 • Row ${Math.ceil((parseInt(system.system_id.replace('PC-', '') || '1')) / 6)}, Desk ${system.system_id}`}
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-md text-content-tertiary hover:text-content-primary hover:bg-white border border-transparent hover:border-border transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Drawer Body */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6 text-xs text-content-secondary">
            {/* Feedback notification banner */}
            {actionFeedback && (
              <div className="p-3 bg-brand-primary/10 border border-brand-primary/20 rounded-lg text-brand-primary text-xs flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{actionFeedback}</span>
              </div>
            )}

            {isRealAgent ? (
              <>
                {/* REAL REGISTERED DEMO PC TELEMETRY & EVENTS */}
                <div className="bg-surface-subtle border border-border rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-border pb-2">
                    <span className="font-semibold text-content-primary flex items-center space-x-2">
                      <Laptop className="w-3.5 h-3.5 text-brand-primary" />
                      <span>Physical Windows Endpoint Identity</span>
                    </span>
                    <span className={`text-[11px] font-mono flex items-center space-x-1 ${isOnlineReal ? 'text-status-success' : 'text-content-tertiary'}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${isOnlineReal ? 'bg-status-success animate-pulse' : 'bg-slate-400'}`} />
                      <span>{isOnlineReal ? 'Agent Online' : 'Agent Offline'}</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-[10px] text-content-tertiary uppercase">Demo PC ID</p>
                      <p className="font-mono font-semibold text-content-primary text-xs mt-0.5">{system.system_id}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-content-tertiary uppercase">Actual Hostname</p>
                      <p className="font-mono font-medium text-content-primary text-xs mt-0.5">{system.hostname || 'Awaiting agent'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-content-tertiary uppercase">Local IP Address</p>
                      <p className="font-mono text-brand-primary text-xs mt-0.5">{system.last_ip || system.ip_address || 'Pending'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-content-tertiary uppercase">Agent Version</p>
                      <p className="font-mono text-content-primary text-xs mt-0.5">{system.agent_version || 'Not enrolled'}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-[10px] text-content-tertiary uppercase">Windows Operating System</p>
                      <p className="text-content-primary text-xs mt-0.5">{system.os_info || 'Awaiting registration'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-content-tertiary uppercase">Last Heartbeat</p>
                      <p className="font-mono text-content-primary text-xs mt-0.5">
                        {system.last_heartbeat ? new Date(system.last_heartbeat).toLocaleString() : 'Never connected'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-content-tertiary uppercase">Registration Status</p>
                      <p className="font-semibold uppercase text-content-primary text-xs mt-0.5">{system.approval_status || 'approved'}</p>
                    </div>
                  </div>
                </div>

                {/* One-time token output if regenerated */}
                {issuedTokenInfo && (
                  <div className="bg-brand-50 border border-brand-200 rounded-lg p-3.5 space-y-2">
                    <p className="text-[11px] font-semibold text-brand-primary">
                      One-Time Registration Command (Shown Once):
                    </p>
                    <p className="font-mono text-[10px] bg-slate-900 text-slate-100 p-2 rounded break-all select-all">
                      python agent.py --device-id {system.system_id} --token &quot;{issuedTokenInfo.enrollmentToken}&quot; --server &quot;{lanServerUrl}&quot;
                    </p>
                  </div>
                )}

                {/* Genuine Agent Event Feed */}
                <div className="border border-border rounded-lg p-4 space-y-3 bg-white">
                  <div className="flex items-center justify-between border-b border-border pb-2">
                    <span className="font-semibold text-content-primary flex items-center space-x-2">
                      <Clock className="w-3.5 h-3.5 text-brand-primary" />
                      <span>Actual Permitted Process &amp; Agent Events ({(system.recentEvents || []).length})</span>
                    </span>
                    <span className="text-[10px] text-content-tertiary">No keystrokes or files collected</span>
                  </div>

                  {(system.recentEvents || []).length === 0 ? (
                    <p className="text-xs text-content-tertiary italic py-2">
                      No real events recorded yet. Run the agent on {system.system_id} and open Chrome or Notepad to observe live events.
                    </p>
                  ) : (
                    <div className="divide-y divide-border max-h-64 overflow-y-auto">
                      {(system.recentEvents || []).map((ev: any) => (
                        <div key={ev.id} className="py-2.5 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-content-primary text-xs">
                              {ev.label || ev.eventType}
                            </span>
                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-status-successBg text-status-success border border-status-successBorder">
                              Status: {ev.statusLabel || 'Received'}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] font-mono text-content-secondary">
                            <span>Computer: <strong className="text-content-primary">{ev.computer || ev.workstationId || system.system_id}</strong></span>
                            <span>Event: <strong className="text-brand-primary">{ev.eventType}</strong></span>
                            <span>Application: <strong className="text-content-primary">{ev.application || ev.processName || 'cybermind-agent'}</strong></span>
                            <span>Timestamp: {new Date(ev.timestamp).toLocaleString()}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
            {/* 1. Candidate Details Section */}
            <div className="bg-surface-subtle border border-border rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <span className="font-semibold text-content-primary flex items-center space-x-2">
                  <User className="w-3.5 h-3.5 text-brand-primary" />
                  <span>Assigned Candidate</span>
                </span>
                <span className="text-[11px] font-mono text-content-tertiary">
                  Verified Identity
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[10px] text-content-tertiary uppercase">Full Name</p>
                  <p className="font-semibold text-content-primary text-xs mt-0.5">
                    {student.name || 'Unassigned / Vacant'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-content-tertiary uppercase">Roll Number</p>
                  <p className="font-mono font-medium text-content-primary text-xs mt-0.5">
                    {student.rollNumber || 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-content-tertiary uppercase">Department</p>
                  <p className="text-content-primary text-xs mt-0.5">
                    {student.department || 'School of Computer Science'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-content-tertiary uppercase">Examination Session</p>
                  <p className="text-content-primary text-xs mt-0.5">
                    MCA401 - Cloud Architecture
                  </p>
                </div>
              </div>
            </div>

            {/* 2. Workstation Telemetry */}
            <div className="bg-surface-subtle border border-border rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <span className="font-semibold text-content-primary flex items-center space-x-2">
                  <Network className="w-3.5 h-3.5 text-brand-primary" />
                  <span>Endpoint Telemetry</span>
                </span>
                <span className="text-[11px] font-mono text-status-success flex items-center space-x-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-status-success animate-pulse" />
                  <span>Connected</span>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[10px] text-content-tertiary uppercase">IP Address</p>
                  <p className="font-mono text-content-primary text-xs mt-0.5">
                    {system.ip_address || '192.168.1.100'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-content-tertiary uppercase">Subnet / VLAN</p>
                  <p className="font-mono text-content-primary text-xs mt-0.5">
                    VLAN 30 (Lab-304 / MCA)
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-content-tertiary uppercase">Active Process</p>
                  <p className="font-mono text-content-primary text-xs mt-0.5 truncate" title={system.active_process}>
                    {system.active_process || 'SafeExamBrowser.exe'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-content-tertiary uppercase">Telemetry EPS / Heartbeat</p>
                  <p className="font-mono text-content-primary text-xs mt-0.5">
                    120 ms (Normal)
                  </p>
                </div>
              </div>
            </div>

            {/* 3. Observed Activity & XAI Explanation */}
            <div className="border border-border rounded-lg p-4 space-y-3 bg-white">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-content-primary flex items-center space-x-2">
                  <Clock className="w-3.5 h-3.5 text-brand-primary" />
                  <span>Observed Activity</span>
                </span>
                <span className="text-[10px] font-mono text-content-tertiary">
                  Event: {new Date().toLocaleTimeString()}
                </span>
              </div>

              <div className="p-3 bg-surface-subtle border border-border rounded-md space-y-1.5">
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-brand-primary/10 text-brand-primary">
                    Telemetry Event
                  </span>
                  <span className="font-mono text-content-primary text-xs">
                    {system.recent_activity || 'Standard IDE & Compiler Execution'}
                  </span>
                </div>
                <p className="text-xs text-content-secondary leading-relaxed">
                  {system.status === 'violation'
                    ? 'Unauthorized AI assistant domain request was intercepted by the endpoint network filter during an active exam.'
                    : system.status === 'suspicious'
                    ? 'Unusual clipboard copy-paste frequency and high anomalous keystroke pattern detected by local agent.'
                    : 'System is running the authorized SafeExamBrowser locked environment. No suspicious background processes detected.'}
                </p>
              </div>

              {/* Forensic Hash Evidence */}
              <div className="space-y-1 pt-1">
                <p className="text-[10px] text-content-tertiary uppercase flex items-center space-x-1">
                  <Hash className="w-3 h-3" />
                  <span>Cryptographic Telemetry Evidence (SHA-256)</span>
                </p>
                <p className="font-mono text-[10px] bg-surface-subtle p-2 rounded border border-border text-content-primary break-all select-all">
                  e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
                </p>
              </div>
            </div>
              </>
            )}

            {/* 4. Incident Action Form if open warning */}
            {showWarningInput && (
              <div className="border border-border rounded-lg p-4 space-y-3 bg-surface-subtle animate-in fade-in duration-150">
                <p className="font-semibold text-content-primary text-xs">
                  Transmit Invigilator Warning to Screen:
                </p>
                <textarea
                  value={warningMessage}
                  onChange={(e) => setWarningMessage(e.target.value)}
                  placeholder="e.g. Please close unauthorized background browser tabs immediately."
                  rows={2}
                  className="w-full p-2.5 text-xs bg-white border border-border rounded-md focus:outline-none focus:border-brand-primary"
                />
                <div className="flex justify-end space-x-2">
                  <button
                    onClick={() => setShowWarningInput(false)}
                    className="px-3 py-1 bg-white hover:bg-surface-subtle text-content-secondary border border-border rounded-md text-xs font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSendWarning}
                    disabled={submitting || !warningMessage.trim()}
                    className="px-3 py-1 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-md text-xs font-medium disabled:opacity-50 flex items-center space-x-1.5"
                  >
                    <Send className="w-3 h-3" />
                    <span>Send Warning</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Drawer Footer Actions */}
          {isRealAgent ? (
            <div className="p-4 border-t border-border bg-surface-subtle space-y-2.5">
              <div className="text-[11px] text-content-tertiary font-medium">
                Demo PC Registration &amp; Security Controls:
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleGenerateToken}
                  disabled={submitting || system.approval_status === 'revoked'}
                  className="flex items-center justify-center space-x-1.5 py-2 px-3 rounded-md bg-white hover:bg-surface-subtle border border-border text-content-primary font-medium text-xs transition disabled:opacity-50"
                >
                  <Network className="w-3.5 h-3.5 text-brand-primary" />
                  <span>New Reg Token</span>
                </button>
                <button
                  onClick={() => setConfirmRevokeModal(true)}
                  disabled={submitting || system.approval_status === 'revoked'}
                  className="flex items-center justify-center space-x-1.5 py-2 px-3 rounded-md bg-white hover:bg-status-critical/5 border border-status-critical/30 text-status-critical font-medium text-xs transition disabled:opacity-50"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Revoke Demo PC</span>
                </button>
              </div>
              <button
                onClick={handleRemoveDemoPc}
                disabled={submitting}
                className="w-full py-1.5 px-3 rounded-md bg-white hover:bg-surface-subtle border border-border text-content-secondary font-medium text-[11px] transition"
              >
                Remove {system.system_id} from Grid
              </button>
            </div>
          ) : (
          <div className="p-4 border-t border-border bg-surface-subtle space-y-2.5">
            <div className="text-[11px] text-content-tertiary font-medium">
              Examiner Actions & Enforcement Controls:
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setShowWarningInput(true)}
                className="flex items-center justify-center space-x-1.5 py-2 px-3 rounded-md bg-white hover:bg-surface-subtle border border-border text-content-primary font-medium text-xs transition"
              >
                <Send className="w-3.5 h-3.5 text-brand-primary" />
                <span>Send Warning</span>
              </button>

              <button
                onClick={handleMarkReview}
                className="flex items-center justify-center space-x-1.5 py-2 px-3 rounded-md bg-white hover:bg-surface-subtle border border-border text-content-primary font-medium text-xs transition"
              >
                <Flag className="w-3.5 h-3.5 text-status-warning" />
                <span>Mark for Review</span>
              </button>

              <button
                onClick={() => onGenerateReport && onGenerateReport(system)}
                className="flex items-center justify-center space-x-1.5 py-2 px-3 rounded-md bg-white hover:bg-surface-subtle border border-border text-content-primary font-medium text-xs transition"
              >
                <FileText className="w-3.5 h-3.5 text-brand-primary" />
                <span>Incident Report</span>
              </button>

              <button
                onClick={handleAcknowledge}
                disabled={submitting}
                className="flex items-center justify-center space-x-1.5 py-2 px-3 rounded-md bg-white hover:bg-surface-subtle border border-border text-content-primary font-medium text-xs transition disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-status-success" />
                <span>Acknowledge</span>
              </button>
            </div>

            {/* Remote Lock Workstation Button (requires verified permission & 2-step confirmation) */}
            <div className="pt-1">
              {isLocked ? (
                <div className="w-full py-2 px-3 rounded-md bg-status-critical/10 border border-status-critical/20 text-status-critical text-center font-medium text-xs flex items-center justify-center space-x-2">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Workstation Remote Lock Engaged</span>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmLockModal(true)}
                  className="w-full flex items-center justify-center space-x-2 py-2 px-3 rounded-md bg-white hover:bg-status-critical/5 border border-status-critical/30 hover:border-status-critical text-status-critical font-medium text-xs transition"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Remote Lock Workstation</span>
                </button>
              )}
            </div>
          </div>
          )}
        </div>
      </div>

      {/* Confirmation Modal for Revoking Demo PC */}
      {confirmRevokeModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-content-primary/40 backdrop-blur-[1px]">
          <div className="bg-white border border-border rounded-lg shadow-xl max-w-md w-full p-5 space-y-4 text-xs font-sans">
            <h4 className="text-sm font-semibold text-content-primary">
              Revoke Registration for {system.system_id}?
            </h4>
            <p className="text-content-secondary leading-relaxed">
              This will immediately invalidate the device credential for <strong>{system.hostname || system.system_id}</strong>, revoke unused tokens, and disconnect the agent from sending telemetry.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmRevokeModal(false)}
                className="px-3 py-1.5 border border-border rounded-md bg-white text-content-secondary font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmRevoke}
                disabled={submitting}
                className="px-3 py-1.5 rounded-md bg-status-critical text-white font-medium"
              >
                Confirm Revoke
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2-Step Confirmation Modal for Remote Lock */}
      {confirmLockModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-content-primary/40 backdrop-blur-[1px]">
          <div className="bg-white border border-border rounded-lg shadow-xl max-w-md w-full p-6 space-y-4 text-xs font-sans animate-in zoom-in-95 duration-150">
            <div className="flex items-start space-x-3">
              <div className="p-2.5 rounded-lg bg-status-critical/10 text-status-critical shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-semibold text-content-primary">
                  Confirm Remote Workstation Lock?
                </h4>
                <p className="text-content-secondary leading-relaxed text-xs">
                  This will immediately freeze the input peripherals, lock the examination session on{' '}
                  <span className="font-semibold text-content-primary">{system.system_id}</span>, and generate an audited forensic log record.
                </p>
              </div>
            </div>

            <div className="p-3 bg-surface-subtle border border-border rounded-md space-y-1">
              <p className="text-[11px] font-medium text-content-primary">Enforcement Details:</p>
              <p className="text-[11px] text-content-secondary">Candidate: {student.name || 'Candidate'} ({student.rollNumber || 'N/A'})</p>
              <p className="text-[11px] text-content-secondary">Endpoint IP: {system.ip_address || '192.168.1.100'}</p>
              <p className="text-[11px] text-content-tertiary">Logged Under: Presidency University Invigilation Code</p>
            </div>

            <div className="flex items-center justify-end space-x-2.5 pt-2">
              <button
                onClick={() => setConfirmLockModal(false)}
                className="px-3.5 py-1.5 rounded-md bg-white hover:bg-surface-subtle border border-border text-content-secondary font-medium text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmLock}
                disabled={submitting}
                className="px-3.5 py-1.5 rounded-md bg-status-critical hover:bg-status-critical/90 text-white font-medium text-xs shadow-xs disabled:opacity-50 flex items-center space-x-1.5"
              >
                {submitting ? (
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Confirm Remote Lock</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
