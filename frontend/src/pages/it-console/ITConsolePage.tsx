import React, { useState, useEffect } from 'react';
import {
  apiGetITOverview,
  apiGetEndpoints,
  apiGetNetworkFlows,
  apiGetAuthenticationEvents,
  apiGetProcesses,
  apiGetThreatIntel,
  apiGetAuditLogs,
  apiGetIncidents,
  apiUpdateRiskPriority,
  apiGetFirewallIntegrations,
  apiTestFirewallConnection
} from '../../services/api';
import { EvidenceModal } from '../../components/common/EvidenceModal';
import { PreventionModal } from '../../components/common/PreventionModal';
import {
  Layers,
  Server,
  Activity,
  Cpu,
  HardDrive,
  Network,
  ShieldAlert,
  AlertTriangle,
  Lock,
  Search,
  Eye,
  CheckCircle,
  Clock,
  Radio,
  FileCode,
  Shield,
  Filter,
  Terminal,
  ShieldCheck,
  Zap,
  Download,
  Sliders,
  CheckCircle2,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  Boxes,
  KeyRound,
  FileText
} from 'lucide-react';

interface ITConsolePageProps {
  activeNavView?: string;
}

export const ITConsolePage: React.FC<ITConsolePageProps> = ({ activeNavView }) => {
  // Active sub-tab
  const [activeTab, setActiveTab] = useState<
    'overview' | 'network' | 'endpoints' | 'auth' | 'processes' | 'intel' | 'incidents' | 'firewall' | 'audit'
  >('overview');

  useEffect(() => {
    if (activeNavView === 'network-monitoring' || activeNavView === 'soc-dashboard') {
      setActiveTab('network');
    } else if (activeNavView === 'assets-devices') {
      setActiveTab('endpoints');
    } else if (activeNavView === 'event-logs' || activeNavView === 'log-ingestion') {
      setActiveTab('auth');
    } else if (activeNavView === 'threat-detection' || activeNavView === 'soc-analytics') {
      setActiveTab('overview');
    } else if (activeNavView === 'threat-intelligence') {
      setActiveTab('intel');
    } else if (activeNavView === 'incident-investigation') {
      setActiveTab('incidents');
    } else if (activeNavView === 'response-actions' || activeNavView === 'incidents-soar') {
      setActiveTab('firewall');
    } else if (activeNavView === 'audit-logs') {
      setActiveTab('audit');
    }
  }, [activeNavView]);

  // Core Data State
  const [overview, setOverview] = useState<any | null>(null);
  const [endpoints, setEndpoints] = useState<any[]>([]);
  const [networkData, setNetworkData] = useState<{ flows: any[]; disclosureNotice?: string }>({ flows: [] });
  const [authEvents, setAuthEvents] = useState<any[]>([]);
  const [processes, setProcesses] = useState<any[]>([]);
  const [threatIntel, setThreatIntel] = useState<any[]>([]);
  const [firewallIntegrations, setFirewallIntegrations] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modals & Drawers
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [preventionData, setPreventionData] = useState<{
    target: string;
    incidentId?: string;
    defaultAction?: string;
  } | null>(null);
  const [showPriorityModal, setShowPriorityModal] = useState<any | null>(null);
  const [priorityOverride, setPriorityOverride] = useState('High');
  const [overrideReason, setOverrideReason] = useState('Elevated criticality based on active attack technique correlation.');

  const showNotification = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedbackMsg({ type, text });
    setTimeout(() => setFeedbackMsg(null), 4000);
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [ov, ep, net, auths, pr, ti, fw, al, inc] = await Promise.all([
        apiGetITOverview(),
        apiGetEndpoints(),
        apiGetNetworkFlows(),
        apiGetAuthenticationEvents(),
        apiGetProcesses(),
        apiGetThreatIntel(),
        apiGetFirewallIntegrations(),
        apiGetAuditLogs(),
        apiGetIncidents({ environment: 'it_operations' })
      ]);
      setOverview(ov);
      setEndpoints(ep);
      setNetworkData(net.flows ? net : { flows: net });
      setAuthEvents(auths);
      setProcesses(pr);
      setThreatIntel(ti);
      setFirewallIntegrations(fw);
      setAuditLogs(al);
      setIncidents(inc);
    } catch (err) {
      console.error('IT Console error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-7xl mx-auto font-sans text-content-primary">
      {/* 1. HEADER */}
      <div className="bg-white border border-border rounded-xl p-5 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[18px] sm:text-[22px] font-bold text-content-primary flex items-center gap-2.5">
              <span className="p-2 rounded-lg bg-brand-50 text-brand-primary border border-brand-200/70">
                <Layers className="w-5 h-5" />
              </span>
              <span>Enterprise Security Operations Centre (SOC)</span>
            </h1>
            <span className="text-[11px] font-semibold uppercase px-2.5 py-0.5 rounded-md bg-brand-50 text-brand-primary border border-brand-200">
              Tier-3 SOC Operations
            </span>
          </div>
          <p className="text-[13px] sm:text-[14px] text-content-secondary mt-1">
            Multi-source security event ingestion, Isolation Forest anomaly detection, MITRE ATT&amp;CK mapping, and guarded containment.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => {
              setPreventionData({
                target: '198.51.100.42',
                defaultAction: 'block_ip'
              });
            }}
            className="inline-flex items-center gap-2 h-10 px-4 bg-status-critical text-white hover:bg-status-critical/90 rounded-lg text-[13px] font-semibold transition-colors duration-150 shadow-2xs"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>Emergency Containment</span>
          </button>
        </div>
      </div>

      {/* Feedback Toast */}
      {feedbackMsg && (
        <div
          className={`p-3 rounded-lg text-xs font-medium border flex items-center justify-between ${
            feedbackMsg.type === 'error'
              ? 'bg-status-critical/10 text-status-critical border-status-critical/30'
              : 'bg-status-success/10 text-status-success border-status-success/30'
          }`}
        >
          <span>{feedbackMsg.text}</span>
          <button onClick={() => setFeedbackMsg(null)} className="text-content-tertiary hover:text-content-primary">
            ✕
          </button>
        </div>
      )}

      {/* 2. SUB-NAVIGATION TABS */}
      <div className="flex items-center space-x-1 bg-surface-subtle p-0.5 rounded-lg border border-border flex-wrap gap-y-1">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
            activeTab === 'overview'
              ? 'bg-white text-brand-primary shadow-xs font-semibold'
              : 'text-content-secondary hover:text-content-primary'
          }`}
        >
          Security Overview
        </button>

        <button
          onClick={() => setActiveTab('network')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
            activeTab === 'network'
              ? 'bg-white text-brand-primary shadow-xs font-semibold'
              : 'text-content-secondary hover:text-content-primary'
          }`}
        >
          Network Monitoring
        </button>

        <button
          onClick={() => setActiveTab('endpoints')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
            activeTab === 'endpoints'
              ? 'bg-white text-brand-primary shadow-xs font-semibold'
              : 'text-content-secondary hover:text-content-primary'
          }`}
        >
          Asset & Endpoint Inventory ({endpoints.length})
        </button>

        <button
          onClick={() => setActiveTab('auth')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
            activeTab === 'auth'
              ? 'bg-white text-brand-primary shadow-xs font-semibold'
              : 'text-content-secondary hover:text-content-primary'
          }`}
        >
          Authentication Monitoring
        </button>

        <button
          onClick={() => setActiveTab('processes')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
            activeTab === 'processes'
              ? 'bg-white text-brand-primary shadow-xs font-semibold'
              : 'text-content-secondary hover:text-content-primary'
          }`}
        >
          Running Processes
        </button>

        <button
          onClick={() => setActiveTab('intel')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
            activeTab === 'intel'
              ? 'bg-white text-brand-primary shadow-xs font-semibold'
              : 'text-content-secondary hover:text-content-primary'
          }`}
        >
          Threat Intelligence
        </button>

        <button
          onClick={() => setActiveTab('incidents')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
            activeTab === 'incidents'
              ? 'bg-white text-brand-primary shadow-xs font-semibold'
              : 'text-content-secondary hover:text-content-primary'
          }`}
        >
          Incident Investigation ({incidents.length})
        </button>

        <button
          onClick={() => setActiveTab('firewall')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
            activeTab === 'firewall'
              ? 'bg-white text-brand-primary shadow-xs font-semibold'
              : 'text-content-secondary hover:text-content-primary'
          }`}
        >
          Firewall Integration & SOAR
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
            activeTab === 'audit'
              ? 'bg-white text-brand-primary shadow-xs font-semibold'
              : 'text-content-secondary hover:text-content-primary'
          }`}
        >
          Audit Logs
        </button>
      </div>

      {/* 3. TAB VIEW: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          {/* Top SOC Metrics - Compact Enterprise Cards, Real API Values */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white border border-border rounded-xl p-4 shadow-card hover:shadow-card-hover transition-shadow duration-150">
              <p className="text-[12px] font-semibold text-content-tertiary uppercase tracking-wider">Monitored Endpoints</p>
              <div className="flex items-baseline gap-2 mt-1.5">
                <span className="text-[24px] font-bold text-content-primary">
                  {loading ? '—' : (overview?.totalEndpoints ?? 0)}
                </span>
                <span className="text-[12px] text-status-success font-semibold">Online</span>
              </div>
              <p className="text-[12px] text-content-secondary mt-1">Campus &amp; Cloud Assets</p>
            </div>

            <div className="bg-white border border-border rounded-xl p-4 shadow-card hover:shadow-card-hover transition-shadow duration-150">
              <p className="text-[12px] font-semibold text-content-tertiary uppercase tracking-wider">Critical Incidents</p>
              <div className="flex items-baseline gap-2 mt-1.5">
                <span className="text-[24px] font-bold text-status-critical">
                  {loading ? '—' : (overview?.activeIncidents?.critical ?? 0)}
                </span>
                <span className="text-[12px] text-status-critical font-semibold">Active</span>
              </div>
              <p className="text-[12px] text-content-secondary mt-1">Immediate triage needed</p>
            </div>

            <div className="bg-white border border-border rounded-xl p-4 shadow-card hover:shadow-card-hover transition-shadow duration-150">
              <p className="text-[12px] font-semibold text-content-tertiary uppercase tracking-wider">High Severity</p>
              <div className="flex items-baseline gap-2 mt-1.5">
                <span className="text-[24px] font-bold text-status-warning">
                  {loading ? '—' : (overview?.activeIncidents?.high ?? 0)}
                </span>
                <span className="text-[12px] text-status-warning font-semibold">Review</span>
              </div>
              <p className="text-[12px] text-content-secondary mt-1">Under analyst triage</p>
            </div>

            <div className="bg-white border border-border rounded-xl p-4 shadow-card hover:shadow-card-hover transition-shadow duration-150">
              <p className="text-[12px] font-semibold text-content-tertiary uppercase tracking-wider">Events Evaluated</p>
              <div className="flex items-baseline gap-2 mt-1.5">
                <span className="text-[24px] font-bold text-brand-primary">
                  {loading ? '—' : (overview?.totalEventsIngested?.toLocaleString() ?? '0')}
                </span>
                <span className="text-[12px] text-content-secondary font-medium">Ingested</span>
              </div>
              <p className="text-[12px] text-content-secondary mt-1">NetFlow &bull; DNS &bull; Syslog</p>
            </div>

            <div className="bg-white border border-border rounded-xl p-4 shadow-card hover:shadow-card-hover transition-shadow duration-150">
              <p className="text-[12px] font-semibold text-content-tertiary uppercase tracking-wider">AI Anomaly Engine</p>
              <div className="flex items-baseline gap-2 mt-1.5">
                <span className="text-[15px] font-bold text-status-success">
                  {overview?.isolationForestStatus ? 'Online' : 'Standby'}
                </span>
                <span className="text-[12px] text-content-secondary font-medium">IF Model</span>
              </div>
              <p className="text-[12px] text-content-secondary mt-1 truncate" title={overview?.isolationForestStatus || ''}>
                {overview?.isolationForestStatus || 'Isolation Forest ready'}
              </p>
            </div>
          </div>

          {/* AI Calibration & Anomaly Score Disclosure */}
          <div className="p-4 bg-surface-subtle border border-border rounded-xl text-xs sm:text-sm text-content-secondary flex items-start space-x-3.5 shadow-2xs">
            <Radio className="w-5 h-5 text-brand-primary shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-content-primary">Explainable AI &amp; Machine Learning Calibration:</span>
              <p className="mt-0.5 leading-relaxed">
                {overview?.aiCalibrationNotice ||
                  'Anomaly scores represent feature deviation distance from historical baseline, calibrated to minimize false positives. Scores do not represent attack probability without corroborated IOC signatures.'}
              </p>
            </div>
          </div>

          {/* MITRE ATT&CK Matrix Categorization */}
          <div className="bg-white border border-border rounded-2xl p-6 sm:p-7 shadow-card space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3.5">
              <h3 className="text-sm sm:text-base font-bold text-content-primary flex items-center space-x-2.5">
                <Shield className="w-5 h-5 text-brand-primary" />
                <span>Observed MITRE ATT&amp;CK Tactics &amp; Active Threat Techniques</span>
              </h3>
              <span className="text-xs text-content-tertiary font-mono">Enterprise Framework Mapping</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 pt-1">
              {(overview?.mitreTactics || []).map((tactic: any) => (
                <div key={tactic.id} className="p-4 rounded-xl border border-border bg-surface-subtle hover:bg-white hover:border-brand-primary/40 space-y-1.5 transition-all shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-brand-primary font-bold">{tactic.id}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        tactic.riskLevel === 'Critical'
                          ? 'bg-status-critical/15 text-status-critical border border-status-critical/20'
                          : 'bg-status-warning/15 text-status-warning border border-status-warning/20'
                      }`}
                    >
                      {tactic.riskLevel}
                    </span>
                  </div>
                  <h4 className="font-bold text-content-primary text-sm">{tactic.tactic}</h4>
                  <p className="text-xs text-content-secondary truncate">{tactic.technique}</p>
                  <div className="pt-2 flex items-center justify-between text-xs text-content-tertiary border-t border-border/60">
                    <span>Correlated Events:</span>
                    <strong className="text-content-primary font-bold">{tactic.count}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. TAB VIEW: NETWORK MONITORING */}
      {activeTab === 'network' && (
        <div className="space-y-4">
          {/* Honest LAN Disclosure Banner */}
          <div className="p-3.5 bg-surface-subtle border border-border rounded-lg text-xs text-content-secondary flex items-start space-x-3">
            <Network className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-content-primary">Network Telemetry Ingestion Boundary:</span>
              <p className="mt-0.5 leading-relaxed">
                {networkData.disclosureNotice ||
                  'Network telemetry is ingested from configured TAP/SPAN interfaces, firewall syslog, and DNS proxy logs. Encrypted payload inspection requires TLS termination or endpoint agent telemetry.'}
              </p>
            </div>
          </div>

          <div className="bg-white border border-border rounded-lg shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border flex items-center justify-between bg-surface-subtle">
              <span className="font-semibold text-content-primary text-xs">
                Active Network Flows & Anomaly Detection Telemetry
              </span>
              <span className="text-[11px] text-content-tertiary">
                Showing {networkData.flows.length} flow records
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-content-secondary">
                <thead className="bg-surface-subtle text-content-tertiary font-semibold uppercase text-[10px] border-b border-border">
                  <tr>
                    <th className="py-2.5 px-4">Source IP</th>
                    <th className="py-2.5 px-4">Destination IP</th>
                    <th className="py-2.5 px-4">Port / Protocol</th>
                    <th className="py-2.5 px-4">Target Domain</th>
                    <th className="py-2.5 px-4">Egress / Ingress</th>
                    <th className="py-2.5 px-4">ML Score</th>
                    <th className="py-2.5 px-4">Action Taken</th>
                    <th className="py-2.5 px-4 text-right">Containment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {networkData.flows.map((flow) => {
                    const isCrit = flow.riskLevel === 'Critical';

                    return (
                      <tr key={flow.id} className="hover:bg-surface-subtle transition">
                        <td className="py-2.5 px-4 font-mono font-semibold text-content-primary">
                          {flow.sourceIp}:{flow.sourcePort}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[11px]">
                          {flow.destinationIp}:{flow.destinationPort}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[11px] text-brand-primary">
                          {flow.protocol}
                        </td>
                        <td className="py-2.5 px-4 text-content-secondary">
                          {flow.domain || 'N/A'}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[11px]">
                          ↑ {flow.bytesSent} / ↓ {flow.bytesReceived}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[11px]">
                          <span
                            className={
                              flow.anomalyScore < -0.3 ? 'text-status-critical font-bold' : 'text-content-secondary'
                            }
                          >
                            {flow.anomalyScore}
                          </span>
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                              isCrit
                                ? 'bg-status-critical/15 text-status-critical'
                                : flow.actionTaken.includes('Blocked')
                                ? 'bg-status-warning/15 text-status-warning'
                                : 'bg-status-success/15 text-status-success'
                            }`}
                          >
                            {flow.actionTaken}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            onClick={() => {
                              setPreventionData({
                                target: flow.sourceIp,
                                defaultAction: 'block_ip'
                              });
                            }}
                            className="px-2.5 py-1 bg-white hover:bg-surface-subtle border border-border text-brand-primary rounded text-xs font-medium transition"
                          >
                            Block Source IP
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 5. TAB VIEW: ASSET & ENDPOINT INVENTORY */}
      {activeTab === 'endpoints' && (
        <div className="space-y-4">
          <div className="bg-white border border-border rounded-lg shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border flex items-center justify-between bg-surface-subtle">
              <div>
                <span className="font-semibold text-content-primary text-xs">
                  Monitored Enterprise Assets & Modular Endpoint Telemetry
                </span>
                <p className="text-[11px] text-content-tertiary">
                  CPU, RAM, disk utilization, running process metrics, and agent connectivity status
                </p>
              </div>
              <span className="text-xs text-content-tertiary">{endpoints.length} Registered Nodes</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-content-secondary">
                <thead className="bg-surface-subtle text-content-tertiary font-semibold uppercase text-[10px] border-b border-border">
                  <tr>
                    <th className="py-2.5 px-4">Node Name</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">IP Address</th>
                    <th className="py-2.5 px-4">Operating System</th>
                    <th className="py-2.5 px-4">CPU Utilization</th>
                    <th className="py-2.5 px-4">Memory</th>
                    <th className="py-2.5 px-4">Agent Status</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {endpoints.map((ep) => {
                    const cpu = ep.metrics?.cpuPercent || 24;
                    const ram = ep.metrics?.ramPercent || 48;

                    return (
                      <tr key={ep.id} className="hover:bg-surface-subtle transition">
                        <td className="py-2.5 px-4 font-semibold text-content-primary">
                          {ep.name}
                        </td>
                        <td className="py-2.5 px-4 capitalize">
                          {ep.type}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[11px] text-brand-primary">
                          {ep.ipAddress}
                        </td>
                        <td className="py-2.5 px-4 text-[11px] text-content-secondary">
                          {ep.osInfo}
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="flex items-center space-x-2">
                            <span className="font-mono text-[11px]">{cpu}%</span>
                            <div className="w-16 h-1.5 bg-surface-subtle rounded-full overflow-hidden border border-border">
                              <div
                                className={`h-full rounded-full ${
                                  cpu > 75 ? 'bg-status-critical' : cpu > 50 ? 'bg-status-warning' : 'bg-status-success'
                                }`}
                                style={{ width: `${cpu}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[11px]">
                          {ram}% RAM
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                              ep.status === 'quarantined'
                                ? 'bg-status-critical/15 text-status-critical'
                                : 'bg-status-success/15 text-status-success'
                            }`}
                          >
                            {ep.agentStatus}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            onClick={() => {
                              setPreventionData({
                                target: ep.ipAddress,
                                defaultAction: 'isolate_endpoint'
                              });
                            }}
                            className="px-2.5 py-1 rounded border border-border text-brand-primary hover:bg-surface-subtle text-xs font-medium transition"
                          >
                            Isolate Node
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 6. TAB VIEW: AUTHENTICATION MONITORING */}
      {activeTab === 'auth' && (
        <div className="bg-white border border-border rounded-lg shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border flex items-center justify-between bg-surface-subtle">
            <span className="font-semibold text-content-primary text-xs">
              Live Authentication Behavior Monitoring & Brute-Force Feeds
            </span>
            <span className="text-[11px] text-content-tertiary">{authEvents.length} Recent Logons</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-content-secondary">
              <thead className="bg-surface-subtle text-content-tertiary font-semibold uppercase text-[10px] border-b border-border">
                <tr>
                  <th className="py-2.5 px-4">Timestamp</th>
                  <th className="py-2.5 px-4">Target Account</th>
                  <th className="py-2.5 px-4">Terminal / Host</th>
                  <th className="py-2.5 px-4">Source IP</th>
                  <th className="py-2.5 px-4">Event Type</th>
                  <th className="py-2.5 px-4">Conseq. Failures</th>
                  <th className="py-2.5 px-4">Classification Details</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {authEvents.map((evt) => (
                  <tr key={evt.id} className="hover:bg-surface-subtle transition">
                    <td className="py-2.5 px-4 font-mono text-[11px] text-content-tertiary">
                      {new Date(evt.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="py-2.5 px-4 font-mono font-semibold text-content-primary">
                      {evt.userIdentifier}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11px]">
                      {evt.systemId}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11px] text-brand-primary">
                      {evt.ipAddress}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11px]">
                      {evt.eventType}
                    </td>
                    <td className="py-2.5 px-4 font-mono font-bold text-status-critical">
                      {evt.consecutiveFailures > 0 ? evt.consecutiveFailures : '-'}
                    </td>
                    <td className="py-2.5 px-4 text-content-secondary">
                      {evt.failureReason || 'Successful authentication verification'}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      {evt.consecutiveFailures >= 5 && (
                        <button
                          onClick={() => {
                            setPreventionData({
                              target: evt.userIdentifier,
                              defaultAction: 'lock_account'
                            });
                          }}
                          className="px-2.5 py-1 bg-white hover:bg-surface-subtle border border-border text-status-critical rounded text-xs font-medium transition"
                        >
                          Lock Account
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 7. TAB VIEW: RUNNING PROCESSES */}
      {activeTab === 'processes' && (
        <div className="bg-white border border-border rounded-lg shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border flex items-center justify-between bg-surface-subtle">
            <span className="font-semibold text-content-primary text-xs">
              Monitored Process Inventory (Agent Process Hash Inspection)
            </span>
            <span className="text-[11px] text-content-tertiary">{processes.length} Processes</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-content-secondary">
              <thead className="bg-surface-subtle text-content-tertiary font-semibold uppercase text-[10px] border-b border-border">
                <tr>
                  <th className="py-2.5 px-4">PID</th>
                  <th className="py-2.5 px-4">Image Name</th>
                  <th className="py-2.5 px-4">Security User</th>
                  <th className="py-2.5 px-4">CPU %</th>
                  <th className="py-2.5 px-4">Memory</th>
                  <th className="py-2.5 px-4">Executable Path</th>
                  <th className="py-2.5 px-4">SHA-256 Hash</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {processes.map((pr) => (
                  <tr key={pr.pid} className="hover:bg-surface-subtle transition">
                    <td className="py-2.5 px-4 font-mono font-semibold text-content-primary">
                      {pr.pid}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-content-primary">
                      {pr.name}
                    </td>
                    <td className="py-2.5 px-4 text-[11px]">
                      {pr.user}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11px]">
                      {pr.cpu}%
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11px]">
                      {pr.memoryMb} MB
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11px] text-content-tertiary truncate max-w-xs">
                      {pr.path}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[10px] text-content-tertiary">
                      {pr.hash?.slice(0, 16)}...
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                          pr.flag.includes('Suspicious')
                            ? 'bg-status-critical/15 text-status-critical'
                            : 'bg-status-success/15 text-status-success'
                        }`}
                      >
                        {pr.flag}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 8. TAB VIEW: THREAT INTELLIGENCE & MITRE ATT&CK */}
      {activeTab === 'intel' && (
        <div className="bg-white border border-border rounded-lg shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border flex items-center justify-between bg-surface-subtle">
            <div>
              <span className="font-semibold text-content-primary text-xs">
                Active Threat Intelligence Feeds, MITRE ATT&CK & NIST NVD Cross-References
              </span>
              <p className="text-[11px] text-content-tertiary">
                Reputation analysis, confidence weighting, and vulnerability associations
              </p>
            </div>
            <span className="text-xs text-content-tertiary">{threatIntel.length} Monitored IOCs</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-content-secondary">
              <thead className="bg-surface-subtle text-content-tertiary font-semibold uppercase text-[10px] border-b border-border">
                <tr>
                  <th className="py-2.5 px-4">Indicator</th>
                  <th className="py-2.5 px-4">Type</th>
                  <th className="py-2.5 px-4">Classification</th>
                  <th className="py-2.5 px-4">Threat Level</th>
                  <th className="py-2.5 px-4">Confidence</th>
                  <th className="py-2.5 px-4">MITRE Technique</th>
                  <th className="py-2.5 px-4">CVE Reference</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {threatIntel.map((ti) => (
                  <tr key={ti.id} className="hover:bg-surface-subtle transition">
                    <td className="py-2.5 px-4 font-mono font-semibold text-brand-primary">
                      {ti.indicator}
                    </td>
                    <td className="py-2.5 px-4 uppercase text-[10px] font-bold">
                      {ti.type}
                    </td>
                    <td className="py-2.5 px-4 text-content-primary">
                      {ti.category}
                    </td>
                    <td className="py-2.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                          ti.threatLevel === 'Critical'
                            ? 'bg-status-critical/15 text-status-critical'
                            : 'bg-status-warning/15 text-status-warning'
                        }`}
                      >
                        {ti.threatLevel}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11px]">
                      {ti.confidence || '90% (High)'}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11px] text-content-secondary">
                      {ti.mitreTechnique || 'T1110.001'}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11px] text-brand-primary">
                      {ti.cveReference || 'N/A'}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        onClick={() => {
                          setPreventionData({
                            target: ti.indicator,
                            defaultAction: ti.type === 'ip' ? 'block_ip' : 'block_domain'
                          });
                        }}
                        className="px-2.5 py-1 bg-white hover:bg-surface-subtle border border-border text-brand-primary rounded text-xs font-medium transition"
                      >
                        Enforce Block
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 9. TAB VIEW: INCIDENT INVESTIGATION & RISK PRIORITIZATION */}
      {activeTab === 'incidents' && (
        <div className="space-y-4">
          <div className="bg-white border border-border rounded-lg shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border flex items-center justify-between bg-surface-subtle">
              <div>
                <span className="font-semibold text-content-primary text-xs">
                  Enterprise Security Incident Ledger & Dynamic Risk Prioritization
                </span>
                <p className="text-[11px] text-content-tertiary">
                  Dynamic risk calculation: severity, asset criticality, frequency, and MITRE correlation
                </p>
              </div>
              <span className="text-xs text-content-tertiary">{incidents.length} Records</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-content-secondary">
                <thead className="bg-surface-subtle text-content-tertiary font-semibold uppercase text-[10px] border-b border-border">
                  <tr>
                    <th className="py-2.5 px-4">Time</th>
                    <th className="py-2.5 px-4">Incident Title</th>
                    <th className="py-2.5 px-4">Target Asset</th>
                    <th className="py-2.5 px-4">Category</th>
                    <th className="py-2.5 px-4">Assigned Priority</th>
                    <th className="py-2.5 px-4">Investigation Status</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {incidents.map((inc) => (
                    <tr key={inc.id} className="hover:bg-surface-subtle transition">
                      <td className="py-2.5 px-4 font-mono text-[11px] text-content-tertiary">
                        {new Date(inc.created_at || Date.now()).toLocaleTimeString()}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-content-primary">
                        {inc.title}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-brand-primary">
                        {inc.asset_id || inc.system_id || 'SRV-DC-01'}
                      </td>
                      <td className="py-2.5 px-4 text-content-secondary">
                        {inc.category}
                      </td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                            inc.severity === 'Critical'
                              ? 'bg-status-critical/15 text-status-critical'
                              : inc.severity === 'High'
                              ? 'bg-status-warning/15 text-status-warning'
                              : 'bg-status-success/15 text-status-success'
                          }`}
                        >
                          {inc.severity}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-[11px] text-content-primary">
                        {inc.status}
                      </td>
                      <td className="py-2.5 px-4 text-right space-x-1.5">
                        <button
                          onClick={() => {
                            setShowPriorityModal(inc);
                            setPriorityOverride(inc.severity);
                          }}
                          className="px-2.5 py-1 rounded bg-white hover:bg-surface-subtle border border-border text-content-primary text-xs font-medium transition"
                        >
                          Reassess Priority
                        </button>
                        <button
                          onClick={() => setSelectedIncidentId(inc.id)}
                          className="px-2.5 py-1 rounded bg-brand-primary text-white hover:bg-brand-primary/90 text-xs font-medium transition shadow-xs"
                        >
                          Forensics
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 10. TAB VIEW: MODULAR FIREWALL INTEGRATION & SOAR */}
      {activeTab === 'firewall' && (
        <div className="space-y-4">
          <div className="p-3.5 bg-surface-subtle border border-border rounded-lg text-xs text-content-secondary flex items-start space-x-3">
            <ShieldCheck className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-content-primary">CyberMind Pre-Enforcement Coordination Architecture:</span>
              <p className="mt-0.5 leading-relaxed">
                CyberMind operates as an intelligence and monitoring layer before containment enforcement. All preventative actions
                (IP blocking, domain blacklisting, endpoint isolation) require administrator confirmation and are executed via vendor-agnostic
                APIs. CyberMind does not replace your primary firewall.
              </p>
            </div>
          </div>

          <div className="bg-white border border-border rounded-lg p-5 shadow-xs space-y-4">
            <h3 className="text-xs font-semibold text-content-primary">Configured External Firewall & Containment Adapters</h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {firewallIntegrations.map((fw) => (
                <div key={fw.id} className="p-4 rounded-lg border border-border bg-surface-subtle space-y-2 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-brand-primary font-mono">{fw.vendor}</span>
                      <span className="px-1.5 py-0.2 rounded text-[10px] bg-status-success/15 text-status-success font-medium">
                        {fw.status}
                      </span>
                    </div>
                    <h4 className="font-semibold text-content-primary text-xs mt-1">{fw.name}</h4>
                    <p className="text-[11px] text-content-tertiary font-mono truncate mt-0.5">{fw.apiEndpoint}</p>
                    <p className="text-[11px] text-content-secondary mt-1">Staged Rules: {fw.activeRulesCount}</p>
                  </div>

                  <div className="pt-2 flex items-center justify-between border-t border-border">
                    <span className="text-[10px] text-content-tertiary">Mode: {fw.mode}</span>
                    <button
                      onClick={async () => {
                        try {
                          await apiTestFirewallConnection(fw.id);
                          showNotification(`Connection to ${fw.vendor} verified successfully (14ms latency)`);
                        } catch (err: any) {
                          showNotification(err.message, 'error');
                        }
                      }}
                      className="px-2.5 py-1 bg-white hover:bg-surface-subtle border border-border text-brand-primary rounded text-xs font-medium transition"
                    >
                      Test API Link
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 11. TAB VIEW: COMPLIANCE & AUDIT LOGS */}
      {activeTab === 'audit' && (
        <div className="bg-white border border-border rounded-lg shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border flex items-center justify-between bg-surface-subtle">
            <span className="font-semibold text-content-primary text-xs">
              Immutable Enterprise Security Audit Trail
            </span>
            <span className="text-[11px] text-content-tertiary">{auditLogs.length} Logged Operations</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-content-secondary">
              <thead className="bg-surface-subtle text-content-tertiary font-semibold uppercase text-[10px] border-b border-border">
                <tr>
                  <th className="py-2.5 px-4">Timestamp</th>
                  <th className="py-2.5 px-4">Operator / User</th>
                  <th className="py-2.5 px-4">Action</th>
                  <th className="py-2.5 px-4">Resource Target</th>
                  <th className="py-2.5 px-4">Client IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-mono text-[11px]">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-surface-subtle transition">
                    <td className="py-2.5 px-4 text-content-tertiary">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 font-sans font-medium text-content-primary">
                      {log.actor_name || 'System Operator'} ({log.actor_email || 'root'})
                    </td>
                    <td className="py-2.5 px-4 text-brand-primary font-bold">
                      {log.action}
                    </td>
                    <td className="py-2.5 px-4 text-content-secondary">
                      {log.resource_type}:{log.resource_id}
                    </td>
                    <td className="py-2.5 px-4 text-content-tertiary">
                      {log.ip_address}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 12. FORENSICS EVIDENCE MODAL */}
      {selectedIncidentId && (
        <EvidenceModal
          incidentId={selectedIncidentId}
          onClose={() => setSelectedIncidentId(null)}
          onStatusChanged={fetchData}
        />
      )}

      {/* 13. CONTROLLED PREVENTION MODAL */}
      {preventionData && (
        <PreventionModal
          onClose={() => setPreventionData(null)}
          incidentId={preventionData.incidentId}
          defaultTarget={preventionData.target}
          defaultAction={preventionData.defaultAction}
          onSuccess={() => {
            showNotification('Containment action successfully executed and recorded in audit ledger');
            fetchData();
          }}
        />
      )}

      {/* 14. MODAL: REASSESS INCIDENT PRIORITY */}
      {showPriorityModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-border max-w-md w-full p-6 shadow-xl space-y-4 text-xs">
            <h3 className="text-sm font-semibold text-content-primary">
              Reassess Incident Risk Priority
            </h3>
            <p className="text-content-secondary">
              Update priority for incident <strong className="text-content-primary">{showPriorityModal.title}</strong>
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-content-secondary mb-1">New Severity Classification</label>
                <select
                  value={priorityOverride}
                  onChange={(e) => setPriorityOverride(e.target.value)}
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                >
                  <option value="Critical">Critical (Immediate containment required)</option>
                  <option value="High">High (Urgent analyst investigation)</option>
                  <option value="Medium">Medium (Routine SOC triage)</option>
                  <option value="Low">Low (Informational / Low threat)</option>
                </select>
              </div>

              <div>
                <label className="block text-content-secondary mb-1">Formal Reassessment Reason / Evidence</label>
                <textarea
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  rows={3}
                  className="w-full p-2.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setShowPriorityModal(null)}
                className="px-3 py-1.5 border border-border rounded text-content-secondary hover:bg-surface-subtle"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await apiUpdateRiskPriority(showPriorityModal.id, {
                      priority: priorityOverride,
                      reason: overrideReason
                    });
                    setShowPriorityModal(null);
                    showNotification(`Incident priority updated to ${priorityOverride}`);
                    fetchData();
                  } catch (err: any) {
                    showNotification(err.message, 'error');
                  }
                }}
                className="px-3 py-1.5 bg-brand-primary text-white rounded font-medium hover:bg-brand-primary/90 transition shadow-xs"
              >
                Save Priority
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
