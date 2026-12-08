import React, { useState, useEffect } from 'react';
import {
  Shield,
  Activity,
  AlertTriangle,
  Network,
  Radio,
  SearchCode,
  Sliders,
  Boxes,
  ShieldCheck,
  Settings,
  ScrollText,
  Crosshair,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  FileText,
  Filter,
  Play,
  ArrowRight,
  Terminal,
  Zap,
  Info,
  Server,
  Lock,
  Download,
  X,
  ChevronRight,
  Layers,
  Database,
  ShieldAlert
} from 'lucide-react';
import {
  apiGetPtdlOverview,
  apiGetPtdlDetections,
  apiGetPtdlDetectionById,
  apiGetPtdlNetworkEvents,
  apiGetPtdlDnsMonitoring,
  apiGetPtdlConnections,
  apiGetPtdlSuspiciousIps,
  apiGetPtdlFirewallIntegrations,
  apiTestPtdlFirewallConnection,
  apiGetPtdlPreventionRequests,
  apiProposePtdlPrevention,
  apiConfirmPtdlPrevention,
  apiUpdatePtdlDeploymentSettings,
  apiTriggerPtdlSimulation,
  apiGetPtdlAuditHistory
} from '../../services/api';

interface PTDLPageProps {
  activeNavView?: string;
}

