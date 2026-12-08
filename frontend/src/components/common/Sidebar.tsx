import React from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Shield,
  Activity,
  AlertTriangle,
  FolderLock,
  Monitor,
  Users,
  GraduationCap,
  Calendar,
  FileText,
  Briefcase,
  History,
  FileCheck,
  Network,
  Laptop,
  ScrollText,
  Crosshair,
  Radio,
  SearchCode,
  ShieldCheck,
  UserCheck,
  Boxes,
  Sliders,
  Settings,
  Download,
  CheckCircle2,
  Building2,
  Info,
  X
} from 'lucide-react';

interface SidebarProps {
  activeView: string;
  onSelectView: (view: string) => void;
  onOpenReport?: () => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  onOpenReport,
  isOpenMobile = false,
  onCloseMobile
}) => {
  const { user, setActiveEnv } = useAuth();

  const handleNav = (viewId: string, env?: 'academic' | 'business' | 'it_operations' | 'network_protection') => {
    onSelectView(viewId);
    if (env) {
      setActiveEnv(env);
    }
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  const role = user?.role || 'Examiner';
  const isSuperAdmin = role === 'Super Administrator' || role === 'admin';
  const isAcademicRole =
    isSuperAdmin ||
    role === 'Examiner' ||
    role === 'College Administrator' ||
    role === 'College IT Administrator' ||
    role === 'Student' ||
    role === 'Teacher';
  const isBusinessRole = isSuperAdmin || role === 'Business Owner' || role === 'Business Executive';
  const isITRole = isSuperAdmin || role === 'IT Administrator' || role === 'Security Analyst' || role === 'SOC Lead';

  return (
    <>
      {/* Mobile / Tablet Overlay */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-border flex flex-col h-full shrink-0 select-none text-content-secondary font-sans text-[14px] overflow-hidden transform transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0 shadow-xl' : '-translate-x-full'
        }`}
      >
        {/* Brand Header - Permanently Pinned */}
        <div className="px-4 py-4 border-b border-border shrink-0 bg-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-brand-primary text-white flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-bold tracking-tight text-content-primary text-[15px] font-sans truncate">
                  CyberMind
                </span>
                <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-brand-50 text-brand-primary border border-brand-200 shrink-0">
                  Enterprise
                </span>
              </div>
              <p className="text-[11px] text-content-tertiary font-medium truncate">
                Security Operations Suite
              </p>
            </div>
          </div>

          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="lg:hidden p-1.5 rounded-md text-content-tertiary hover:text-content-primary hover:bg-surface-subtle transition-colors duration-150 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Task-Organized Navigation - Scrollable Content */}
        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
          {/* Mobile Environment Switcher (visible below md when top pills hide) */}
          <div className="md:hidden pb-3 border-b border-border">
            <div className="px-2.5 mb-1.5 text-[11px] font-semibold tracking-wider text-content-tertiary uppercase">
              Environment
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => handleNav('exam-sentinel', 'academic')}
                className="px-2.5 py-2 rounded-md border border-border bg-surface-subtle hover:bg-white text-[12px] font-medium text-content-primary text-left transition-colors duration-150"
              >
                Academic
              </button>
              <button
                onClick={() => handleNav('business-overview', 'business')}
                className="px-2.5 py-2 rounded-md border border-border bg-surface-subtle hover:bg-white text-[12px] font-medium text-content-primary text-left transition-colors duration-150"
              >
                Business
              </button>
              <button
                onClick={() => handleNav('endpoints', 'it_operations')}
                className="px-2.5 py-2 rounded-md border border-border bg-surface-subtle hover:bg-white text-[12px] font-medium text-content-primary text-left transition-colors duration-150"
              >
                IT SOC
              </button>
              <button
                onClick={() => handleNav('ptdl-overview', 'network_protection')}
                className="px-2.5 py-2 rounded-md border border-border bg-surface-subtle hover:bg-white text-[12px] font-medium text-content-primary text-left transition-colors duration-150"
              >
                PTDL
              </button>
            </div>
          </div>

          {/* 1. OVERVIEW (Visible to all authorized users) */}
          <div>
            <div className="px-2.5 mb-1.5 text-[11px] font-semibold tracking-wider text-content-tertiary uppercase">
              Overview
            </div>
            <nav className="space-y-1">
              <button
                onClick={() => handleNav('platform-guide')}
                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left transition-colors duration-150 ${
                  activeView === 'platform-guide'
                    ? 'bg-brand-50 text-brand-primary font-semibold border border-brand-200/70'
                    : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle font-medium'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Info className="w-4 h-4 text-brand-primary shrink-0" />
                  <span className="text-[14px]">Platform Guide</span>
                </div>
                <span className="text-[11px] font-semibold bg-white text-brand-primary px-1.5 py-0.5 rounded border border-brand-200">
                  Tour
                </span>
              </button>

              <button
                onClick={() => handleNav('overview')}
                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left transition-colors duration-150 ${
                  activeView === 'overview'
                    ? 'bg-brand-50 text-brand-primary font-semibold border border-brand-200/70'
                    : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle font-medium'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Activity className="w-4 h-4 shrink-0" />
                  <span className="text-[14px]">Overview</span>
                </div>
              </button>

              <button
                onClick={() => handleNav('alerts')}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                  activeView === 'alerts'
                    ? 'bg-brand-primary/10 text-brand-primary font-medium'
                    : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Security Alerts</span>
                </div>
              </button>

              <button
                onClick={() => handleNav('incidents')}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                  activeView === 'incidents'
                    ? 'bg-brand-primary/10 text-brand-primary font-medium'
                    : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <FolderLock className="w-3.5 h-3.5" />
                  <span>Incidents</span>
                </div>
              </button>
            </nav>
          </div>

          {/* 2. ACADEMIC SECURITY (College Lab & Exam Invigilation) */}
          {isAcademicRole && (
            <div>
              <div className="px-2 mb-1.5 text-[10px] font-semibold tracking-wider text-content-tertiary uppercase">
                Academic Security
              </div>
              <nav className="space-y-0.5">
                <button
                  onClick={() => handleNav('exam-sentinel', 'academic')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'exam-sentinel' || activeView === 'exam-monitoring'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Monitor className="w-3.5 h-3.5" />
                    <span>Examination Monitoring</span>
                  </div>
                  <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-status-success/15 text-status-success">
                    Active
                  </span>
                </button>

                <button
                  onClick={() => handleNav('live-monitoring', 'academic')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'live-monitoring'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Radio className="w-3.5 h-3.5" />
                    <span>Live Endpoint Monitoring</span>
                  </div>
                  <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-brand-50 text-brand-primary border border-brand-200">
                    Live
                  </span>
                </button>

                <button
                  onClick={() => handleNav('lab-workstations', 'academic')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'lab-workstations'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Laptop className="w-3.5 h-3.5" />
                    <span>Lab Workstations</span>
                  </div>
                  <span className="text-[10px] text-content-tertiary">30 Desks</span>
                </button>

                <button
                  onClick={() => handleNav('students', 'academic')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'students'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Users className="w-3.5 h-3.5" />
                    <span>Students</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNav('exam-sessions', 'academic')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'exam-sessions'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Examination Sessions</span>
                  </div>
                </button>

                <button
                  onClick={() => {
                    if (onOpenReport) onOpenReport();
                    else handleNav('exam-reports', 'academic');
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'exam-reports'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <FileText className="w-3.5 h-3.5" />
                    <span>Examination Reports</span>
                  </div>
                </button>
              </nav>
            </div>
          )}

          {/* 3. BUSINESS SECURITY (Plain English Non-Technical View) */}
          {isBusinessRole && (
            <div>
              <div className="px-2 mb-1.5 text-[10px] font-semibold tracking-wider text-content-tertiary uppercase">
                Business Security
              </div>
              <nav className="space-y-0.5">
                <button
                  onClick={() => handleNav('business-overview', 'business')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'business-overview' || activeView === 'executive-reports'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>Business Overview</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNav('business-activity', 'business')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'business-activity'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <History className="w-3.5 h-3.5" />
                    <span>Security Activity</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNav('business-assets', 'business')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'business-assets'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Laptop className="w-3.5 h-3.5" />
                    <span>Office Devices</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNav('business-onboarding', 'business')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'business-onboarding'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Company Profile</span>
                  </div>
                </button>

                <button
                  onClick={() => {
                    if (onOpenReport) onOpenReport();
                    else handleNav('business-reports', 'business');
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'business-reports'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <FileCheck className="w-3.5 h-3.5" />
                    <span>Business Reports</span>
                  </div>
                </button>
              </nav>
            </div>
          )}

          {/* 4. IT OPERATIONS (Enterprise SOC Telemetry & Containment) */}
          {isITRole && (
            <div>
              <div className="px-2 mb-1.5 text-[10px] font-semibold tracking-wider text-content-tertiary uppercase">
                IT Operations
              </div>
              <nav className="space-y-0.5">
                <button
                  onClick={() => handleNav('network-monitoring', 'it_operations')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'network-monitoring' || activeView === 'soc-dashboard'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Network className="w-3.5 h-3.5" />
                    <span>Network Monitoring</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNav('assets-devices', 'it_operations')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'assets-devices'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Laptop className="w-3.5 h-3.5" />
                    <span>Assets & Devices</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNav('event-logs', 'it_operations')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'event-logs' || activeView === 'log-ingestion'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <ScrollText className="w-3.5 h-3.5" />
                    <span>Event Logs</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNav('threat-detection', 'it_operations')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'threat-detection' || activeView === 'soc-analytics'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Crosshair className="w-3.5 h-3.5" />
                    <span>Threat Detection</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNav('threat-intelligence', 'it_operations')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'threat-intelligence'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Radio className="w-3.5 h-3.5" />
                    <span>Threat Intelligence</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNav('incident-investigation', 'it_operations')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'incident-investigation'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <SearchCode className="w-3.5 h-3.5" />
                    <span>Incident Investigation</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNav('response-actions', 'it_operations')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'response-actions' || activeView === 'incidents-soar'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Response Actions</span>
                  </div>
                </button>
              </nav>
            </div>
          )}

          {/* 5. NETWORK PROTECTION (CyberMind PTDL – Pre-Firewall Threat Detection Layer) */}
          {isITRole && (
            <div>
              <div className="px-2 mb-1.5 flex items-center justify-between">
                <span className="text-[10px] font-semibold tracking-wider text-content-tertiary uppercase">
                  Network Protection
                </span>
                <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-brand-primary/10 text-brand-primary font-medium">
                  PTDL
                </span>
              </div>
              <nav className="space-y-0.5">
                <button
                  onClick={() => handleNav('ptdl-overview', 'network_protection')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'ptdl-overview'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Shield className="w-3.5 h-3.5 text-brand-primary" />
                    <span>PTDL Overview</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNav('ptdl-events', 'network_protection')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'ptdl-events'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Activity className="w-3.5 h-3.5" />
                    <span>Live Network Events</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNav('ptdl-detection', 'network_protection')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'ptdl-detection'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Crosshair className="w-3.5 h-3.5" />
                    <span>Threat Detection</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNav('ptdl-connections', 'network_protection')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'ptdl-connections'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Network className="w-3.5 h-3.5" />
                    <span>Network Connections</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNav('ptdl-suspicious-ips', 'network_protection')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'ptdl-suspicious-ips'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Radio className="w-3.5 h-3.5" />
                    <span>Suspicious IPs</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNav('ptdl-dns', 'network_protection')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'ptdl-dns'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <SearchCode className="w-3.5 h-3.5" />
                    <span>DNS Monitoring</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNav('ptdl-risk', 'network_protection')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'ptdl-risk'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Risk Analysis</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNav('ptdl-firewall', 'network_protection')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'ptdl-firewall'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Boxes className="w-3.5 h-3.5" />
                    <span>Firewall Integrations</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNav('ptdl-prevention', 'network_protection')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'ptdl-prevention'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Prevention Requests</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNav('ptdl-settings', 'network_protection')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'ptdl-settings'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Settings className="w-3.5 h-3.5" />
                    <span>Deployment Settings</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNav('ptdl-audit', 'network_protection')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'ptdl-audit'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <ScrollText className="w-3.5 h-3.5" />
                    <span>Audit History</span>
                  </div>
                </button>
              </nav>
            </div>
          )}

          {/* 6. ADMINISTRATION */}
          {isITRole && (
            <div>
              <div className="px-2 mb-1.5 text-[10px] font-semibold tracking-wider text-content-tertiary uppercase">
                Administration
              </div>
              <nav className="space-y-0.5">
                <button
                  onClick={() => handleNav('users-roles', 'it_operations')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'users-roles'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Users & Roles</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNav('integrations', 'it_operations')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'integrations'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Boxes className="w-3.5 h-3.5" />
                    <span>Integrations</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNav('security-policies', 'it_operations')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'security-policies'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Security Policies</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNav('audit-logs', 'it_operations')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'audit-logs'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <ScrollText className="w-3.5 h-3.5" />
                    <span>Audit Logs</span>
                  </div>
                </button>

                <button
                  onClick={() => handleNav('settings')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                    activeView === 'settings'
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Settings className="w-3.5 h-3.5" />
                    <span>Settings</span>
                  </div>
                </button>
              </nav>
            </div>
          )}
        </div>

      {/* Bottom Summary Bar */}
      <div className="p-3 border-t border-border bg-surface-subtle space-y-2">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center space-x-1.5">
            <span className="w-2 h-2 rounded-full bg-status-success" />
            <span className="text-[11px] font-medium text-content-primary">System Online</span>
          </div>
          <span className="text-[10px] text-content-tertiary">All Nodes Synced</span>
        </div>

        <button
          onClick={onOpenReport}
          className="w-full flex items-center justify-center space-x-1.5 py-1.5 px-3 rounded-md bg-white hover:bg-surface-subtle border border-border text-content-primary text-xs font-medium transition shadow-xs"
        >
          <Download className="w-3.5 h-3.5 text-brand-primary" />
          <span>Export Security Report</span>
        </button>

        <div className="pt-0.5 text-center">
          <p className="text-[11px] text-content-tertiary">CyberMind Enterprise v2.4</p>
        </div>
      </div>
    </aside>
    </>
  );
};
