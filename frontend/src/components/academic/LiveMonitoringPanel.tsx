import React, { useEffect, useState, useCallback } from 'react';
import {
  Activity,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldAlert,
  Laptop,
  Plus,
  KeyRound,
  Copy,
  Check,
  PowerOff,
  Power,
  Trash2,
  Edit3,
  Eye,
  RefreshCw,
  Building2,
  Cpu,
  AlertTriangle,
  FileText
} from 'lucide-react';
import {
  apiGetLiveMonitoring,
  apiGetLabs,
  apiCreateLab,
  apiCreateWorkstation,
  apiUpdateWorkstation,
  apiDeleteWorkstation,
  apiGetWorkstationDetails,
  apiApproveWorkstation,
  apiRejectWorkstation,
  apiDeactivateWorkstation,
  apiReactivateWorkstation,
  apiGenerateEnrollmentToken,
  apiAcknowledgeAcademicAlert,
  apiUpdateAcademicIncidentStatus,
  apiAddIncidentNote
} from '../../services/api';

interface LiveMonitoringPanelProps {
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onRefreshParent?: () => void;
}

export const LiveMonitoringPanel: React.FC<LiveMonitoringPanelProps> = ({
  onNotify,
  onRefreshParent
}) => {
  const [liveData, setLiveData] = useState<any | null>(null);
  const [labs, setLabs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals & Drawers
  const [showAddWs, setShowAddWs] = useState(false);
  const [editingWs, setEditingWs] = useState<any | null>(null);
  const [showAddLab, setShowAddLab] = useState(false);
  const [enrollmentModal, setEnrollmentModal] = useState<any | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);
  const [detailsModal, setDetailsModal] = useState<any | null>(null);
  const [investigateAlert, setInvestigateAlert] = useState<any | null>(null);
  const [analystNote, setAnalystNote] = useState('');
  const [incidentStatus, setIncidentStatus] = useState('Under Review');

  const fetchLive = useCallback(async () => {
    try {
      const [liveRes, labsRes] = await Promise.all([
        apiGetLiveMonitoring(),
        apiGetLabs()
      ]);
      setLiveData(liveRes);
      setLabs(labsRes || []);
    } catch (err: any) {
      onNotify(err.message || 'Failed to load live endpoint telemetry', 'error');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    fetchLive();
    const timer = setInterval(fetchLive, 10000);
    return () => clearInterval(timer);
  }, [fetchLive]);

  const handleOpenDetails = async (wsId: string) => {
    try {
      const data = await apiGetWorkstationDetails(wsId);
      setDetailsModal(data);
    } catch (err: any) {
      onNotify(err.message, 'error');
    }
  };

  const handleGenerateToken = async (wsId: string) => {
    try {
      const data = await apiGenerateEnrollmentToken(wsId, 60);
      setEnrollmentModal(data);
      setCopiedToken(false);
      onNotify('One-time enrollment token generated');
      fetchLive();
    } catch (err: any) {
      onNotify(err.message, 'error');
    }
  };

  const copyCommand = (text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedToken(true);
    setTimeout(() => setCopiedToken(false), 2500);
  };

  const stats = liveData?.stats || {
    totalRegisteredWorkstations: 0,
    onlineWorkstations: 0,
    offlineWorkstations: 0,
    pendingApprovals: 0,
    activeSecurityAlerts: 0,
    recentEventsCount: 0,
    demoWorkstationsCount: 0
  };

  const workstations = liveData?.workstations || [];
  const pendingQueue = liveData?.pendingQueue || [];
  const recentEvents = liveData?.recentEvents || [];
  const activeAlerts = liveData?.activeAlerts || [];
  const connectionHistory = liveData?.connectionHistory || [];

  const serverOrigin = typeof window !== 'undefined' ? window.location.origin.replace(':3000', ':5000') : 'http://127.0.0.1:5000';

  return (
    <div className="space-y-5">
      {/* Mode Separation Banner */}
      <div className="bg-brand-50/70 border border-brand-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Activity className="w-4 h-4 text-brand-primary mt-0.5 shrink-0" />
          <div>
            <p className="text-xs font-semibold text-content-primary">
              Real Endpoint Agent Telemetry Mode (Live Backend Data Only)
            </p>
            <p className="text-[11px] text-content-secondary">
              Displays only institutionally registered Windows lab workstations enrolled via one-time tokens.
              Demo Classroom PCs ({stats.demoWorkstationsCount} simulated stations in Lab 304) are strictly isolated from live telemetry.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddLab(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-border rounded-md text-xs font-medium text-content-primary hover:bg-surface-subtle transition"
          >
            <Building2 className="w-3.5 h-3.5 text-brand-primary" />
            <span>Manage Labs ({labs.length})</span>
          </button>
          <button
            onClick={() => setShowAddWs(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand-primary text-white rounded-md text-xs font-medium hover:bg-brand-primary/90 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Workstation</span>
          </button>
          <button
            onClick={fetchLive}
            title="Refresh live telemetry"
            className="p-1.5 bg-white border border-border rounded-md text-content-secondary hover:text-brand-primary transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Live Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white border border-border rounded-lg p-3.5">
          <p className="text-[11px] font-semibold uppercase text-content-tertiary">Registered Agents</p>
          <p className="text-xl font-bold text-content-primary mt-1">{loading ? '—' : stats.totalRegisteredWorkstations}</p>
        </div>
        <div className="bg-white border border-border rounded-lg p-3.5">
          <p className="text-[11px] font-semibold uppercase text-content-tertiary">Online</p>
          <p className="text-xl font-bold text-status-success mt-1">{loading ? '—' : stats.onlineWorkstations}</p>
        </div>
        <div className="bg-white border border-border rounded-lg p-3.5">
          <p className="text-[11px] font-semibold uppercase text-content-tertiary">Offline</p>
          <p className="text-xl font-bold text-content-secondary mt-1">{loading ? '—' : stats.offlineWorkstations}</p>
        </div>
        <div className="bg-white border border-border rounded-lg p-3.5">
          <p className="text-[11px] font-semibold uppercase text-content-tertiary">Pending Approval</p>
          <p className={`text-xl font-bold mt-1 ${stats.pendingApprovals > 0 ? 'text-status-warning' : 'text-content-primary'}`}>
            {loading ? '—' : stats.pendingApprovals}
          </p>
        </div>
        <div className="bg-white border border-border rounded-lg p-3.5">
          <p className="text-[11px] font-semibold uppercase text-content-tertiary">Active Alerts</p>
          <p className={`text-xl font-bold mt-1 ${stats.activeSecurityAlerts > 0 ? 'text-status-critical' : 'text-content-primary'}`}>
            {loading ? '—' : stats.activeSecurityAlerts}
          </p>
        </div>
        <div className="bg-white border border-border rounded-lg p-3.5">
          <p className="text-[11px] font-semibold uppercase text-content-tertiary">OS Audit Events</p>
          <p className="text-xl font-bold text-brand-primary mt-1">{loading ? '—' : stats.recentEventsCount}</p>
        </div>
      </div>

      {/* Pending Device Approval Queue */}
      {pendingQueue.length > 0 && (
        <div className="bg-white border border-status-warning/40 rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 bg-status-warning/10 border-b border-status-warning/30 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-status-warning" />
              <span className="text-xs font-semibold text-content-primary">
                Pending Workstation Approvals ({pendingQueue.length})
              </span>
            </div>
            <span className="text-[11px] text-content-secondary">
              Administrator approval required before endpoint telemetry is accepted
            </span>
          </div>
          <div className="divide-y divide-border">
            {pendingQueue.map((ws: any) => (
              <div key={ws.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-mono font-semibold text-content-primary">{ws.deviceId}</span>
                  <span className="text-content-secondary mx-2">•</span>
                  <span className="font-medium text-content-primary">{ws.computerName}</span>
                  <span className="text-content-tertiary ml-2">
                    ({ws.labName} {ws.roomNumber ? `Room ${ws.roomNumber}` : ''}) — {ws.osInfo}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleGenerateToken(ws.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 border border-border rounded text-[11px] font-medium hover:bg-surface-subtle"
                  >
                    <KeyRound className="w-3 h-3 text-brand-primary" />
                    <span>Enrollment Token</span>
                  </button>
                  <button
                    onClick={async () => {
                      await apiApproveWorkstation(ws.id);
                      onNotify(`Workstation ${ws.deviceId} approved for monitoring`);
                      fetchLive();
                      onRefreshParent?.();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-status-success text-white rounded text-[11px] font-medium hover:bg-status-success/90"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Approve</span>
                  </button>
                  <button
                    onClick={async () => {
                      await apiRejectWorkstation(ws.id, 'Rejected by administrator');
                      onNotify(`Workstation ${ws.deviceId} rejected`);
                      fetchLive();
                      onRefreshParent?.();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-status-critical/10 text-status-critical border border-status-critical/30 rounded text-[11px] font-medium hover:bg-status-critical/20"
                  >
                    <XCircle className="w-3 h-3" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Real Workstations Table */}
      <div className="bg-white border border-border rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-border bg-surface-subtle flex items-center justify-between">
          <div>
            <h3 className="text-xs font-semibold text-content-primary">
              Enrolled Institutional Workstations ({workstations.length})
            </h3>
            <p className="text-[11px] text-content-tertiary">
              Click Generate Token to install the Windows endpoint agent, then Approve to activate live heartbeats
            </p>
          </div>
        </div>

        {workstations.length === 0 ? (
          <div className="p-8 text-center text-xs text-content-secondary space-y-2">
            <Laptop className="w-8 h-8 text-content-tertiary mx-auto" />
            <p className="font-medium text-content-primary">No real endpoint workstations registered yet</p>
            <p className="text-[11px] text-content-tertiary max-w-md mx-auto">
              Click <strong>Add Workstation</strong> to register a college laboratory computer, issue a one-time enrollment token, and connect your authorized Windows machine.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-content-secondary">
              <thead className="bg-surface-subtle text-[10px] font-semibold uppercase text-content-tertiary border-b border-border">
                <tr>
                  <th className="py-2.5 px-3.5">Device / Hostname</th>
                  <th className="py-2.5 px-3.5">Lab & Room</th>
                  <th className="py-2.5 px-3.5">OS & Agent</th>
                  <th className="py-2.5 px-3.5">IP / MAC</th>
                  <th className="py-2.5 px-3.5">Connection & Health</th>
                  <th className="py-2.5 px-3.5">Approval</th>
                  <th className="py-2.5 px-3.5">Last Heartbeat</th>
                  <th className="py-2.5 px-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {workstations.map((ws: any) => (
                  <tr key={ws.id} className="hover:bg-surface-subtle/60">
                    <td className="py-2.5 px-3.5">
                      <div className="font-mono font-semibold text-content-primary">{ws.deviceId}</div>
                      <div className="text-[11px] text-content-tertiary">{ws.computerName}</div>
                    </td>
                    <td className="py-2.5 px-3.5">
                      <div className="text-content-primary font-medium">{ws.labName}</div>
                      <div className="text-[11px] text-content-tertiary">Room {ws.roomNumber || '—'}</div>
                    </td>
                    <td className="py-2.5 px-3.5">
                      <div className="text-[11px] text-content-primary max-w-[180px] truncate" title={ws.osInfo}>
                        {ws.osInfo || 'Pending'}
                      </div>
                      <div className="font-mono text-[10px] text-content-tertiary">
                        v{ws.agentVersion || 'not_installed'}
                      </div>
                    </td>
                    <td className="py-2.5 px-3.5 font-mono text-[11px]">
                      <div className="text-brand-primary">{ws.ipAddress}</div>
                      <div className="text-[10px] text-content-tertiary">{ws.macAddress || 'Not collected'}</div>
                    </td>
                    <td className="py-2.5 px-3.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            ws.connectionStatus === 'online' ? 'bg-status-success' : 'bg-slate-400'
                          }`}
                        />
                        <span className="font-medium capitalize text-content-primary">
                          {ws.connectionStatus}
                        </span>
                        <span className="text-[10px] text-content-tertiary">({ws.agentHealth})</span>
                      </div>
                      {ws.latestMetrics && (
                        <div className="text-[10px] text-content-tertiary mt-0.5 flex items-center gap-2">
                          <Cpu className="w-3 h-3" />
                          CPU {ws.latestMetrics.cpuPercent ?? '—'}% • RAM {ws.latestMetrics.memoryPercent ?? '—'}%
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                          ws.approvalStatus === 'approved'
                            ? 'bg-status-success/15 text-status-success'
                            : ws.approvalStatus === 'pending'
                            ? 'bg-status-warning/15 text-status-warning'
                            : 'bg-status-critical/15 text-status-critical'
                        }`}
                      >
                        {ws.approvalStatus}
                      </span>
                    </td>
                    <td className="py-2.5 px-3.5 text-[11px]">
                      {ws.lastHeartbeat ? new Date(ws.lastHeartbeat).toLocaleString() : 'Never'}
                    </td>
                    <td className="py-2.5 px-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          title="Generate One-Time Enrollment Token"
                          onClick={() => handleGenerateToken(ws.id)}
                          className="p-1.5 rounded border border-border hover:bg-brand-50 text-brand-primary"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>
                        {ws.approvalStatus === 'pending' && (
                          <button
                            title="Approve Workstation"
                            onClick={async () => {
                              await apiApproveWorkstation(ws.id);
                              onNotify(`Approved ${ws.deviceId}`);
                              fetchLive();
                            }}
                            className="p-1.5 rounded border border-status-success/40 hover:bg-status-success/10 text-status-success"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          title="View Details & Connection History"
                          onClick={() => handleOpenDetails(ws.id)}
                          className="p-1.5 rounded border border-border hover:bg-surface-subtle text-content-secondary"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          title="Edit Workstation"
                          onClick={() => setEditingWs(ws)}
                          className="p-1.5 rounded border border-border hover:bg-surface-subtle text-content-secondary"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {ws.isActive ? (
                          <button
                            title="Remotely Deactivate Agent"
                            onClick={async () => {
                              await apiDeactivateWorkstation(ws.id, 'Administrator remote deactivation');
                              onNotify(`Agent deactivated on ${ws.deviceId}`);
                              fetchLive();
                            }}
                            className="p-1.5 rounded border border-status-warning/40 hover:bg-status-warning/10 text-status-warning"
                          >
                            <PowerOff className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button
                            title="Reactivate Workstation"
                            onClick={async () => {
                              await apiReactivateWorkstation(ws.id);
                              onNotify(`Reactivated ${ws.deviceId}`);
                              fetchLive();
                            }}
                            className="p-1.5 rounded border border-status-success/40 hover:bg-status-success/10 text-status-success"
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          title="Delete Workstation"
                          onClick={async () => {
                            await apiDeleteWorkstation(ws.id);
                            onNotify(`Removed ${ws.deviceId}`);
                            fetchLive();
                          }}
                          className="p-1.5 rounded border border-status-critical/40 hover:bg-status-critical/10 text-status-critical"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Bottom Two-Column Telemetry Panels: Active AI Alerts + Recent OS Events */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* AI Anomaly Alerts & Incident Review */}
        <div className="bg-white border border-border rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-surface-subtle flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-status-critical" />
              <span className="text-xs font-semibold text-content-primary">
                Isolation Forest Anomaly Alerts ({activeAlerts.length})
              </span>
            </div>
            <span className="text-[10px] text-content-tertiary">Human analyst review required</span>
          </div>
          <div className="divide-y divide-border max-h-80 overflow-y-auto">
            {activeAlerts.length === 0 ? (
              <div className="p-6 text-center text-xs text-content-tertiary">
                No anomaly alerts generated from real workstation telemetry.
              </div>
            ) : (
              activeAlerts.map((al: any) => (
                <div key={al.id} className="p-3.5 text-xs space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold mr-2 ${
                          al.severity === 'High' || al.severity === 'Critical'
                            ? 'bg-status-critical/15 text-status-critical'
                            : 'bg-status-warning/15 text-status-warning'
                        }`}
                      >
                        {al.severity}
                      </span>
                      <span className="font-semibold text-content-primary">{al.system_id || 'Workstation'}</span>
                      <span className="text-content-tertiary ml-2 text-[11px]">
                        Score: {al.anomaly_score != null ? Number(al.anomaly_score).toFixed(3) : '—'}
                      </span>
                    </div>
                    <span className="text-[10px] uppercase font-medium px-1.5 py-0.5 rounded bg-surface-subtle border border-border">
                      {al.incident_status || al.investigation_status || 'open'}
                    </span>
                  </div>
                  <p className="text-[11px] text-content-secondary">{al.reason || al.message}</p>
                  <div className="flex items-center justify-between text-[10px] text-content-tertiary">
                    <span>{new Date(al.created_at).toLocaleString()}</span>
                    <div className="flex items-center gap-2">
                      {!al.is_acknowledged && (
                        <button
                          onClick={async () => {
                            await apiAcknowledgeAcademicAlert(al.id, 'Acknowledged via live monitoring');
                            onNotify('Alert acknowledged');
                            fetchLive();
                          }}
                          className="text-brand-primary font-medium hover:underline"
                        >
                          Acknowledge
                        </button>
                      )}
                      {al.incident_id && (
                        <button
                          onClick={() => {
                            setInvestigateAlert(al);
                            setAnalystNote('');
                            setIncidentStatus(al.incident_status || 'Under Review');
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 bg-brand-primary/10 text-brand-primary rounded font-medium hover:bg-brand-primary/20"
                        >
                          <FileText className="w-3 h-3" />
                          <span>Investigate</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Approved OS Security Events & Connection Heartbeats */}
        <div className="bg-white border border-border rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-surface-subtle flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-brand-primary" />
              <span className="text-xs font-semibold text-content-primary">
                Recent Approved OS Security Events ({recentEvents.length})
              </span>
            </div>
            <span className="text-[10px] text-content-tertiary">Logon & system audit feed</span>
          </div>
          <div className="divide-y divide-border max-h-80 overflow-y-auto">
            {recentEvents.length === 0 ? (
              <div className="p-6 text-center text-xs text-content-tertiary">
                No OS security events ingested yet from approved agents.
              </div>
            ) : (
              recentEvents.map((ev: any) => (
                <div key={ev.id} className="p-3 text-xs flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono font-semibold text-content-primary text-[11px]">
                      {ev.event_type} {ev.event_code ? `(ID ${ev.event_code})` : ''}
                    </div>
                    <div className="text-[11px] text-content-secondary">
                      {ev.system_id} • {ev.username_subject ? `Account: ${ev.username_subject}` : ev.process_name || 'OS Security Audit'}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="px-1.5 py-0.5 rounded bg-surface-subtle border border-border text-[10px] uppercase">
                      {ev.severity}
                    </span>
                    <div className="text-[10px] text-content-tertiary mt-1">
                      {new Date(ev.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Connection History Summary */}
      {connectionHistory.length > 0 && (
        <div className="bg-white border border-border rounded-lg p-4">
          <h4 className="text-xs font-semibold text-content-primary mb-2">
            Recent Workstation Heartbeat Connection Log ({connectionHistory.length})
          </h4>
          <div className="overflow-x-auto max-h-48 overflow-y-auto">
            <table className="w-full text-left text-[11px] text-content-secondary">
              <thead className="text-[10px] uppercase text-content-tertiary border-b border-border">
                <tr>
                  <th className="py-1.5 pr-3">Workstation</th>
                  <th className="py-1.5 pr-3">Health</th>
                  <th className="py-1.5 pr-3">CPU</th>
                  <th className="py-1.5 pr-3">Memory</th>
                  <th className="py-1.5 pr-3">Disk Free</th>
                  <th className="py-1.5 pr-3">IP Address</th>
                  <th className="py-1.5">Received At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {connectionHistory.slice(0, 15).map((hb: any) => (
                  <tr key={hb.id}>
                    <td className="py-1.5 pr-3 font-mono font-medium text-content-primary">{hb.system_id}</td>
                    <td className="py-1.5 pr-3 capitalize">{hb.agent_health}</td>
                    <td className="py-1.5 pr-3">{hb.cpu_percent ?? '—'}%</td>
                    <td className="py-1.5 pr-3">{hb.memory_percent ?? '—'}%</td>
                    <td className="py-1.5 pr-3">{hb.disk_free_gb != null ? `${hb.disk_free_gb} GB` : '—'}</td>
                    <td className="py-1.5 pr-3 font-mono">{hb.ip_address || '—'}</td>
                    <td className="py-1.5">{new Date(hb.received_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: ADD REAL WORKSTATION */}
      {showAddWs && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-border max-w-md w-full p-5 shadow-xl space-y-4">
            <h3 className="text-sm font-semibold text-content-primary">Register Authorized Lab Workstation</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const f = e.target as any;
                try {
                  await apiCreateWorkstation({
                    systemId: f.systemId.value.trim() || undefined,
                    hostname: f.hostname.value.trim(),
                    labId: f.labId.value || undefined,
                    roomNumber: f.roomNumber.value.trim() || undefined,
                    osInfo: f.osInfo.value.trim() || undefined,
                    ipAddress: f.ipAddress.value.trim() || undefined,
                    macAddress: f.macAddress.value.trim() || undefined,
                    dataSource: 'real_agent',
                    approvalStatus: 'pending'
                  });
                  setShowAddWs(false);
                  onNotify('Workstation registered (pending approval & agent enrollment)');
                  fetchLive();
                  onRefreshParent?.();
                } catch (err: any) {
                  onNotify(err.message, 'error');
                }
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-content-secondary mb-1">Workstation ID (optional auto-gen)</label>
                  <input name="systemId" placeholder="WS-LAB304-01" className="w-full px-3 py-1.5 border border-border rounded font-mono" />
                </div>
                <div>
                  <label className="block text-content-secondary mb-1">Computer Name *</label>
                  <input name="hostname" required placeholder="LAB304-HOST-01" className="w-full px-3 py-1.5 border border-border rounded font-mono" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-content-secondary mb-1">Assign Laboratory</label>
                  <select name="labId" className="w-full px-2.5 py-1.5 border border-border rounded bg-white">
                    <option value="">Default (Computer Lab 304)</option>
                    {labs.map((l: any) => (
                      <option key={l.id} value={l.id}>{l.lab_name} (Rm {l.room_number || '—'})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-content-secondary mb-1">Room Number</label>
                  <input name="roomNumber" placeholder="304" className="w-full px-3 py-1.5 border border-border rounded" />
                </div>
              </div>
              <div>
                <label className="block text-content-secondary mb-1">Operating System</label>
                <input name="osInfo" defaultValue="Windows 11 Pro / Education" className="w-full px-3 py-1.5 border border-border rounded" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-content-secondary mb-1">IP Address (optional)</label>
                  <input name="ipAddress" placeholder="192.168.1.50" className="w-full px-3 py-1.5 border border-border rounded font-mono" />
                </div>
                <div>
                  <label className="block text-content-secondary mb-1">Authorized MAC (optional)</label>
                  <input name="macAddress" placeholder="AA:BB:CC:DD:EE:FF" className="w-full px-3 py-1.5 border border-border rounded font-mono" />
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddWs(false)} className="px-3 py-1.5 border border-border rounded">Cancel</button>
                <button type="submit" className="px-3 py-1.5 bg-brand-primary text-white rounded font-medium">Register Workstation</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT WORKSTATION */}
      {editingWs && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-border max-w-md w-full p-5 shadow-xl space-y-4">
            <h3 className="text-sm font-semibold text-content-primary">Edit Workstation {editingWs.deviceId}</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const f = e.target as any;
                try {
                  await apiUpdateWorkstation(editingWs.id, {
                    hostname: f.hostname.value.trim(),
                    labId: f.labId.value || undefined,
                    roomNumber: f.roomNumber.value.trim(),
                    osInfo: f.osInfo.value.trim(),
                    ipAddress: f.ipAddress.value.trim(),
                    macAddress: f.macAddress.value.trim()
                  });
                  setEditingWs(null);
                  onNotify('Workstation updated');
                  fetchLive();
                } catch (err: any) {
                  onNotify(err.message, 'error');
                }
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-content-secondary mb-1">Computer Name</label>
                <input name="hostname" defaultValue={editingWs.computerName} required className="w-full px-3 py-1.5 border border-border rounded font-mono" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-content-secondary mb-1">Laboratory</label>
                  <select name="labId" defaultValue={editingWs.labId || ''} className="w-full px-2.5 py-1.5 border border-border rounded bg-white">
                    <option value="">Default</option>
                    {labs.map((l: any) => (
                      <option key={l.id} value={l.id}>{l.lab_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-content-secondary mb-1">Room Number</label>
                  <input name="roomNumber" defaultValue={editingWs.roomNumber || ''} className="w-full px-3 py-1.5 border border-border rounded" />
                </div>
              </div>
              <div>
                <label className="block text-content-secondary mb-1">Operating System</label>
                <input name="osInfo" defaultValue={editingWs.osInfo || ''} className="w-full px-3 py-1.5 border border-border rounded" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-content-secondary mb-1">IP Address</label>
                  <input name="ipAddress" defaultValue={editingWs.ipAddress || ''} className="w-full px-3 py-1.5 border border-border rounded font-mono" />
                </div>
                <div>
                  <label className="block text-content-secondary mb-1">Authorized MAC</label>
                  <input name="macAddress" defaultValue={editingWs.macAddress || ''} className="w-full px-3 py-1.5 border border-border rounded font-mono" />
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setEditingWs(null)} className="px-3 py-1.5 border border-border rounded">Cancel</button>
                <button type="submit" className="px-3 py-1.5 bg-brand-primary text-white rounded font-medium">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: MANAGE / ADD LABORATORY */}
      {showAddLab && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-border max-w-md w-full p-5 shadow-xl space-y-4">
            <h3 className="text-sm font-semibold text-content-primary">Laboratories & Rooms</h3>
            <div className="max-h-40 overflow-y-auto divide-y divide-border border border-border rounded text-xs">
              {labs.map((l: any) => (
                <div key={l.id} className="px-3 py-2 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-content-primary">{l.lab_name}</div>
                    <div className="text-[11px] text-content-tertiary">Room {l.room_number || '—'} • {l.department}</div>
                  </div>
                  <span className="text-[11px] font-mono">{l.realWorkstations || 0} agents</span>
                </div>
              ))}
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const f = e.target as any;
                try {
                  await apiCreateLab({
                    labName: f.labName.value,
                    roomNumber: f.roomNumber.value,
                    department: f.department.value,
                    capacity: Number(f.capacity.value) || 30
                  });
                  onNotify('Laboratory created');
                  fetchLive();
                  f.reset();
                } catch (err: any) {
                  onNotify(err.message, 'error');
                }
              }}
              className="space-y-2.5 text-xs pt-2 border-t border-border"
            >
              <div className="font-semibold text-content-primary">Add New Laboratory</div>
              <div className="grid grid-cols-2 gap-2">
                <input name="labName" required placeholder="AI Security Lab 202" className="px-3 py-1.5 border border-border rounded" />
                <input name="roomNumber" required placeholder="202" className="px-3 py-1.5 border border-border rounded" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input name="department" defaultValue="Computer Applications (MCA)" className="px-3 py-1.5 border border-border rounded" />
                <input name="capacity" type="number" defaultValue={30} className="px-3 py-1.5 border border-border rounded" />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddLab(false)} className="px-3 py-1.5 border border-border rounded">Close</button>
                <button type="submit" className="px-3 py-1.5 bg-brand-primary text-white rounded font-medium">Create Lab</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ONE-TIME ENROLLMENT TOKEN DISPLAY (SHOWN ONCE) */}
      {enrollmentModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-border max-w-lg w-full p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-content-primary">
                One-Time Agent Enrollment Token — {enrollmentModal.systemId}
              </h3>
              <span className="text-[10px] px-2 py-0.5 rounded bg-status-warning/15 text-status-warning font-semibold">
                SHOWN ONCE
              </span>
            </div>
            <p className="text-xs text-content-secondary">
              Run this command on the authorized Windows lab workstation. Only the SHA-256 hash is stored on the server; this plaintext token expires at{' '}
              <span className="font-mono">{new Date(enrollmentModal.expiresAt).toLocaleTimeString()}</span>.
            </p>
            <div className="bg-slate-900 text-slate-100 p-3 rounded-md font-mono text-[11px] break-all">
              node agent/cybermind_agent.js --enroll {enrollmentModal.enrollmentToken} --server {serverOrigin}
            </div>
            <div className="flex items-center justify-between pt-1">
              <button
                onClick={() => copyCommand(`node agent/cybermind_agent.js --enroll ${enrollmentModal.enrollmentToken} --server ${serverOrigin}`)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand-50 border border-brand-200 text-brand-primary rounded text-xs font-medium"
              >
                {copiedToken ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedToken ? 'Copied Command' : 'Copy Install Command'}</span>
              </button>
              <button
                onClick={() => setEnrollmentModal(null)}
                className="px-3 py-1.5 bg-brand-primary text-white rounded text-xs font-medium"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: WORKSTATION DETAILS & CONNECTION HISTORY */}
      {detailsModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-border max-w-2xl w-full p-5 shadow-xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-semibold text-content-primary">
                  Workstation Telemetry & Audit Details — {detailsModal.workstation.system_id}
                </h3>
                <p className="text-[11px] text-content-tertiary">
                  {detailsModal.workstation.hostname} • {detailsModal.workstation.lab_name} (Room {detailsModal.workstation.room_number || '—'})
                </p>
              </div>
              <button onClick={() => setDetailsModal(null)} className="text-xs px-2.5 py-1 border border-border rounded">Close</button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div><span className="text-content-tertiary block text-[10px]">OS</span><span className="font-medium">{detailsModal.workstation.os_info || '—'}</span></div>
              <div><span className="text-content-tertiary block text-[10px]">IP / MAC</span><span className="font-mono">{detailsModal.workstation.last_ip || detailsModal.workstation.ip_address}</span></div>
              <div><span className="text-content-tertiary block text-[10px]">Agent Version</span><span className="font-mono">{detailsModal.workstation.agent_version}</span></div>
              <div><span className="text-content-tertiary block text-[10px]">Connection</span><span className="font-semibold capitalize">{detailsModal.workstation.connection_status}</span></div>
              <div><span className="text-content-tertiary block text-[10px]">Approval</span><span className="font-semibold capitalize">{detailsModal.workstation.approval_status}</span></div>
              <div><span className="text-content-tertiary block text-[10px]">Registered</span><span>{detailsModal.workstation.registered_at ? new Date(detailsModal.workstation.registered_at).toLocaleString() : '—'}</span></div>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-content-primary mb-1.5">Recent Heartbeats ({detailsModal.heartbeats?.length || 0})</h4>
              <div className="border border-border rounded divide-y divide-border text-[11px] max-h-36 overflow-y-auto">
                {(detailsModal.heartbeats || []).map((hb: any) => (
                  <div key={hb.id} className="px-3 py-1.5 flex justify-between">
                    <span>{hb.agent_health} • CPU {hb.cpu_percent ?? '—'}% • Mem {hb.memory_percent ?? '—'}%</span>
                    <span className="text-content-tertiary">{new Date(hb.received_at).toLocaleString()}</span>
                  </div>
                ))}
                {(detailsModal.heartbeats || []).length === 0 && <div className="p-3 text-content-tertiary">No heartbeats received yet.</div>}
              </div>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-content-primary mb-1.5">Recent Security Events ({detailsModal.events?.length || 0})</h4>
              <div className="border border-border rounded divide-y divide-border text-[11px] max-h-36 overflow-y-auto">
                {(detailsModal.events || []).map((ev: any) => (
                  <div key={ev.id} className="px-3 py-1.5 flex justify-between">
                    <span className="font-mono">{ev.event_category} {ev.event_code ? `(${ev.event_code})` : ''}</span>
                    <span className="text-content-tertiary">{new Date(ev.timestamp).toLocaleString()}</span>
                  </div>
                ))}
                {(detailsModal.events || []).length === 0 && <div className="p-3 text-content-tertiary">No OS audit events recorded yet.</div>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: INCIDENT INVESTIGATION NOTES & RESOLUTION */}
      {investigateAlert && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-border max-w-md w-full p-5 shadow-xl space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-content-primary">
              Investigate Anomaly Alert — {investigateAlert.system_id}
            </h3>
            <p className="text-[11px] text-content-secondary bg-surface-subtle p-2.5 rounded border border-border">
              {investigateAlert.reason || investigateAlert.message}
            </p>
            <div>
              <label className="block text-content-secondary mb-1">Investigation Status</label>
              <select
                value={incidentStatus}
                onChange={(e) => setIncidentStatus(e.target.value)}
                className="w-full px-3 py-1.5 border border-border rounded bg-white"
              >
                <option value="Under Review">Under Review / Investigating</option>
                <option value="Confirmed">Confirmed Security Incident</option>
                <option value="False Positive">False Positive (Benign)</option>
                <option value="Resolved">Resolved</option>
              </select>
            </div>
            <div>
              <label className="block text-content-secondary mb-1">Analyst Investigation Note</label>
              <textarea
                rows={3}
                value={analystNote}
                onChange={(e) => setAnalystNote(e.target.value)}
                placeholder="Document correlated logon evidence, workstation maintenance context, or resolution summary..."
                className="w-full px-3 py-1.5 border border-border rounded"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button onClick={() => setInvestigateAlert(null)} className="px-3 py-1.5 border border-border rounded">Cancel</button>
              <button
                onClick={async () => {
                  try {
                    await apiUpdateAcademicIncidentStatus(investigateAlert.incident_id, incidentStatus, analystNote || 'Reviewed by analyst');
                    if (analystNote.trim()) {
                      await apiAddIncidentNote(investigateAlert.incident_id, analystNote.trim());
                    }
                    setInvestigateAlert(null);
                    onNotify(`Incident updated to ${incidentStatus}`);
                    fetchLive();
                    onRefreshParent?.();
                  } catch (err: any) {
                    onNotify(err.message, 'error');
                  }
                }}
                className="px-3 py-1.5 bg-brand-primary text-white rounded font-medium"
              >
                Save Investigation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