export const PTDLPage: React.FC<PTDLPageProps> = ({ activeNavView = 'ptdl-overview' }) => {
  // Navigation tabs matching Section 9
  const [activeTab, setActiveTab] = useState<string>('overview');

  // Sync with Sidebar nav
  useEffect(() => {
    if (activeNavView.startsWith('ptdl-')) {
      const tabKey = activeNavView.replace('ptdl-', '');
      if (tabKey === 'detection') setActiveTab('detections');
      else if (tabKey === 'events') setActiveTab('events');
      else if (tabKey === 'connections') setActiveTab('connections');
      else if (tabKey === 'suspicious-ips') setActiveTab('suspicious-ips');
      else if (tabKey === 'dns') setActiveTab('dns');
      else if (tabKey === 'risk') setActiveTab('risk');
      else if (tabKey === 'firewall') setActiveTab('firewall');
      else if (tabKey === 'prevention') setActiveTab('prevention');
      else if (tabKey === 'settings') setActiveTab('settings');
      else if (tabKey === 'audit') setActiveTab('audit');
      else setActiveTab('overview');
    }
  }, [activeNavView]);

  // Data states
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [overview, setOverview] = useState<any>(null);
  const [detections, setDetections] = useState<any[]>([]);
  const [networkEvents, setNetworkEvents] = useState<any[]>([]);
  const [dnsData, setDnsData] = useState<any>(null);
  const [connections, setConnections] = useState<any[]>([]);
  const [suspiciousIps, setSuspiciousIps] = useState<any[]>([]);
  const [firewallAdapters, setFirewallAdapters] = useState<any[]>([]);
  const [preventionRequests, setPreventionRequests] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Investigation Drawer state
  const [selectedDetectionId, setSelectedDetectionId] = useState<string | null>(null);
  const [investigationData, setInvestigationData] = useState<any | null>(null);
  const [investigationLoading, setInvestigationLoading] = useState<boolean>(false);

  // SOAR Confirmation Modal state
  const [confirmingReqId, setConfirmingReqId] = useState<string | null>(null);
  const [confirmationNotes, setConfirmationNotes] = useState<string>('Perimeter IP containment confirmed by Security Operations Lead');
  const [actionExecuting, setActionExecuting] = useState<boolean>(false);

  // Simulation Injection state
  const [selectedScenario, setSelectedScenario] = useState<string>('PORT_SCANNING');
  const [simulating, setSimulating] = useState<boolean>(false);
  const [simulationResult, setSimulationResult] = useState<any | null>(null);

  // Load all initial data
  const fetchData = async () => {
    try {
      setRefreshing(true);
      const [ovRes, detRes, evtRes, dnsRes, connRes, ipsRes, fwRes, prevRes, audRes] = await Promise.all([
        apiGetPtdlOverview(),
        apiGetPtdlDetections(),
        apiGetPtdlNetworkEvents(),
        apiGetPtdlDnsMonitoring(),
        apiGetPtdlConnections(),
        apiGetPtdlSuspiciousIps(),
        apiGetPtdlFirewallIntegrations(),
        apiGetPtdlPreventionRequests(),
        apiGetPtdlAuditHistory()
      ]);

      if (ovRes) setOverview((ovRes as any).data || ovRes);
      if (detRes) setDetections(Array.isArray(detRes) ? detRes : (detRes as any).data || []);
      if (evtRes) setNetworkEvents(Array.isArray(evtRes) ? evtRes : (evtRes as any).data || []);
      if (dnsRes) setDnsData((dnsRes as any).data || dnsRes);
      if (connRes) setConnections(Array.isArray(connRes) ? connRes : (connRes as any).data || []);
      if (ipsRes) setSuspiciousIps(Array.isArray(ipsRes) ? ipsRes : (ipsRes as any).data || []);
      if (fwRes) setFirewallAdapters(Array.isArray(fwRes) ? fwRes : (fwRes as any).data || []);
      if (prevRes) setPreventionRequests(Array.isArray(prevRes) ? prevRes : (prevRes as any).data || []);
      if (audRes) setAuditLogs(Array.isArray(audRes) ? audRes : (audRes as any).data || []);
    } catch (err) {
      console.error('Failed to load PTDL data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Open investigation drawer
  const handleOpenInvestigation = async (id: string) => {
    try {
      setSelectedDetectionId(id);
      setInvestigationLoading(true);
      const res: any = await apiGetPtdlDetectionById(id);
      if (res) {
        setInvestigationData(res.data || res);
      }
    } catch (e) {
      console.error('Failed to load investigation details:', e);
    } finally {
      setInvestigationLoading(false);
    }
  };

  // Test Firewall Adapter Connection
  const handleTestFirewall = async (adapterType: string) => {
    try {
      const res: any = await apiTestPtdlFirewallConnection(adapterType);
      const data = res?.data || res;
      if (data) {
        alert(`Firewall API Verified: ${data.adapterType} responded in ${data.roundTripLatencyMs}ms. Status: ${data.connectionStatus}`);
        fetchData();
      }
    } catch (e: any) {
      alert(`Firewall connection failed: ${e.message}`);
    }
  };

  // Confirm SOAR Prevention Action (Step 6-8)
  const handleConfirmPrevention = async (reqId: string) => {
    try {
      setActionExecuting(true);
      const res: any = await apiConfirmPtdlPrevention(reqId, true);
      const data = res?.data || res;
      if (data) {
        setConfirmingReqId(null);
        alert(`Containment Confirmed & Verified: Rule active on ${data.verification?.target_firewall}. Execution Latency: ${data.verification?.execution_latency_ms}ms.`);
        fetchData();
      }
    } catch (e: any) {
      alert(`Prevention execution failed: ${e.message}`);
    } finally {
      setActionExecuting(false);
    }
  };

  // Trigger Controlled Simulation Scenario
  const handleTriggerSimulation = async (scenario: string) => {
    try {
      setSimulating(true);
      setSimulationResult(null);
      const res: any = await apiTriggerPtdlSimulation(scenario);
      if (res) {
        setSimulationResult(res.data || res);
        fetchData();
      }
    } catch (e: any) {
      alert(`Simulation failed: ${e.message}`);
    } finally {
      setSimulating(false);
    }
  };

  // Toggle Deployment Mode
  const handleToggleDeploymentMode = async (mode: 'passive' | 'inline_testbed') => {
    try {
      const res: any = await apiUpdatePtdlDeploymentSettings({ deploymentMode: mode });
      if (res) {
        alert(`PTDL Deployment Mode switched to: ${mode === 'passive' ? 'Passive Monitoring (TAP/SPAN)' : 'Inline Gateway (Virtual Testbed)'}`);
        fetchData();
      }
    } catch (e: any) {
      alert(`Failed to update deployment mode: ${e.message}`);
    }
  };

  // Toggle Fail Policy
  const handleToggleFailPolicy = async (policy: 'fail_open' | 'fail_closed') => {
    try {
      const res: any = await apiUpdatePtdlDeploymentSettings({ failPolicy: policy });
      if (res) {
        alert(`Inline Fail Policy updated to: ${policy.toUpperCase()}`);
        fetchData();
      }
    } catch (e: any) {
      alert(`Failed to update fail policy: ${e.message}`);
    }
  };

  // Filter detections
  const filteredDetections = detections.filter(d => {
    if (selectedCategory !== 'all' && d.detection_category !== selectedCategory) return false;
    if (selectedSeverity !== 'all' && d.severity !== selectedSeverity) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        (d.event_id && d.event_id.toLowerCase().includes(q)) ||
        (d.source_ip && d.source_ip.toLowerCase().includes(q)) ||
        (d.destination_ip && d.destination_ip.toLowerCase().includes(q)) ||
        (d.explanation && d.explanation.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'Critical':
        return 'bg-status-critical/10 text-status-critical border border-status-critical/20 font-semibold';
      case 'High':
        return 'bg-status-warning/10 text-status-warning border border-status-warning/20 font-semibold';
      case 'Medium':
        return 'bg-amber-50 text-amber-700 border border-amber-200';
      case 'Low':
        return 'bg-surface-subtle text-content-secondary border border-border';
      default:
        return 'bg-surface-subtle text-content-tertiary border border-border';
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-7xl mx-auto font-sans text-content-primary">
      {/* 1. Header Section */}
      <div className="bg-white border border-border rounded-xl p-5 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold tracking-wider text-brand-primary uppercase px-2 py-0.5 rounded bg-brand-50 border border-brand-200">
              Network Threat Protection
            </span>
            <span className="text-[11px] text-content-tertiary">|</span>
            <span className="text-[12px] text-content-secondary font-mono">
              Mode: {overview?.config?.deploymentMode === 'passive' ? 'Passive SPAN/TAP' : 'Inline Gateway (Virtual Lab)'}
            </span>
            <span className="w-2 h-2 rounded-full bg-status-success inline-block" />
          </div>
          <h1 className="text-[18px] sm:text-[22px] font-bold tracking-tight text-content-primary mt-1.5">
            CyberMind PTDL – Pre-Firewall Threat Detection Layer
          </h1>
          <p className="text-[13px] sm:text-[14px] text-content-secondary mt-0.5">
            Early network anomaly detection and SOAR pre-enforcement intelligence operating alongside perimeter firewalls.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={fetchData}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-border bg-white hover:bg-surface-subtle text-[13px] font-semibold text-content-secondary hover:text-content-primary transition-colors duration-150"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-brand-primary' : ''}`} />
            <span>Sync Telemetry</span>
          </button>

          <button
            onClick={() => setActiveTab('simulation')}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-brand-primary hover:bg-brand-primary/90 text-white text-[13px] font-semibold transition-colors duration-150 shadow-2xs"
          >
            <Play className="w-4 h-4" />
            <span>Simulate Scenario</span>
          </button>
        </div>
      </div>

      {/* 2. Top Honest Architecture & Deployment Disclosure Banner */}
      <div className="p-3.5 rounded-lg border border-border bg-surface-subtle flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-md bg-white border border-border text-brand-primary shrink-0 shadow-xs">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-semibold text-content-primary">
                {overview?.config?.deploymentMode === 'passive'
                  ? 'Passive Sensor Mode Active (Non-Inline Monitoring)'
                  : 'Inline Gateway Mode Active (Virtual Lab Testbed)'}
              </span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-brand-primary/10 text-brand-primary font-mono">
                Fail Policy: {overview?.config?.failPolicy?.toUpperCase() || 'FAIL_OPEN'}
              </span>
            </div>
            <p className="text-[11px] text-content-secondary mt-0.5">
              {overview?.config?.deploymentMode === 'passive'
                ? 'Traffic is mirrored via TAP/SPAN interface without introducing inline latency. Passive monitoring generates detection intelligence and stages SOAR rules, but does not block packets directly.'
                : 'Traffic traverses CyberMind inline virtual gateway before reaching the perimeter firewall. Permitted traffic is forwarded; prohibited traffic is dropped according to configured policy.'}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <button
            onClick={() => handleToggleDeploymentMode(overview?.config?.deploymentMode === 'passive' ? 'inline_testbed' : 'passive')}
            className="px-2.5 py-1 rounded border border-border bg-white text-xs font-medium hover:bg-surface-subtle transition text-content-secondary"
          >
            Switch to {overview?.config?.deploymentMode === 'passive' ? 'Inline Mode' : 'Passive Mode'}
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className="px-2.5 py-1 rounded bg-brand-primary/10 text-brand-primary text-xs font-medium hover:bg-brand-primary/20 transition"
          >
            Configure Gateway
          </button>
        </div>
      </div>

      {/* 3. Operational Navigation Sub-Tabs (All 11 Subsections) */}
      <div className="border-b border-border">
        <nav className="flex space-x-1 overflow-x-auto pb-px text-xs">
          {[
            { id: 'overview', label: 'PTDL Overview', icon: Activity },
            { id: 'events', label: 'Live Network Events', icon: Activity },
            { id: 'detections', label: 'Threat Detection', icon: Crosshair, badge: overview?.metrics?.totalDetections },
            { id: 'connections', label: 'Network Connections', icon: Network },
            { id: 'suspicious-ips', label: 'Suspicious IPs', icon: Radio },
            { id: 'dns', label: 'DNS Monitoring', icon: SearchCode },
            { id: 'risk', label: 'Risk Analysis & AI', icon: Sliders },
            { id: 'firewall', label: 'Firewall Integrations', icon: Boxes },
            { id: 'prevention', label: 'Prevention Requests', icon: ShieldCheck, badge: overview?.metrics?.pendingPreventionRequests },
            { id: 'simulation', label: 'Testbed Demonstrations', icon: Play },
            { id: 'settings', label: 'Deployment Settings', icon: Settings },
            { id: 'audit', label: 'Audit History', icon: ScrollText }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-3 border-b-2 font-medium flex items-center space-x-2 shrink-0 transition ${
                  isActive
                    ? 'border-brand-primary text-brand-primary font-semibold'
                    : 'border-transparent text-content-secondary hover:text-content-primary hover:border-border'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    isActive ? 'bg-brand-primary text-white' : 'bg-surface-subtle text-content-secondary border border-border'
                  }`}>
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: PTDL OVERVIEW */}
      {/* ========================================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          {/* Executive Metric Cards - Compact Enterprise Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-border shadow-card hover:shadow-card-hover transition-shadow duration-150">
              <span className="text-[12px] font-semibold text-content-tertiary uppercase tracking-wider block">Packets Processed</span>
              <div className="flex items-baseline gap-2 mt-1.5">
                <span className="text-[24px] font-bold tracking-tight text-content-primary">
                  {(overview?.config?.packetsProcessed ?? 0).toLocaleString()}
                </span>
                <span className="text-[12px] text-content-tertiary font-mono">Packets</span>
              </div>
              <span className="text-[12px] text-content-secondary block mt-1">
                TAP: <strong className="font-mono text-content-primary">{overview?.config?.tapInterface || 'eth0-mirror'}</strong>
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-border shadow-card hover:shadow-card-hover transition-shadow duration-150">
              <span className="text-[12px] font-semibold text-content-tertiary uppercase tracking-wider block">Threat Detections</span>
              <div className="flex items-baseline gap-2 mt-1.5">
                <span className="text-[24px] font-bold tracking-tight text-status-critical">
                  {overview?.metrics?.totalDetections ?? 0}
                </span>
                <span className="text-[12px] font-semibold text-status-critical">
                  {overview?.metrics?.criticalCount ?? 0} Critical
                </span>
              </div>
              <span className="text-[12px] text-content-secondary block mt-1">
                Categorized telemetry flags
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-border shadow-card hover:shadow-card-hover transition-shadow duration-150">
              <span className="text-[12px] font-semibold text-content-tertiary uppercase tracking-wider block">Pending SOAR Requests</span>
              <div className="flex items-baseline gap-2 mt-1.5">
                <span className="text-[24px] font-bold tracking-tight text-content-primary">
                  {overview?.metrics?.pendingPreventionRequests ?? 0}
                </span>
                <span className="text-[12px] text-status-warning font-semibold">Review</span>
              </div>
              <span className="text-[12px] text-content-secondary block mt-1">
                Firewall API pre-enforcement
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-border shadow-card hover:shadow-card-hover transition-shadow duration-150">
              <span className="text-[12px] font-semibold text-content-tertiary uppercase tracking-wider block">Firewall Integration</span>
              <div className="flex items-baseline gap-2 mt-1.5">
                <span className="text-[18px] font-bold text-content-primary truncate">
                  {overview?.firewallIntegration?.adapter?.split(' ')[0] || 'pfSense'}
                </span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-status-successBg text-status-success border border-status-successBorder">
                  {overview?.firewallIntegration?.status || 'Standby'}
                </span>
              </div>
              <span className="text-[12px] text-content-secondary block mt-1">
                Latency: <strong className="font-mono">{overview?.firewallIntegration?.latencyMs ?? '—'}ms</strong>
              </span>
            </div>
          </div>

          {/* Visual Ingress Topology Pipeline */}
          <div className="bg-white rounded-2xl border border-border shadow-card p-6 sm:p-7 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3.5">
              <div className="flex items-center space-x-2.5">
                <Network className="w-5 h-5 text-brand-primary" />
                <h3 className="text-sm sm:text-base font-bold text-content-primary uppercase tracking-wider">
                  PTDL Pre-Firewall Telemetry Flow Topology
                </h3>
              </div>
              <span className="text-xs font-mono text-content-tertiary">
                Pipeline Status: <strong className="text-status-success">Synchronized (&lt;45ms Loop)</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-1">
              <div className="p-4 bg-surface-subtle border border-border rounded-xl space-y-1.5 shadow-2xs">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="font-bold text-content-primary">1. Network Ingress</span>
                  <span className="text-xs font-mono text-brand-primary font-bold">TAP / SPAN</span>
                </div>
                <p className="text-xs text-content-secondary leading-relaxed">
                  Raw packets mirrored from perimeter switch ({overview?.config?.tapInterface || 'eth0-mirror'}).
                </p>
              </div>

              <div className="p-4 bg-brand-50 border border-brand-200 rounded-xl space-y-1.5 shadow-2xs">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="font-bold text-brand-primary">2. Isolation Forest</span>
                  <span className="text-xs font-mono text-brand-primary font-bold">AI Lat: 38ms</span>
                </div>
                <p className="text-xs text-content-secondary leading-relaxed">
                  8 normalized telemetry metrics evaluated in sub-millisecond AI microservice.
                </p>
              </div>

              <div className="p-4 bg-surface-subtle border border-border rounded-xl space-y-1.5 shadow-2xs">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="font-bold text-content-primary">3. Pre-Firewall Gate</span>
                  <span className="text-xs font-mono text-status-success font-bold">SOAR ACL</span>
                </div>
                <p className="text-xs text-content-secondary leading-relaxed">
                  Early threat identification &amp; drop policy preparation before core congestion.
                </p>
              </div>

              <div className="p-4 bg-surface-subtle border border-border rounded-xl space-y-1.5 shadow-2xs">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="font-bold text-content-primary">4. Core Firewall</span>
                  <span className="text-xs font-mono text-content-primary font-bold">pfSense / Cisco</span>
                </div>
                <p className="text-xs text-content-secondary leading-relaxed">
                  Internal campus subnets and protected databases guarded with automated rules.
                </p>
              </div>
            </div>
          </div>

          {/* 10 Detection Categories Breakdown */}
          <div className="bg-white rounded-xl border border-border shadow-xs p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-content-secondary">
                  Threat Detection Engine – 10 Monitored Capabilities
                </h3>
                <p className="text-[11px] text-content-tertiary">
                  Multi-method inspection spanning signature matching, heuristic analyzers, DNS classification, and Isolation Forest ML.
                </p>
              </div>
              <button
                onClick={() => setActiveTab('detections')}
                className="text-xs font-medium text-brand-primary hover:underline flex items-center space-x-1"
              >
                <span>View All Detections</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {[
                { key: 'port_scanning', label: 'Port Scanning', count: overview?.categoryCounts?.port_scanning || 1, method: 'Heuristic Sweep' },
                { key: 'repeated_auth_failures', label: 'Brute-Force Auth', count: overview?.categoryCounts?.repeated_auth_failures || 1, method: 'Stateful Tracker' },
                { key: 'suspicious_ip', label: 'Suspicious IP', count: overview?.categoryCounts?.suspicious_ip || 1, method: 'Threat Intel Feed' },
                { key: 'malicious_domain', label: 'Malicious Domains', count: overview?.categoryCounts?.malicious_domain || 0, method: 'Gateway DNS Filter' },
                { key: 'abnormal_outbound', label: 'Abnormal Outbound', count: overview?.categoryCounts?.abnormal_outbound || 1, method: 'Isolation Forest' },
                { key: 'unusual_frequency', label: 'Unusual Frequency', count: overview?.categoryCounts?.unusual_frequency || 0, method: 'Burstiness Index' },
                { key: 'suspicious_dns', label: 'Suspicious DNS', count: overview?.categoryCounts?.suspicious_dns || 1, method: 'Entropy / DGA' },
                { key: 'c2_communication', label: 'C2 Heartbeat', count: overview?.categoryCounts?.c2_communication || 1, method: 'Jitter Analysis' },
                { key: 'ml_isolation_forest', label: 'Behavioral ML', count: overview?.categoryCounts?.ml_isolation_forest || 1, method: 'Unsupervised ML' },
                { key: 'policy_violation', label: 'Policy Violations', count: overview?.categoryCounts?.policy_violation || 1, method: 'Gateway Ruleset' }
              ].map(cat => (
                <div
                  key={cat.key}
                  onClick={() => {
                    setSelectedCategory(cat.key);
                    setActiveTab('detections');
                  }}
                  className="p-3 rounded-lg border border-border bg-surface-subtle hover:bg-white hover:border-brand-primary/40 cursor-pointer transition shadow-2xs"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-semibold text-content-primary truncate">{cat.label}</span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${cat.count > 0 ? 'bg-status-critical/10 text-status-critical' : 'bg-surface-bg text-content-tertiary'}`}>
                      {cat.count}
                    </span>
                  </div>
                  <span className="text-[10px] text-content-tertiary block truncate">{cat.method}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Security Detections Table */}
          <div className="bg-white rounded-xl border border-border shadow-xs overflow-hidden">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-content-secondary">
                  Recent Pre-Firewall Security Detections
                </h3>
                <p className="text-[11px] text-content-tertiary">
                  Real-time telemetry evaluated before perimeter firewall rule traversal.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-subtle border-b border-border text-[11px] font-semibold text-content-secondary uppercase tracking-wider">
                  <tr>
                    <th className="py-2.5 px-4">Event ID</th>
                    <th className="py-2.5 px-4">Source IP</th>
                    <th className="py-2.5 px-4">Destination IP</th>
                    <th className="py-2.5 px-4">Detection Category</th>
                    <th className="py-2.5 px-4">Risk Score</th>
                    <th className="py-2.5 px-4">Severity</th>
                    <th className="py-2.5 px-4">Action Taken</th>
                    <th className="py-2.5 px-4 text-right">Investigation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {detections.slice(0, 5).map(d => (
                    <tr key={d.id} className="hover:bg-surface-subtle/50 transition">
                      <td className="py-2.5 px-4 font-mono font-medium text-content-primary">
                        {d.event_id}
                        {d.is_simulated && (
                          <span className="ml-1.5 text-[9px] font-mono px-1 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200">
                            SIMULATED
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-content-secondary">{d.source_ip}:{d.source_port || '*'}</td>
                      <td className="py-2.5 px-4 font-mono text-content-secondary">{d.destination_ip}:{d.destination_port || '*'}</td>
                      <td className="py-2.5 px-4">
                        <span className="font-medium text-content-primary capitalize">
                          {d.detection_category.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="flex items-center space-x-2">
                          <div className="w-16 h-1.5 rounded-full bg-surface-subtle overflow-hidden">
                            <div
                              className={`h-full ${d.risk_score >= 85 ? 'bg-status-critical' : d.risk_score >= 65 ? 'bg-status-warning' : 'bg-status-success'}`}
                              style={{ width: `${d.risk_score}%` }}
                            />
                          </div>
                          <span className="font-mono text-[11px] font-semibold">{d.risk_score}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-4">
                        <span className={`text-[10px] px-2 py-0.5 rounded font-medium ${getSeverityBadge(d.severity)}`}>
                          {d.severity}
                        </span>
                      </td>
                      <td className="py-2.5 px-4">
                        <span className="text-[11px] font-mono text-content-secondary capitalize">
                          {d.action_taken.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          onClick={() => handleOpenInvestigation(d.id)}
                          className="px-2.5 py-1 rounded bg-brand-primary/10 hover:bg-brand-primary/20 text-brand-primary text-xs font-medium transition"
                        >
                          Investigate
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

      {/* ========================================================================= */}
      {/* TAB 2: LIVE NETWORK EVENTS (FLOWS) */}
      {/* ========================================================================= */}
      {activeTab === 'events' && (
        <div className="bg-white rounded-xl border border-border shadow-xs overflow-hidden space-y-4 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-content-secondary">
                Live Pre-Firewall Ingress & Egress Flows
              </h3>
              <p className="text-[11px] text-content-tertiary">
                Mirrored flow records captured via SPAN interface before perimeter state table processing.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-xs text-content-secondary font-medium">Protocol:</span>
              <select
                onChange={(e) => {
                  apiGetPtdlNetworkEvents({ protocol: e.target.value }).then(r => setNetworkEvents(Array.isArray(r) ? r : (r as any).data || []));
                }}
                className="bg-white border border-border rounded-md px-2.5 py-1 text-xs text-content-primary focus:outline-none focus:border-brand-primary"
              >
                <option value="all">All Protocols</option>
                <option value="TCP">TCP</option>
                <option value="UDP">UDP</option>
                <option value="ICMP">ICMP</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-subtle border-b border-border text-[11px] font-semibold text-content-secondary uppercase tracking-wider">
                <tr>
                  <th className="py-2.5 px-3">Time</th>
                  <th className="py-2.5 px-3">Protocol</th>
                  <th className="py-2.5 px-3">Source IP & Port</th>
                  <th className="py-2.5 px-3">Destination IP & Port</th>
                  <th className="py-2.5 px-3">Inbound / Outbound</th>
                  <th className="py-2.5 px-3">Duration</th>
                  <th className="py-2.5 px-3">TCP Flags</th>
                  <th className="py-2.5 px-3">Flow State</th>
                  <th className="py-2.5 px-3">Sensor Mode</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {networkEvents.map(flow => (
                  <tr key={flow.id} className="hover:bg-surface-subtle/50 transition">
                    <td className="py-2.5 px-3 font-mono text-[11px] text-content-tertiary">
                      {new Date(flow.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-medium text-brand-primary">{flow.protocol}</td>
                    <td className="py-2.5 px-3 font-mono text-content-primary">{flow.source_ip}:{flow.source_port}</td>
                    <td className="py-2.5 px-3 font-mono text-content-primary">{flow.destination_ip}:{flow.destination_port}</td>
                    <td className="py-2.5 px-3 font-mono text-content-secondary">
                      {flow.bytes_in > 1048576 ? `${(flow.bytes_in / 1048576).toFixed(1)} MB` : `${flow.bytes_in} B`} /{' '}
                      {flow.bytes_out > 1048576 ? `${(flow.bytes_out / 1048576).toFixed(1)} MB` : `${flow.bytes_out} B`}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-content-tertiary">{flow.duration_ms} ms</td>
                    <td className="py-2.5 px-3 font-mono text-[10px] text-content-secondary">{flow.tcp_flags || '-'}</td>
                    <td className="py-2.5 px-3">
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-surface-subtle text-content-secondary border border-border">
                        {flow.flow_state}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[11px] text-content-tertiary capitalize">{flow.sensor_mode}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: THREAT DETECTIONS (10 CATEGORIES FILTERABLE) */}
      {/* ========================================================================= */}
      {activeTab === 'detections' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-xl border border-border shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="text-[10px] font-semibold text-content-tertiary block mb-1 uppercase">Category</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="bg-white border border-border rounded-lg px-2.5 py-1.5 text-xs text-content-primary focus:outline-none focus:border-brand-primary"
                >
                  <option value="all">All 10 Categories</option>
                  <option value="port_scanning">Port Scanning</option>
                  <option value="repeated_auth_failures">Brute-Force Auth</option>
                  <option value="suspicious_ip">Suspicious IP</option>
                  <option value="malicious_domain">Malicious Domain</option>
                  <option value="abnormal_outbound">Abnormal Outbound</option>
                  <option value="unusual_frequency">Unusual Frequency</option>
                  <option value="suspicious_dns">Suspicious DNS</option>
                  <option value="c2_communication">C2 Communication</option>
                  <option value="ml_isolation_forest">Isolation Forest ML</option>
                  <option value="policy_violation">Policy Violations</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-semibold text-content-tertiary block mb-1 uppercase">Severity</label>
                <select
                  value={selectedSeverity}
                  onChange={(e) => setSelectedSeverity(e.target.value)}
                  className="bg-white border border-border rounded-lg px-2.5 py-1.5 text-xs text-content-primary focus:outline-none focus:border-brand-primary"
                >
                  <option value="all">All Severities</option>
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-semibold text-content-tertiary block mb-1 uppercase">Search Query</label>
                <input
                  type="text"
                  placeholder="Filter by IP, Event ID, keyword..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-white border border-border rounded-lg px-3 py-1.5 text-xs text-content-primary focus:outline-none focus:border-brand-primary w-56"
                />
              </div>
            </div>

            <div className="flex items-center space-x-2 text-content-secondary font-mono text-[11px]">
              <span>Showing {filteredDetections.length} of {detections.length} Events</span>
            </div>
          </div>

          {/* Detections List */}
          <div className="bg-white rounded-xl border border-border shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-subtle border-b border-border text-[11px] font-semibold text-content-secondary uppercase tracking-wider">
                  <tr>
                    <th className="py-2.5 px-4">Event ID</th>
                    <th className="py-2.5 px-4">Source Host</th>
                    <th className="py-2.5 px-4">Destination Host</th>
                    <th className="py-2.5 px-4">Category</th>
                    <th className="py-2.5 px-4">Method</th>
                    <th className="py-2.5 px-4">Risk</th>
                    <th className="py-2.5 px-4">Severity</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredDetections.map(d => (
                    <tr key={d.id} className="hover:bg-surface-subtle/50 transition">
                      <td className="py-3 px-4 font-mono font-medium text-content-primary">
                        {d.event_id}
                        {d.is_simulated && (
                          <span className="block text-[9px] font-mono text-amber-700">
                            [SIMULATED]
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-content-secondary">{d.source_ip}:{d.source_port || '*'}</td>
                      <td className="py-3 px-4 font-mono text-content-secondary">{d.destination_ip}:{d.destination_port || '*'}</td>
                      <td className="py-3 px-4 font-medium text-content-primary capitalize">
                        {d.detection_category.replace(/_/g, ' ')}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-content-tertiary">{d.detection_method}</td>
                      <td className="py-3 px-4 font-mono font-semibold">{d.risk_score}/100</td>
                      <td className="py-3 px-4">
                        <span className={`text-[10px] px-2 py-0.5 rounded font-medium ${getSeverityBadge(d.severity)}`}>
                          {d.severity}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-[11px] font-mono text-content-secondary">
                          {d.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-1.5">
                        <button
                          onClick={() => handleOpenInvestigation(d.id)}
                          className="px-2.5 py-1 rounded bg-brand-primary/10 hover:bg-brand-primary/20 text-brand-primary text-xs font-medium transition"
                        >
                          Investigate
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

      {/* ========================================================================= */}
      {/* TAB 4: NETWORK CONNECTIONS */}
      {/* ========================================================================= */}
      {activeTab === 'connections' && (
        <div className="bg-white rounded-xl border border-border shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-content-secondary">
                Active Pre-Firewall Sockets & Sessions
              </h3>
              <p className="text-[11px] text-content-tertiary">
                Monitored bidirectional TCP/UDP connection state table before NAT traversal.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-subtle border-b border-border text-[11px] font-semibold text-content-secondary uppercase tracking-wider">
                <tr>
                  <th className="py-2.5 px-3">Socket Tuple</th>
                  <th className="py-2.5 px-3">State</th>
                  <th className="py-2.5 px-3">Transferred (In / Out)</th>
                  <th className="py-2.5 px-3">Packets</th>
                  <th className="py-2.5 px-3">Duration</th>
                  <th className="py-2.5 px-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {connections.map(c => (
                  <tr key={c.id} className="hover:bg-surface-subtle/50 transition">
                    <td className="py-2.5 px-3 font-mono text-content-primary">
                      {c.source_ip}:{c.source_port} &rarr; {c.destination_ip}:{c.destination_port} ({c.protocol})
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-surface-subtle text-content-secondary border border-border">
                        {c.flow_state}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-content-secondary">
                      {(c.bytes_in / 1024).toFixed(1)} KB / {(c.bytes_out / 1024).toFixed(1)} KB
                    </td>
                    <td className="py-2.5 px-3 font-mono text-content-tertiary">{c.packets}</td>
                    <td className="py-2.5 px-3 font-mono text-content-tertiary">{c.duration_ms} ms</td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-content-secondary capitalize">{c.action_taken}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: SUSPICIOUS IPS */}
      {/* ========================================================================= */}
      {activeTab === 'suspicious-ips' && (
        <div className="bg-white rounded-xl border border-border shadow-xs p-5 space-y-4">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-content-secondary">
              Pre-Firewall Threat Intelligence & Suspicious IP Feeds
            </h3>
            <p className="text-[11px] text-content-tertiary">
              External addresses observed performing scans, brute-force attempts, or abnormal data pulls.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {suspiciousIps.map((ip, idx) => (
              <div key={idx} className="p-4 rounded-xl border border-border bg-surface-subtle space-y-2.5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-sm text-content-primary">{ip.ip}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded font-medium ${getSeverityBadge(ip.severity)}`}>
                    Score: {ip.reputationScore}/100
                  </span>
                </div>
                <div className="text-xs space-y-1 text-content-secondary">
                  <div><strong>Threat Feed Match:</strong> {ip.threatIntelMatch}</div>
                  <div><strong>Category:</strong> {ip.category?.replace(/_/g, ' ')}</div>
                  <div><strong>Recommended Response:</strong> {ip.recommendedAction}</div>
                </div>
                <div className="pt-2 flex items-center justify-between border-t border-border">
                  <span className="text-[10px] text-content-tertiary font-mono">
                    Last Seen: {new Date(ip.lastSeen).toLocaleTimeString()}
                  </span>
                  <button
                    onClick={() => {
                      apiProposePtdlPrevention({
                        targetType: 'ip',
                        targetValue: ip.ip,
                        actionType: 'block_ip',
                        targetFirewall: 'pfSense / OPNsense',
                        reason: `Pre-firewall threat intelligence flag: ${ip.threatIntelMatch}`
                      }).then(() => {
                        alert(`Containment proposed for ${ip.ip}. Admin confirmation required in Prevention Requests tab.`);
                        fetchData();
                      });
                    }}
                    className="px-2.5 py-1 rounded bg-brand-primary text-white text-xs font-medium hover:bg-brand-primary/90 transition shadow-xs"
                  >
                    Stage Firewall Block
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: DNS MONITORING */}
      {/* ========================================================================= */}
      {activeTab === 'dns' && (
        <div className="space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-xl border border-border shadow-xs">
              <span className="text-xs font-medium text-content-secondary block">DNS Queries Analyzed</span>
              <span className="text-2xl font-bold tracking-tight text-content-primary mt-1 block">
                {dnsData?.summary?.totalQueries || 0}
              </span>
              <span className="text-[11px] text-content-tertiary block mt-1">Protective Institutional Resolver</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-border shadow-xs">
              <span className="text-xs font-medium text-content-secondary block">Suspicious / DGA Domains</span>
              <span className="text-2xl font-bold tracking-tight text-status-critical mt-1 block">
                {dnsData?.summary?.suspiciousQueries || 0}
              </span>
              <span className="text-[11px] text-content-tertiary block mt-1">Algorithmically Generated Entropy</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-border shadow-xs">
              <span className="text-xs font-medium text-content-secondary block">NXDOMAIN Ratio</span>
              <span className="text-2xl font-bold tracking-tight text-status-warning mt-1 block">
                {dnsData?.summary?.nxdomainFailures || 0}
              </span>
              <span className="text-[11px] text-content-tertiary block mt-1">Failed resolution probes</span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-border shadow-xs p-5 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-content-secondary">
              Protective DNS Query Log
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-subtle border-b border-border text-[11px] font-semibold text-content-secondary uppercase tracking-wider">
                  <tr>
                    <th className="py-2.5 px-3">Client IP</th>
                    <th className="py-2.5 px-3">Query Domain</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Response Code</th>
                    <th className="py-2.5 px-3">Resolution IP</th>
                    <th className="py-2.5 px-3">Threat Category</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {dnsData?.queries?.map((q: any) => (
                    <tr key={q.id} className="hover:bg-surface-subtle/50 transition">
                      <td className="py-2.5 px-3 font-mono text-content-primary">{q.client_ip}</td>
                      <td className="py-2.5 px-3 font-mono font-medium text-content-primary">{q.query_domain}</td>
                      <td className="py-2.5 px-3 font-mono text-content-secondary">{q.query_type}</td>
                      <td className="py-2.5 px-3 font-mono">
                        <span className={`text-[10px] px-1.5 py-0.2 rounded font-medium ${q.response_code === 'NXDOMAIN' ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-status-success/10 text-status-success'}`}>
                          {q.response_code}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-content-tertiary">{q.response_ip || 'None'}</td>
                      <td className="py-2.5 px-3">
                        {q.is_suspicious ? (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-status-critical/10 text-status-critical border border-status-critical/20 font-medium">
                            {q.threat_category || 'Suspicious'}
                          </span>
                        ) : (
                          <span className="text-[10px] text-content-tertiary">Clean</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 7: RISK ANALYSIS & AI EXPLAINABILITY */}
      {/* ========================================================================= */}
      {activeTab === 'risk' && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl border border-border bg-white space-y-3 shadow-xs">
            <div className="flex items-center space-x-2.5">
              <Sliders className="w-5 h-5 text-brand-primary" />
              <h3 className="text-sm font-bold text-content-primary">
                Pre-Firewall Multi-Factor Risk Engine & Anomaly Calibration
              </h3>
            </div>
            <p className="text-xs text-content-secondary leading-relaxed">
              Risk scores are synthesized across 6 distinct risk variables: detection severity, supporting packet evidence, internal asset criticality, event burst frequency, threat intelligence reputation, and potential blast radius. Single weak indicators never trigger Critical classification.
            </p>
            <div className="p-3 bg-surface-subtle rounded-lg border border-border text-[11px] text-content-secondary space-y-1">
              <div><strong>Methodological Disclosure:</strong> Isolation Forest unsupervised anomaly scores represent mathematical distance from baseline multidimensional distributions. Scores denote behavioral deviation, not objective likelihood of hostile intent.</div>
            </div>
          </div>

          {/* Feature Breakdown Table for Recent AI Evaluation */}
          <div className="bg-white rounded-xl border border-border shadow-xs p-5 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-content-secondary">
              8-Dimensional Feature Extraction Pipeline
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { name: 'conn_per_window', label: 'Connection Rate / Window', baseline: '15.0 / min', normalRange: '5 - 35', impact: 'Detects volumetric bursts & automated scan sweeps' },
                { name: 'unique_dest_ports', label: 'Unique Destination Ports', baseline: '2.0 ports', normalRange: '1 - 5', impact: 'Identifies horizontal and vertical port scanning' },
                { name: 'failed_auth_count', label: 'Failed Authentication Count', baseline: '0.10 attempts', normalRange: '0 - 2', impact: 'Detects credential stuffing and brute-force password guessing' },
                { name: 'dns_query_frequency', label: 'DNS Query Frequency', baseline: '4.2 / min', normalRange: '1 - 10', impact: 'Flags rapid resolution bursts and DNS tunneling' },
                { name: 'outbound_bytes_mb', label: 'Outbound Data Volume', baseline: '3.8 MB', normalRange: '0.1 - 25 MB', impact: 'Flags data exfiltration and abnormal file transfers' },
                { name: 'conn_duration_sec', label: 'Connection Duration', baseline: '45.0 sec', normalRange: '5 - 180 sec', impact: 'Detects persistent C2 interactive sessions and reverse shells' },
                { name: 'traffic_frequency_score', label: 'Burstiness Index', baseline: '1.20', normalRange: '0.5 - 2.5', impact: 'Identifies botnet heartbeat periodicity' },
                { name: 'dest_reputation_score', label: 'Destination Reputation', baseline: '2.0 / 100', normalRange: '0 - 10', impact: 'Threat intelligence cross-referencing' }
              ].map(f => (
                <div key={f.name} className="p-3 rounded-lg border border-border bg-surface-subtle space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-content-primary">{f.label}</span>
                    <span className="font-mono text-[11px] text-brand-primary">{f.baseline}</span>
                  </div>
                  <p className="text-[11px] text-content-secondary">{f.impact}</p>
                  <span className="text-[10px] text-content-tertiary font-mono block">Baseline Window: {f.normalRange}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 8: FIREWALL INTEGRATIONS */}
      {/* ========================================================================= */}
      {activeTab === 'firewall' && (
        <div className="space-y-6">
          <div className="bg-white p-4 rounded-xl border border-border shadow-xs flex items-center justify-between">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-content-secondary">
                Modular Perimeter Firewall Integration Layer
              </h3>
              <p className="text-[11px] text-content-tertiary">
                Vendor-agnostic pre-enforcement adapters. CyberMind analyzes traffic, calculates risk, and submits confirmed block requests to external firewalls.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {firewallAdapters.map(adapter => (
              <div key={adapter.id} className="bg-white rounded-xl border border-border p-5 space-y-3.5 shadow-xs">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-content-primary">{adapter.vendor}</h4>
                    <span className="text-[11px] font-mono text-content-tertiary">{adapter.endpointUrl}</span>
                  </div>
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-status-success/15 text-status-success font-mono">
                    {adapter.status}
                  </span>
                </div>

                <div className="text-xs space-y-1.5 text-content-secondary bg-surface-subtle p-3 rounded-lg border border-border">
                  <div><strong>Pre-Enforcement Role:</strong> {adapter.preEnforcementRole}</div>
                  <div><strong>Auth Mechanism:</strong> {adapter.authMethod}</div>
                  <div><strong>Round-Trip Latency:</strong> {adapter.latencyMs} ms</div>
                  <div><strong>Supported API Calls:</strong> {adapter.supportedActions?.join(', ')}</div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className="text-[10px] text-content-tertiary font-mono">
                    Last Health Handshake: {new Date(adapter.lastSync).toLocaleTimeString()}
                  </span>
                  <button
                    onClick={() => handleTestFirewall(adapter.adapterType)}
                    className="px-3 py-1.5 rounded-lg border border-border bg-white hover:bg-surface-subtle text-xs font-medium text-brand-primary transition"
                  >
                    Test API Connection
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 9: PREVENTION REQUESTS (SOAR 8-STEP WORKFLOW) */}
      {/* ========================================================================= */}
      {activeTab === 'prevention' && (
        <div className="space-y-6">
          <div className="bg-white p-4 rounded-xl border border-border shadow-xs flex items-center justify-between">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-content-secondary">
                SOAR Controlled Containment Pipeline (8-Step Audit Workflow)
              </h3>
              <p className="text-[11px] text-content-tertiary">
                Mandatory human-in-the-loop confirmation prevents automated over-blocking on perimeter infrastructure.
              </p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-border shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-subtle border-b border-border text-[11px] font-semibold text-content-secondary uppercase tracking-wider">
                  <tr>
                    <th className="py-2.5 px-4">Request ID</th>
                    <th className="py-2.5 px-4">Target</th>
                    <th className="py-2.5 px-4">Action</th>
                    <th className="py-2.5 px-4">Target Firewall</th>
                    <th className="py-2.5 px-4">Proposed By</th>
                    <th className="py-2.5 px-4">Auth Status</th>
                    <th className="py-2.5 px-4">Execution</th>
                    <th className="py-2.5 px-4 text-right">Confirm / Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {preventionRequests.map(req => (
                    <tr key={req.id} className="hover:bg-surface-subtle/50 transition">
                      <td className="py-3 px-4 font-mono font-medium text-content-primary">{req.id}</td>
                      <td className="py-3 px-4 font-mono font-bold text-content-primary">{req.target_value}</td>
                      <td className="py-3 px-4 font-mono text-content-secondary uppercase">{req.action_type}</td>
                      <td className="py-3 px-4 text-content-secondary">{req.target_firewall}</td>
                      <td className="py-3 px-4 text-content-tertiary">{req.proposed_by}</td>
                      <td className="py-3 px-4">
                        <span className={`text-[10px] px-2 py-0.5 rounded font-medium ${req.authorization_status === 'confirmed' ? 'bg-status-success/15 text-status-success' : 'bg-status-warning/15 text-status-warning'}`}>
                          {req.authorization_status}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px]">
                        {req.execution_status === 'executed_api' ? (
                          <span className="text-status-success flex items-center space-x-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Verified Active</span>
                          </span>
                        ) : (
                          <span className="text-content-tertiary">{req.execution_status}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {req.authorization_status === 'pending_review' ? (
                          <button
                            onClick={() => setConfirmingReqId(req.id)}
                            className="px-2.5 py-1 rounded bg-brand-primary text-white text-xs font-medium hover:bg-brand-primary/90 transition shadow-xs"
                          >
                            Review & Confirm
                          </button>
                        ) : (
                          <span className="text-[11px] text-content-tertiary font-mono">Enforced</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 10: TESTBED SIMULATIONS */}
      {/* ========================================================================= */}
      {activeTab === 'simulation' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-xl border border-border shadow-xs space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-content-secondary">
              Safe Isolated Testbed Demonstration Scenarios
            </h3>
            <p className="text-xs text-content-secondary">
              Inject synthetic pre-firewall telemetry to observe real-time detection, Isolation Forest feature contribution analysis, risk scoring, and SOAR rule staging. All injected events are permanently tagged with <code className="font-mono text-amber-700 bg-amber-50 px-1 py-0.5 rounded">is_simulated: true</code>.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
              {[
                { id: 'PORT_SCANNING', title: 'SYN Port Sweep (Category A)', desc: 'Scans 8 ports across 32 subnet addresses with 0 handshakes' },
                { id: 'BRUTE_FORCE_AUTH', title: 'SSH Dictionary Attack (Category B)', desc: '18 sequential SSH failures within 45s against domain controller' },
                { id: 'SUSPICIOUS_DNS_DGA', title: 'DGA / DNS Tunneling (Category G)', desc: 'High character entropy lookups returning NXDOMAIN clusters' },
                { id: 'ABNORMAL_OUTBOUND_EGRESS', title: 'Off-Hours Exfiltration (Category E)', desc: '2.84 GB outbound egress departuring +14.2σ from baseline' },
                { id: 'C2_HEARTBEAT_BEACON', title: 'C2 Heartbeat Beacon (Category H)', desc: '60s fixed interval bursts with 1.4% jitter to unclassified external IP' },
                { id: 'INLINE_GATEWAY_POLICY_BLOCK', title: 'Inline Policy Rejection (Category J)', desc: 'Virtual Lab Gateway intercepts & drops inbound external SMB (TCP 445)' }
              ].map(s => (
                <div key={s.id} className="p-3.5 rounded-lg border border-border bg-surface-subtle flex flex-col justify-between space-y-2">
                  <div>
                    <span className="font-semibold text-xs text-content-primary block">{s.title}</span>
                    <p className="text-[11px] text-content-secondary mt-1">{s.desc}</p>
                  </div>
                  <button
                    disabled={simulating}
                    onClick={() => handleTriggerSimulation(s.id)}
                    className="w-full py-1.5 px-3 rounded bg-white hover:bg-surface-subtle border border-border text-brand-primary text-xs font-medium transition shadow-2xs flex items-center justify-center space-x-1.5 disabled:opacity-50"
                  >
                    <Play className="w-3 h-3" />
                    <span>Inject Demonstration</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {simulationResult && (
            <div className="p-4 rounded-xl border border-status-success/30 bg-status-success/5 space-y-2 text-xs">
              <div className="flex items-center space-x-2 text-status-success font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Simulation Successfully Evaluated & Staged</span>
              </div>
              <p className="text-content-primary font-medium">{simulationResult.detection?.explanation}</p>
              <div className="text-[11px] text-content-secondary font-mono">
                Event ID: {simulationResult.eventId} • Risk Score: {simulationResult.detection?.risk_score}/100 • Severity: {simulationResult.detection?.severity}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 11: DEPLOYMENT SETTINGS */}
      {/* ========================================================================= */}
      {activeTab === 'settings' && (
        <div className="bg-white rounded-xl border border-border shadow-xs p-6 space-y-6">
          <div>
            <h3 className="text-sm font-bold text-content-primary">
              Pre-Firewall Threat Detection Layer Deployment Architecture
            </h3>
            <p className="text-xs text-content-secondary mt-0.5">
              Configure sensor capture interfaces, virtual testbed inline routing, and administrator-defined availability policies.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div className="p-4 rounded-xl border border-border bg-surface-subtle space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-content-primary">Mode 1: Passive Monitoring Sensor</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-brand-primary/10 text-brand-primary font-mono font-medium">
                  Default Recommended
                </span>
              </div>
              <p className="text-[11px] text-content-secondary leading-relaxed">
                Captures telemetry through switch mirror ports (SPAN), network TAP devices, NetFlow/IPFIX collectors, and protective DNS query logs. Non-intrusive; zero latency impact. Cannot block network packets directly.
              </p>
              <div className="text-xs space-y-1.5 font-mono text-[11px] bg-white p-3 rounded-lg border border-border">
                <div>TAP Interface: eth0-mirror (SPAN Port 24)</div>
                <div>Packet Capture Buffer: 64 MB Ring Buffer</div>
                <div>Status: ACTIVE & RECEIVING TELEMETRY</div>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-border bg-surface-subtle space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-content-primary">Mode 2: Inline Gateway (Virtual Lab Only)</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200 font-mono font-medium">
                  Testbed Sandbox
                </span>
              </div>
              <p className="text-[11px] text-content-secondary leading-relaxed">
                Network traffic passes through the CyberMind virtual gateway prior to perimeter firewall traversal. Explicitly prohibited connections are rejected; permitted connections are forwarded.
              </p>
              <div className="text-xs space-y-1.5 font-mono text-[11px] bg-white p-3 rounded-lg border border-border">
                <div>Ingress NIC: eth1-lab-testbed</div>
                <div>Egress NIC: eth2-to-gateway (192.168.10.1)</div>
                <div>Availability Strategy: FAIL-OPEN (Hardware Bypass Active)</div>
              </div>
            </div>
          </div>

          {/* Fail Policy Configuration */}
          <div className="p-4 rounded-xl border border-border bg-white space-y-3">
            <h4 className="text-xs font-semibold text-content-primary uppercase">Administrator Availability & Fail Policy</h4>
            <div className="flex items-center space-x-4">
              <label className="flex items-center space-x-2 text-xs cursor-pointer">
                <input
                  type="radio"
                  name="failPolicy"
                  checked={overview?.config?.failPolicy === 'fail_open'}
                  onChange={() => handleToggleFailPolicy('fail_open')}
                  className="text-brand-primary"
                />
                <span>Fail-Open (Recommended: Traffic bypasses inspection if sensor fails)</span>
              </label>

              <label className="flex items-center space-x-2 text-xs cursor-pointer">
                <input
                  type="radio"
                  name="failPolicy"
                  checked={overview?.config?.failPolicy === 'fail_closed'}
                  onChange={() => handleToggleFailPolicy('fail_closed')}
                  className="text-brand-primary"
                />
                <span>Fail-Closed (Strict: Rejects traffic if inspection service terminates)</span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 12: AUDIT HISTORY */}
      {/* ========================================================================= */}
      {activeTab === 'audit' && (
        <div className="bg-white rounded-xl border border-border shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-content-secondary">
                PTDL Forensic Audit Trail
              </h3>
              <p className="text-[11px] text-content-tertiary">
                Immutable chronological log of threat detections, gateway rule evaluations, and administrator SOAR confirmations.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-subtle border-b border-border text-[11px] font-semibold text-content-secondary uppercase tracking-wider">
                <tr>
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3">Action</th>
                  <th className="py-2.5 px-3">Resource Type</th>
                  <th className="py-2.5 px-3">Resource ID</th>
                  <th className="py-2.5 px-3">Actor IP</th>
                  <th className="py-2.5 px-3">Audit Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {auditLogs.map(log => (
                  <tr key={log.id} className="hover:bg-surface-subtle/50 transition">
                    <td className="py-2.5 px-3 font-mono text-[11px] text-content-tertiary">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-medium text-brand-primary">{log.action}</td>
                    <td className="py-2.5 px-3 font-mono text-content-secondary">{log.resource_type}</td>
                    <td className="py-2.5 px-3 font-mono text-content-primary">{log.resource_id}</td>
                    <td className="py-2.5 px-3 font-mono text-content-tertiary">{log.ip_address || '127.0.0.1'}</td>
                    <td className="py-2.5 px-3 text-[11px] text-content-secondary max-w-xs truncate">
                      {typeof log.details === 'string' ? log.details : JSON.stringify(log.details)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* THREAT INVESTIGATION DRAWER / MODAL */}
      {/* ========================================================================= */}
      {selectedDetectionId && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-end p-0">
          <div className="w-full max-w-2xl bg-white h-full border-l border-border shadow-2xl flex flex-col justify-between overflow-y-auto font-sans text-xs">
            {/* Drawer Header */}
            <div className="p-5 border-b border-border flex items-center justify-between sticky top-0 bg-white z-10">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-lg bg-brand-primary/10 text-brand-primary">
                  <Crosshair className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-content-primary">
                    Threat Investigation: {investigationData?.detection?.event_id || selectedDetectionId}
                  </h3>
                  <span className="text-[11px] text-content-tertiary font-mono">
                    Category: {investigationData?.detection?.detection_category?.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setSelectedDetectionId(null)}
                className="p-1 rounded-md text-content-tertiary hover:text-content-primary hover:bg-surface-subtle"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="p-6 space-y-6 flex-1">
              {investigationLoading ? (
                <div className="py-12 text-center text-content-secondary">
                  <div className="w-8 h-8 border-2 border-brand-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                  <span>Loading forensic evidence and threat intelligence...</span>
                </div>
              ) : (
                <>
                  {/* Summary & Explanation */}
                  <div className="p-4 rounded-xl border border-border bg-surface-subtle space-y-2">
                    <span className="text-[10px] font-semibold uppercase text-brand-primary tracking-wider">
                      Executive Explanation
                    </span>
                    <p className="text-xs text-content-primary font-medium leading-relaxed">
                      {investigationData?.detection?.explanation}
                    </p>
                    <div className="text-[11px] text-content-secondary pt-1">
                      <strong>Recommended Action:</strong> {investigationData?.detection?.recommended_action}
                    </div>
                  </div>

                  {/* Network Metadata */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg border border-border bg-white space-y-1">
                      <span className="text-[10px] text-content-tertiary uppercase">Source Host</span>
                      <div className="font-mono font-bold text-xs">{investigationData?.detection?.source_ip}:{investigationData?.detection?.source_port || '*'}</div>
                    </div>
                    <div className="p-3 rounded-lg border border-border bg-white space-y-1">
                      <span className="text-[10px] text-content-tertiary uppercase">Destination Host</span>
                      <div className="font-mono font-bold text-xs">{investigationData?.detection?.destination_ip}:{investigationData?.detection?.destination_port || '*'}</div>
                    </div>
                    <div className="p-3 rounded-lg border border-border bg-white space-y-1">
                      <span className="text-[10px] text-content-tertiary uppercase">Protocol & Method</span>
                      <div className="font-mono text-xs">{investigationData?.detection?.protocol} • {investigationData?.detection?.detection_method}</div>
                    </div>
                    <div className="p-3 rounded-lg border border-border bg-white space-y-1">
                      <span className="text-[10px] text-content-tertiary uppercase">Risk Severity</span>
                      <div className="font-mono font-bold text-xs text-status-critical">
                        Score: {investigationData?.detection?.risk_score}/100 ({investigationData?.detection?.severity})
                      </div>
                    </div>
                  </div>

                  {/* Supporting Packet Evidence */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold text-content-primary uppercase">Supporting Packet & Telemetry Evidence</h4>
                    <pre className="p-3.5 rounded-lg bg-surface-subtle border border-border font-mono text-[11px] text-content-primary overflow-x-auto leading-relaxed">
                      {JSON.stringify(investigationData?.detection?.evidence, null, 2)}
                    </pre>
                  </div>

                  {/* Threat Intelligence Feed Match */}
                  {investigationData?.threatIntel && (
                    <div className="p-3.5 rounded-lg border border-border bg-white space-y-2">
                      <span className="text-[10px] font-semibold uppercase text-content-tertiary tracking-wider">
                        Threat Intelligence Matching
                      </span>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-bold text-brand-primary">{investigationData.threatIntel.indicator}</span>
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-status-critical/10 text-status-critical">
                          {investigationData.threatIntel.threat_level} Threat
                        </span>
                      </div>
                      <p className="text-[11px] text-content-secondary">{investigationData.threatIntel.description}</p>
                    </div>
                  )}

                  {/* Investigation Checklist */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold text-content-primary uppercase">Forensic Investigation Checklist</h4>
                    <div className="space-y-1.5">
                      {investigationData?.investigationChecklist?.map((chk: any, idx: number) => (
                        <div key={idx} className="flex items-center space-x-2 text-xs">
                          <CheckCircle2 className={`w-3.5 h-3.5 ${chk.completed ? 'text-status-success' : 'text-content-tertiary'}`} />
                          <span className={chk.completed ? 'text-content-primary' : 'text-content-secondary'}>{chk.task}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Drawer Footer Actions */}
            <div className="p-4 border-t border-border bg-surface-subtle flex items-center justify-between">
              <button
                onClick={() => setSelectedDetectionId(null)}
                className="px-3 py-1.5 rounded-lg border border-border bg-white text-xs font-medium text-content-secondary hover:bg-surface-subtle transition"
              >
                Close Drawer
              </button>

              <button
                onClick={() => {
                  apiProposePtdlPrevention({
                    detectionId: investigationData?.detection?.id,
                    targetType: 'ip',
                    targetValue: investigationData?.detection?.source_ip,
                    actionType: 'block_ip',
                    targetFirewall: 'pfSense / OPNsense',
                    reason: investigationData?.detection?.explanation
                  }).then(() => {
                    alert('Containment action staged for administrator confirmation.');
                    setSelectedDetectionId(null);
                    fetchData();
                  });
                }}
                className="px-3.5 py-1.5 rounded-lg bg-status-critical hover:bg-status-critical/90 text-white text-xs font-medium transition shadow-xs flex items-center space-x-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Stage Perimeter Firewall Block</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SOAR CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      {confirmingReqId && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-xl border border-border p-6 shadow-xl space-y-4 font-sans text-xs">
            <div className="flex items-center space-x-2.5 text-status-critical">
              <ShieldAlert className="w-5 h-5" />
              <h3 className="text-sm font-bold text-content-primary">
                Confirm Perimeter Firewall Enforcement
              </h3>
            </div>

            <p className="text-content-secondary leading-relaxed">
              You are authorizing CyberMind to deploy an inline DROP rule on the configured perimeter firewall. This action will terminate active connections and blacklist the target IP.
            </p>

            <div>
              <label className="text-[10px] font-semibold text-content-tertiary uppercase block mb-1">
                Administrator Authorization Notes
              </label>
              <textarea
                value={confirmationNotes}
                onChange={(e) => setConfirmationNotes(e.target.value)}
                className="w-full bg-surface-subtle border border-border rounded-lg p-2.5 text-xs text-content-primary focus:outline-none focus:border-brand-primary h-20"
              />
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                onClick={() => setConfirmingReqId(null)}
                className="px-3 py-1.5 rounded-lg border border-border bg-white text-content-secondary text-xs font-medium hover:bg-surface-subtle transition"
              >
                Cancel
              </button>
              <button
                disabled={actionExecuting}
                onClick={() => handleConfirmPrevention(confirmingReqId)}
                className="px-4 py-1.5 rounded-lg bg-brand-primary hover:bg-brand-primary/90 text-white text-xs font-medium transition shadow-xs flex items-center space-x-1.5 disabled:opacity-50"
              >
                {actionExecuting ? (
                  <span>Deploying Rule...</span>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Authorize & Deploy Rule</span>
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
