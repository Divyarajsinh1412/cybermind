import React, { useState, useEffect } from 'react';
import {
  apiGetBusinessOverview,
  apiGetBusinessAlerts,
  apiRequestITReview,
  apiGetBusinessSummary,
  apiGetExecutiveReport,
  apiGetBusinessOnboarding,
  apiSaveBusinessOnboarding,
  apiGetBusinessAssets,
  apiCreateBusinessAsset,
  apiUpdateBusinessAsset,
  apiDeleteBusinessAsset,
  apiGetBusinessNotificationsPreferences,
  apiUpdateBusinessNotificationsPreferences
} from '../../services/api';
import {
  Briefcase,
  ShieldCheck,
  AlertTriangle,
  ShieldAlert,
  Laptop,
  CheckCircle,
  FileText,
  Printer,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Clock,
  ArrowRight,
  UserCheck,
  Info,
  Calendar,
  X,
  Plus,
  Trash2,
  Edit,
  Server,
  Cloud,
  Database,
  Building2,
  Mail,
  Phone,
  Send,
  Download,
  Search,
  Filter
} from 'lucide-react';

interface BusinessGuardianPageProps {
  activeNavView?: string;
}

export const BusinessGuardianPage: React.FC<BusinessGuardianPageProps> = ({ activeNavView }) => {
  // Navigation sub-tab state
  const [activeTab, setActiveTab] = useState<'overview' | 'assets' | 'reports' | 'onboarding' | 'notifications'>('overview');

  useEffect(() => {
    if (activeNavView === 'business-overview' || activeNavView === 'business-activity') {
      setActiveTab('overview');
    } else if (activeNavView === 'business-reports' || activeNavView === 'executive-reports') {
      setActiveTab('reports');
    } else if (activeNavView === 'business-assets') {
      setActiveTab('assets');
    } else if (activeNavView === 'business-onboarding') {
      setActiveTab('onboarding');
    }
  }, [activeNavView]);

  // Core Data
  const [overview, setOverview] = useState<any | null>(null);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [summary, setSummary] = useState<any | null>(null);
  const [report, setReport] = useState<any | null>(null);
  const [assets, setAssets] = useState<any[]>([]);
  const [onboarding, setOnboarding] = useState<any | null>(null);
  const [notificationsPref, setNotificationsPref] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modals & Drawers
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedReportType, setSelectedReportType] = useState('monthly');
  const [expandedTechId, setExpandedTechId] = useState<string | null>(null);
  const [showAddAssetModal, setShowAddAssetModal] = useState(false);
  const [editingAsset, setEditingAsset] = useState<any | null>(null);
  const [assetSearchQuery, setAssetSearchQuery] = useState('');
  const [assetTypeFilter, setAssetTypeFilter] = useState('ALL');

  const showNotification = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedbackMsg({ type, text });
    setTimeout(() => setFeedbackMsg(null), 4000);
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [ov, al, sm, rp, asList, ob, np] = await Promise.all([
        apiGetBusinessOverview(),
        apiGetBusinessAlerts(),
        apiGetBusinessSummary(),
        apiGetExecutiveReport('monthly'),
        apiGetBusinessAssets(),
        apiGetBusinessOnboarding(),
        apiGetBusinessNotificationsPreferences()
      ]);
      setOverview(ov);
      setAlerts(al);
      setSummary(sm);
      setReport(rp);
      setAssets(asList);
      setOnboarding(ob);
      setNotificationsPref(np);
    } catch (err) {
      console.error('Business Guardian error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const toggleTechDetails = (alertId: string) => {
    setExpandedTechId(expandedTechId === alertId ? null : alertId);
  };

  const handleRequestITReview = async (alertId: string) => {
    try {
      await apiRequestITReview(alertId, { notes: 'Requested urgent review by business owner via portal' });
      showNotification('Alert dispatched to your IT administrator. They have been notified to inspect this computer.');
      fetchData();
    } catch (err: any) {
      showNotification(err.message, 'error');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Filtered Assets
  const filteredAssets = assets.filter((a) => {
    const matchesSearch =
      !assetSearchQuery ||
      a.name.toLowerCase().includes(assetSearchQuery.toLowerCase()) ||
      a.ipAddress.includes(assetSearchQuery) ||
      (a.ownerName && a.ownerName.toLowerCase().includes(assetSearchQuery.toLowerCase())) ||
      (a.location && a.location.toLowerCase().includes(assetSearchQuery.toLowerCase()));

    const matchesType = assetTypeFilter === 'ALL' || a.type === assetTypeFilter;
    return matchesSearch && matchesType;
  });

  const condition = overview?.overallStatus || 'Protected';
  const isProtected = condition === 'Protected';
  const isCritical = condition === 'Critical Issue';
  const isAttention = condition === 'Attention Required';

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-7xl mx-auto font-sans text-content-primary">
      {/* 1. PAGE HEADER */}
      <div className="bg-white border border-border rounded-xl p-5 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[18px] sm:text-[22px] font-bold text-content-primary flex items-center gap-2.5">
              <span className="p-2 rounded-lg bg-status-successBg text-status-success border border-status-successBorder">
                <Briefcase className="w-5 h-5" />
              </span>
              <span>Business Guardian</span>
            </h1>
            <span className="text-[11px] font-semibold uppercase px-2.5 py-0.5 rounded-md bg-status-successBg text-status-success border border-status-successBorder">
              Executive Portal
            </span>
          </div>
          <p className="text-[13px] sm:text-[14px] text-content-secondary mt-1">
            {overview?.companyName || 'Organization Security Overview'} • Plain-English cybersecurity risk visibility for leadership.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => {
              setSelectedReportType('monthly');
              setShowReportModal(true);
            }}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-white hover:bg-surface-subtle border border-border text-content-primary text-[13px] font-semibold transition-colors duration-150"
          >
            <Download className="w-4 h-4 text-brand-primary" />
            <span>Download Security Report</span>
          </button>
        </div>
      </div>

      {/* Feedback Toast */}
      {feedbackMsg && (
        <div
          className={`p-4 rounded-xl text-sm font-semibold border flex items-center justify-between shadow-xs ${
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

      {/* 2. NAVIGATION SUB-TABS */}
      <div className="flex items-center space-x-1.5 bg-surface-subtle p-1 rounded-xl border border-border w-fit flex-wrap">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition ${
            activeTab === 'overview'
              ? 'bg-white text-brand-primary shadow-xs'
              : 'text-content-secondary hover:text-content-primary'
          }`}
        >
          Overview &amp; Alerts
        </button>
        <button
          onClick={() => setActiveTab('assets')}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition ${
            activeTab === 'assets'
              ? 'bg-white text-brand-primary shadow-xs'
              : 'text-content-secondary hover:text-content-primary'
          }`}
        >
          Office Devices ({assets.length})
        </button>
        <button
          onClick={() => setActiveTab('reports')}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition ${
            activeTab === 'reports'
              ? 'bg-white text-brand-primary shadow-xs'
              : 'text-content-secondary hover:text-content-primary'
          }`}
        >
          Security Reports
        </button>
        <button
          onClick={() => setActiveTab('onboarding')}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition ${
            activeTab === 'onboarding'
              ? 'bg-white text-brand-primary shadow-xs'
              : 'text-content-secondary hover:text-content-primary'
          }`}
        >
          Company Profile
        </button>
        <button
          onClick={() => setActiveTab('notifications')}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition ${
            activeTab === 'notifications'
              ? 'bg-white text-brand-primary shadow-xs'
              : 'text-content-secondary hover:text-content-primary'
          }`}
        >
          Alert Routing
        </button>
      </div>

      {/* 3. TAB VIEW: OVERVIEW & ALERTS */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          {/* Overall Security Condition Banner */}
          <div
            className={`p-5 rounded-xl border shadow-card transition-colors duration-150 ${
              isCritical
                ? 'bg-status-criticalBg/50 border-status-critical/40'
                : isAttention
                ? 'bg-status-warningBg/50 border-status-warning/40'
                : 'bg-status-successBg/50 border-status-success/40'
            }`}
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div
                  className={`p-2.5 rounded-xl shrink-0 shadow-xs ${
                    isCritical
                      ? 'bg-status-critical text-white'
                      : isAttention
                      ? 'bg-status-warning text-white'
                      : 'bg-status-success text-white'
                  }`}
                >
                  {isProtected ? (
                    <ShieldCheck className="w-6 h-6" />
                  ) : isCritical ? (
                    <ShieldAlert className="w-6 h-6" />
                  ) : (
                    <AlertTriangle className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[12px] font-semibold uppercase tracking-wider text-content-tertiary">
                      Current Security Condition
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold uppercase ${
                        isCritical
                          ? 'bg-status-critical text-white'
                          : isAttention
                          ? 'bg-status-warning text-white'
                          : 'bg-status-success text-white'
                      }`}
                    >
                      {condition}
                    </span>
                  </div>
                  <h2 className="text-[18px] sm:text-[20px] font-bold text-content-primary mt-1 leading-snug">
                    {loading ? 'Loading organizational security posture...' : overview?.statusDescription}
                  </h2>
                  <p className="text-[12px] sm:text-[13px] text-content-secondary mt-1">
                    Last data collection:{' '}
                    <span className="font-mono font-semibold">
                      {overview?.lastCollectionTimestamp ? new Date(overview.lastCollectionTimestamp).toLocaleTimeString() : '—'}
                    </span>
                  </p>
                </div>
              </div>

              {/* Status Checklist Summary Badges */}
              <div className="flex flex-col items-start lg:items-end justify-center gap-2 shrink-0">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-border">
                  <span className="text-[12px] font-medium text-content-secondary">Unresolved Issues:</span>
                  <span className={`px-2 py-0.5 rounded text-[12px] font-bold ${
                    (overview?.unresolvedIncidentsCount ?? 0) > 0
                      ? 'bg-status-criticalBg text-status-critical border border-status-criticalBorder'
                      : 'bg-status-successBg text-status-success border border-status-successBorder'
                  }`}>
                    {loading ? '—' : (overview?.unresolvedIncidentsCount ?? 0)}
                  </span>
                </div>

                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-border">
                  <span className="text-[12px] font-medium text-content-secondary">Devices Requiring Attention:</span>
                  <span className="px-2 py-0.5 rounded bg-surface-subtle text-content-primary border border-border font-bold text-[12px]">
                    {loading ? '—' : (overview?.devicesRequiringAttention ?? 0)}
                  </span>
                </div>

                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-border">
                  <span className="text-[12px] font-medium text-content-secondary">Events This Week:</span>
                  <span className="px-2 py-0.5 rounded bg-brand-50 text-brand-primary border border-brand-200 font-bold text-[12px]">
                    {loading ? '—' : (overview?.eventsThisWeek ?? 0)}
                  </span>
                </div>
              </div>
            </div>

            {/* Honest Disclosure Notice */}
            <div className="mt-4 pt-3 border-t border-border/60 text-[12px] text-content-secondary flex items-start gap-2">
              <Info className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
              <span>
                {overview?.disclosureNotice ||
                  'Monitoring is active. An absence of alerts indicates no detected threats under current policy, not absolute protection against unknown vectors.'}
              </span>
            </div>
          </div>

          {/* Horizontal Executive Metrics Cards (16-24px spacing, real API values) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-border rounded-xl p-4 shadow-card hover:shadow-card-hover transition-shadow duration-150">
              <p className="text-[12px] font-semibold text-content-tertiary uppercase tracking-wider">Total Office Devices</p>
              <div className="flex items-baseline gap-2 mt-1.5">
                <span className="text-[24px] font-bold text-content-primary">{loading ? '—' : assets.length}</span>
                <span className="text-[12px] text-status-success font-semibold">Monitored</span>
              </div>
              <p className="text-[12px] text-content-secondary mt-1">Registered organization endpoints</p>
            </div>

            <div className="bg-white border border-border rounded-xl p-4 shadow-card hover:shadow-card-hover transition-shadow duration-150">
              <p className="text-[12px] font-semibold text-content-tertiary uppercase tracking-wider">Security Alerts</p>
              <div className="flex items-baseline gap-2 mt-1.5">
                <span
                  className={`text-[24px] font-bold ${
                    alerts.length > 0 ? 'text-status-warning' : 'text-status-success'
                  }`}
                >
                  {loading ? '—' : alerts.length}
                </span>
                <span className="text-[12px] text-content-secondary font-medium">To Review</span>
              </div>
              <p className="text-[12px] text-content-secondary mt-1">Requires leadership attention</p>
            </div>

            <div className="bg-white border border-border rounded-xl p-4 shadow-card hover:shadow-card-hover transition-shadow duration-150">
              <p className="text-[12px] font-semibold text-content-tertiary uppercase tracking-wider">Security Health Grade</p>
              <div className="flex items-baseline gap-2 mt-1.5">
                <span className="text-[24px] font-bold text-brand-primary">
                  {loading ? '—' : (summary?.overallGrade?.split(' ')[0] || 'N/A')}
                </span>
                <span className="text-[12px] text-content-secondary font-semibold">
                  {report?.complianceScore || ''}
                </span>
              </div>
              <p className="text-[12px] text-content-secondary mt-1">Policy compliance posture</p>
            </div>

            <div className="bg-white border border-border rounded-xl p-4 shadow-card hover:shadow-card-hover transition-shadow duration-150">
              <p className="text-[12px] font-semibold text-content-tertiary uppercase tracking-wider">Blocked Attempts</p>
              <div className="flex items-baseline gap-2 mt-1.5">
                <span className="text-[24px] font-bold text-status-success">
                  {loading ? '—' : (summary?.suspiciousActivitiesPrevented ?? 0)}
                </span>
                <span className="text-[12px] text-content-secondary font-medium">Safeguarded</span>
              </div>
              <p className="text-[12px] text-content-secondary mt-1">Suspicious activities prevented</p>
            </div>
          </div>

          {/* Important Security Alerts (Plain English 6-Point Structure) */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-content-primary">Important Security Alerts</h3>
                <p className="text-xs text-content-secondary">
                  Each alert is translated into clear business language answering what happened, why it matters, and what to do next.
                </p>
              </div>
              <span className="text-xs text-content-tertiary">Showing {alerts.length} alerts</span>
            </div>

            {alerts.length === 0 ? (
              <div className="bg-white border border-border rounded-lg p-8 text-center text-xs text-content-secondary space-y-2">
                <CheckCircle className="w-8 h-8 text-status-success mx-auto" />
                <p className="font-semibold text-content-primary">No Unresolved Security Alerts</p>
                <p className="text-content-tertiary">
                  All monitored company computers and accounts are operating within standard parameters.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {alerts.map((alert) => {
                  const p = alert.sixPoints || {};
                  const isCrit = alert.riskLevel === 'Critical' || alert.riskLevel === 'High';
                  const isTechExpanded = expandedTechId === alert.id;

                  return (
                    <div
                      key={alert.id}
                      className="bg-white border border-border rounded-lg p-5 shadow-xs transition hover:border-brand-primary/40 space-y-4"
                    >
                      {/* Top Header of Alert */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border">
                        <div className="flex items-center space-x-2.5">
                          <span
                            className={`p-1.5 rounded-md ${
                              isCrit ? 'bg-status-critical/15 text-status-critical' : 'bg-status-warning/15 text-status-warning'
                            }`}
                          >
                            <AlertTriangle className="w-4 h-4" />
                          </span>
                          <div>
                            <h4 className="text-xs font-semibold text-content-primary">{alert.title}</h4>
                            <span className="text-[10px] text-content-tertiary">
                              Observed on {new Date(alert.createdAt).toLocaleString()} • {alert.deviceAffected}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                              isCrit ? 'bg-status-critical/15 text-status-critical' : 'bg-status-warning/15 text-status-warning'
                            }`}
                          >
                            {alert.riskLevel}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-surface-subtle text-content-secondary border border-border">
                            {alert.status}
                          </span>
                        </div>
                      </div>

                      {/* The 6 Standardized Business Questions & Answers */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        <div className="p-3 rounded-md bg-surface-subtle border border-border space-y-1">
                          <span className="font-semibold text-content-primary flex items-center space-x-1.5">
                            <span className="w-4 h-4 rounded-full bg-brand-primary/10 text-brand-primary flex items-center justify-center text-[10px]">
                              1
                            </span>
                            <span>What happened?</span>
                          </span>
                          <p className="text-content-secondary leading-relaxed pl-5.5">{p.whatHappened}</p>
                        </div>

                        <div className="p-3 rounded-md bg-surface-subtle border border-border space-y-1">
                          <span className="font-semibold text-content-primary flex items-center space-x-1.5">
                            <span className="w-4 h-4 rounded-full bg-brand-primary/10 text-brand-primary flex items-center justify-center text-[10px]">
                              2
                            </span>
                            <span>Why does it matter to your business?</span>
                          </span>
                          <p className="text-content-secondary leading-relaxed pl-5.5">{p.whyDoesItMatter}</p>
                        </div>

                        <div className="p-3 rounded-md bg-surface-subtle border border-border space-y-1">
                          <span className="font-semibold text-content-primary flex items-center space-x-1.5">
                            <span className="w-4 h-4 rounded-full bg-brand-primary/10 text-brand-primary flex items-center justify-center text-[10px]">
                              3
                            </span>
                            <span>How serious is it?</span>
                          </span>
                          <p className="text-content-secondary leading-relaxed pl-5.5">
                            <strong className={isCrit ? 'text-status-critical' : 'text-status-warning'}>
                              {p.howSerious} Severity
                            </strong>{' '}
                            – Requires review to protect corporate data.
                          </p>
                        </div>

                        <div className="p-3 rounded-md bg-surface-subtle border border-border space-y-1">
                          <span className="font-semibold text-content-primary flex items-center space-x-1.5">
                            <span className="w-4 h-4 rounded-full bg-brand-primary/10 text-brand-primary flex items-center justify-center text-[10px]">
                              4
                            </span>
                            <span>Which computer or account is affected?</span>
                          </span>
                          <p className="text-content-secondary font-mono leading-relaxed pl-5.5">
                            {p.whichComputerOrAccount}
                          </p>
                        </div>

                        <div className="p-3 rounded-md bg-surface-subtle border border-border space-y-1 md:col-span-2">
                          <span className="font-semibold text-content-primary flex items-center space-x-1.5">
                            <span className="w-4 h-4 rounded-full bg-brand-primary/10 text-brand-primary flex items-center justify-center text-[10px]">
                              5
                            </span>
                            <span>What should you do?</span>
                          </span>
                          <p className="text-content-primary font-medium leading-relaxed pl-5.5">
                            {p.whatShouldBusinessOwnerDo}
                          </p>
                        </div>
                      </div>

                      {/* Action Bar for Business Owner */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border text-xs">
                        <div className="flex items-center space-x-2 text-content-secondary">
                          <span className="font-medium text-content-primary">Resolution Status:</span>
                          <span className="px-2 py-0.5 rounded bg-surface-subtle border border-border text-[11px]">
                            {p.hasIssueBeenResolved}
                          </span>
                        </div>

                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => toggleTechDetails(alert.id)}
                            className="px-2.5 py-1 text-content-secondary hover:text-content-primary transition flex items-center space-x-1"
                          >
                            <span>Technical Details</span>
                            {isTechExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </button>

                          <button
                            onClick={() => handleRequestITReview(alert.id)}
                            className="px-3 py-1.5 bg-brand-primary text-white hover:bg-brand-primary/90 rounded-md font-medium transition shadow-xs flex items-center space-x-1.5"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Ask IT Admin to Review</span>
                          </button>
                        </div>
                      </div>

                      {/* Optional Technical Appendix Drawer */}
                      {isTechExpanded && alert.technicalAppendix && (
                        <div className="p-3 rounded bg-surface-subtle border border-border text-[11px] font-mono text-content-secondary space-y-1 animate-in fade-in">
                          <p className="text-content-primary font-semibold font-sans">Technical Diagnostic Log (For IT Personnel):</p>
                          <p>Category: {alert.technicalAppendix.category}</p>
                          <p>Source IP: {alert.technicalAppendix.sourceIdentifier}</p>
                          <p className="text-content-tertiary">{alert.technicalAppendix.technicalLog}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recommended Next Actions Checklist */}
          <div className="bg-white border border-border rounded-lg p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-semibold text-content-primary">Recommended Next Security Steps</h3>
            <p className="text-xs text-content-secondary">
              Practical routine improvements to keep your business computers and customer data secure:
            </p>
            <div className="divide-y divide-border text-xs">
              {(overview?.recommendedActions || []).map((rec: any) => (
                <div key={rec.id} className="py-2.5 flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <span className="w-4 h-4 rounded-full bg-status-success/15 text-status-success flex items-center justify-center text-[10px]">
                      ✓
                    </span>
                    <div>
                      <span className="font-medium text-content-primary">{rec.title}</span>
                      <p className="text-[11px] text-content-tertiary">{rec.explanation}</p>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                      rec.priority === 'Urgent'
                        ? 'bg-status-critical/15 text-status-critical'
                        : 'bg-surface-subtle text-content-secondary border border-border'
                    }`}
                  >
                    {rec.priority}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. TAB VIEW: BUSINESS ASSET MANAGEMENT */}
      {activeTab === 'assets' && (
        <div className="space-y-4">
          <div className="bg-white border border-border rounded-lg shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-subtle">
              <div>
                <h3 className="text-xs font-semibold text-content-primary">
                  Registered Business Assets ({assets.length} Devices & Systems)
                </h3>
                <p className="text-[11px] text-content-tertiary">
                  Office computers, laptops, servers, business applications, network devices, and databases
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setShowAddAssetModal(true)}
                  className="flex items-center space-x-1.5 px-3 py-1.5 bg-brand-primary text-white hover:bg-brand-primary/90 rounded-md text-xs font-medium transition shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Register Device</span>
                </button>
              </div>
            </div>

            {/* Filter controls */}
            <div className="p-3 border-b border-border flex items-center justify-between gap-2 flex-wrap text-xs bg-white">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-content-tertiary absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={assetSearchQuery}
                  onChange={(e) => setAssetSearchQuery(e.target.value)}
                  placeholder="Search device name, owner, IP..."
                  className="pl-8 pr-3 py-1 text-xs bg-white border border-border rounded-md text-content-primary placeholder-content-tertiary focus:outline-none focus:border-brand-primary w-48 sm:w-60"
                />
              </div>

              <select
                value={assetTypeFilter}
                onChange={(e) => setAssetTypeFilter(e.target.value)}
                className="text-xs bg-white border border-border rounded-md px-2.5 py-1 text-content-secondary focus:outline-none focus:border-brand-primary"
              >
                <option value="ALL">All Device Types</option>
                <option value="workstation">Office Workstations</option>
                <option value="laptop">Laptops</option>
                <option value="server">Servers</option>
                <option value="database">Database Systems</option>
                <option value="gateway">Network Gateways</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-content-secondary">
                <thead className="bg-surface-subtle text-content-tertiary font-semibold uppercase text-[10px] border-b border-border">
                  <tr>
                    <th className="py-2.5 px-4">Device Name</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">Owner / User</th>
                    <th className="py-2.5 px-4">Location</th>
                    <th className="py-2.5 px-4">IP Address</th>
                    <th className="py-2.5 px-4">Security Condition</th>
                    <th className="py-2.5 px-4">Operating System</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredAssets.map((asset) => (
                    <tr key={asset.id} className="hover:bg-surface-subtle transition">
                      <td className="py-2.5 px-4 font-medium text-content-primary">
                        {asset.name}
                      </td>
                      <td className="py-2.5 px-4 capitalize">
                        {asset.type}
                      </td>
                      <td className="py-2.5 px-4 text-content-primary">
                        {asset.ownerName}
                      </td>
                      <td className="py-2.5 px-4 text-content-secondary">
                        {asset.location}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-brand-primary">
                        {asset.ipAddress}
                      </td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                            asset.securityCondition === 'Protected'
                              ? 'bg-status-success/15 text-status-success'
                              : 'bg-status-warning/15 text-status-warning'
                          }`}
                        >
                          {asset.securityCondition}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-[11px] text-content-tertiary">
                        {asset.osInfo}
                      </td>
                      <td className="py-2.5 px-4 text-right space-x-1.5">
                        <button
                          onClick={() => setEditingAsset(asset)}
                          className="p-1 rounded border border-border text-content-secondary hover:text-content-primary hover:bg-white text-xs transition"
                          title="Edit Device"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={async () => {
                            if (confirm(`Remove asset ${asset.name}?`)) {
                              try {
                                await apiDeleteBusinessAsset(asset.id);
                                showNotification(`Device ${asset.name} removed`);
                                fetchData();
                              } catch (err: any) {
                                showNotification(err.message, 'error');
                              }
                            }
                          }}
                          className="p-1 rounded border border-border text-status-critical hover:bg-status-critical/10 text-xs transition"
                          title="Delete Device"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      {/* 5. TAB VIEW: BUSINESS SECURITY REPORTS */}
      {activeTab === 'reports' && (
        <div className="space-y-4">
          <div className="bg-white border border-border rounded-lg p-5 shadow-xs space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-content-primary">Business Security Reports Center</h3>
              <p className="text-xs text-content-secondary">
                Generate plain-language executive reports for board meetings, client assurance, compliance reviews, and insurance audits.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="border border-border rounded-lg p-4 bg-surface-subtle space-y-2 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-semibold text-content-primary">Daily Security Summary</h4>
                  <p className="text-[11px] text-content-secondary mt-1">
                    Yesterday's office computer activity, login success rates, and any flagged events.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setSelectedReportType('daily');
                    setShowReportModal(true);
                  }}
                  className="px-3 py-1.5 bg-white border border-border hover:bg-surface-subtle text-content-primary text-xs font-medium rounded shadow-xs w-full mt-2"
                >
                  View Daily Summary
                </button>
              </div>

              <div className="border border-border rounded-lg p-4 bg-surface-subtle space-y-2 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-semibold text-content-primary">Weekly Security Health Digest</h4>
                  <p className="text-[11px] text-content-secondary mt-1">
                    7-day trend analysis, prevented unauthorized login attempts, and device backup health.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setSelectedReportType('weekly');
                    setShowReportModal(true);
                  }}
                  className="px-3 py-1.5 bg-white border border-border hover:bg-surface-subtle text-content-primary text-xs font-medium rounded shadow-xs w-full mt-2"
                >
                  View Weekly Digest
                </button>
              </div>

              <div className="border border-brand-primary/30 rounded-lg p-4 bg-brand-primary/5 space-y-2 flex flex-col justify-between">
                <div>
                  <div className="flex items-center space-x-1.5">
                    <h4 className="text-xs font-semibold text-brand-primary">Monthly Executive Report</h4>
                    <span className="text-[10px] bg-brand-primary text-white px-1.5 rounded">Standard</span>
                  </div>
                  <p className="text-[11px] text-content-secondary mt-1">
                    Comprehensive compliance score, unresolved issues list, affected devices report, and technical appendix.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setSelectedReportType('monthly');
                    setShowReportModal(true);
                  }}
                  className="px-3 py-1.5 bg-brand-primary text-white hover:bg-brand-primary/90 text-xs font-medium rounded shadow-xs w-full mt-2"
                >
                  Generate Monthly Report
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. TAB VIEW: ONBOARDING & COMPANY PROFILE */}
      {activeTab === 'onboarding' && (
        <div className="bg-white border border-border rounded-lg p-6 shadow-xs max-w-2xl space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-content-primary">Organization Security Profile & Onboarding</h3>
            <p className="text-xs text-content-secondary">
              Configure your business details so CyberMind can calibrate appropriate detection baselines and route alerts.
            </p>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.target as any;
              try {
                await apiSaveBusinessOnboarding({
                  companyName: form.companyName.value,
                  industry: form.industry.value,
                  companySize: form.companySize.value,
                  employeeCount: Number(form.employeeCount.value),
                  locationCount: Number(form.locationCount.value),
                  computerCount: Number(form.computerCount.value),
                  serverCount: Number(form.serverCount.value),
                  businessEmail: form.businessEmail.value,
                  contactPerson: form.contactPerson.value,
                  securityAdminEmail: form.securityAdminEmail.value,
                  securityAdminPhone: form.securityAdminPhone.value
                });
                showNotification('Company onboarding details updated successfully');
                fetchData();
              } catch (err: any) {
                showNotification(err.message, 'error');
              }
            }}
            className="space-y-3 text-xs"
          >
            <div>
              <label className="block text-content-secondary mb-1">Company Legal Name</label>
              <input
                name="companyName"
                defaultValue={onboarding?.companyName || 'Apex Horizon Logistics & Retail Pvt Ltd'}
                required
                className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-content-secondary mb-1">Industry Sector</label>
                <select
                  name="industry"
                  defaultValue={onboarding?.industry || 'Retail & Logistics'}
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                >
                  <option value="Retail & Logistics">Retail & Logistics</option>
                  <option value="Healthcare & Clinics">Healthcare & Clinics</option>
                  <option value="Financial Services">Financial & Accounting</option>
                  <option value="Manufacturing">Manufacturing & Supply</option>
                  <option value="Professional Services">Legal & Consulting</option>
                  <option value="Education">Education & Training</option>
                </select>
              </div>

              <div>
                <label className="block text-content-secondary mb-1">Company Size</label>
                <select
                  name="companySize"
                  defaultValue={onboarding?.companySize || '10-50 Employees'}
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                >
                  <option value="1-10 Employees">1-10 Employees</option>
                  <option value="10-50 Employees">10-50 Employees</option>
                  <option value="50-250 Employees">50-250 Employees</option>
                  <option value="250+ Employees">250+ Employees</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2">
              <div>
                <label className="block text-content-secondary mb-1">Employees</label>
                <input
                  type="number"
                  name="employeeCount"
                  defaultValue={onboarding?.employeeCount || 24}
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-content-secondary mb-1">Locations</label>
                <input
                  type="number"
                  name="locationCount"
                  defaultValue={onboarding?.locationCount || 2}
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-content-secondary mb-1">Computers</label>
                <input
                  type="number"
                  name="computerCount"
                  defaultValue={onboarding?.computerCount || 18}
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-content-secondary mb-1">Servers</label>
                <input
                  type="number"
                  name="serverCount"
                  defaultValue={onboarding?.serverCount || 2}
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-content-secondary mb-1">Primary Business Email</label>
                <input
                  name="businessEmail"
                  type="email"
                  defaultValue={onboarding?.businessEmail || 'operations@apexhorizon.com'}
                  required
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-content-secondary mb-1">Contact Person (Leadership)</label>
                <input
                  name="contactPerson"
                  defaultValue={onboarding?.contactPerson || 'Rajesh Mehta (Managing Director)'}
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                />
              </div>
            </div>

            <div className="p-3 bg-surface-subtle border border-border rounded-lg space-y-2">
              <h4 className="text-xs font-semibold text-content-primary">Authorized IT Administrator / Consultant</h4>
              <p className="text-[11px] text-content-tertiary">
                Technical alerts and diagnostic logs will be routed to this contact:
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-content-secondary mb-1">IT Admin Email</label>
                  <input
                    name="securityAdminEmail"
                    type="email"
                    defaultValue={onboarding?.securityAdminEmail || 'it.admin@apexhorizon.com'}
                    className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                  />
                </div>
                <div>
                  <label className="block text-content-secondary mb-1">IT Admin Phone</label>
                  <input
                    name="securityAdminPhone"
                    defaultValue={onboarding?.securityAdminPhone || '+91 98765 43210'}
                    className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 bg-brand-primary text-white rounded font-medium hover:bg-brand-primary/90 transition shadow-xs"
              >
                Save Onboarding Profile
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 7. TAB VIEW: ALERT ROUTING & NOTIFICATIONS */}
      {activeTab === 'notifications' && (
        <div className="bg-white border border-border rounded-lg p-6 shadow-xs max-w-2xl space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-content-primary">Business Notification & Alert Routing Preferences</h3>
            <p className="text-xs text-content-secondary">
              Ensure the right people get the right information: executive summaries for business owners, and technical diagnostics for IT staff.
            </p>
          </div>

          <div className="space-y-3 text-xs divide-y divide-border">
            <div className="py-2.5 flex items-center justify-between">
              <div>
                <span className="font-semibold text-content-primary">In-App Business Alerts</span>
                <p className="text-[11px] text-content-secondary">Display plain-English alert banners inside CyberMind portal</p>
              </div>
              <input type="checkbox" defaultChecked className="w-4 h-4 text-brand-primary rounded" />
            </div>

            <div className="py-2.5 flex items-center justify-between">
              <div>
                <span className="font-semibold text-content-primary">Executive Email Digest</span>
                <p className="text-[11px] text-content-secondary">Receive weekly plain-English executive health report via email</p>
              </div>
              <input type="checkbox" defaultChecked className="w-4 h-4 text-brand-primary rounded" />
            </div>

            <div className="py-2.5 flex items-center justify-between">
              <div>
                <span className="font-semibold text-content-primary">Route Technical Logs Directly to IT</span>
                <p className="text-[11px] text-content-secondary">Send IP logs and firewall traces to your designated IT technician</p>
              </div>
              <input type="checkbox" defaultChecked className="w-4 h-4 text-brand-primary rounded" />
            </div>

            <div className="py-2.5 flex items-center justify-between">
              <div>
                <span className="font-semibold text-content-primary">Urgent Critical Incident SMS</span>
                <p className="text-[11px] text-content-secondary">Notify leadership immediately if active data exfiltration or malware is blocked</p>
              </div>
              <input type="checkbox" defaultChecked className="w-4 h-4 text-brand-primary rounded" />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              onClick={() => showNotification('Notification preferences saved')}
              className="px-3.5 py-1.5 bg-brand-primary text-white rounded font-medium hover:bg-brand-primary/90 transition shadow-xs text-xs"
            >
              Update Preferences
            </button>
          </div>
        </div>
      )}

      {/* 8. MODAL: REGISTER NEW ASSET */}
      {showAddAssetModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-border max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-sm font-semibold text-content-primary">Register New Company Device</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.target as any;
                try {
                  await apiCreateBusinessAsset({
                    name: form.name.value,
                    assetType: form.assetType.value,
                    ipAddress: form.ipAddress.value,
                    macAddress: form.macAddress.value,
                    ownerName: form.ownerName.value,
                    location: form.location.value,
                    criticality: form.criticality.value,
                    osInfo: form.osInfo.value
                  });
                  setShowAddAssetModal(false);
                  showNotification('Device registered successfully');
                  fetchData();
                } catch (err: any) {
                  showNotification(err.message, 'error');
                }
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-content-secondary mb-1">Device Name</label>
                <input
                  name="name"
                  required
                  placeholder="e.g. Finance-Laptop-02"
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-content-secondary mb-1">Device Type</label>
                  <select
                    name="assetType"
                    defaultValue="workstation"
                    className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                  >
                    <option value="workstation">Office Workstation</option>
                    <option value="laptop">Laptop</option>
                    <option value="server">Server</option>
                    <option value="database">Database</option>
                    <option value="gateway">Network Gateway</option>
                  </select>
                </div>
                <div>
                  <label className="block text-content-secondary mb-1">IP Address</label>
                  <input
                    name="ipAddress"
                    required
                    placeholder="192.168.1.45"
                    className="w-full px-3 py-1.5 border border-border rounded text-content-primary font-mono focus:outline-none focus:border-brand-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-content-secondary mb-1">Primary User / Owner</label>
                  <input
                    name="ownerName"
                    placeholder="e.g. Accounts Manager"
                    className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                  />
                </div>
                <div>
                  <label className="block text-content-secondary mb-1">Office Location</label>
                  <input
                    name="location"
                    defaultValue="HQ Floor 2"
                    className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-content-secondary mb-1">Business Importance</label>
                  <select
                    name="criticality"
                    defaultValue="medium"
                    className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                  >
                    <option value="low">Low (Standard)</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical (Financial / Server)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-content-secondary mb-1">Operating System</label>
                  <input
                    name="osInfo"
                    defaultValue="Windows 11 Pro"
                    className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-content-secondary mb-1">MAC Address (Optional)</label>
                <input
                  name="macAddress"
                  placeholder="00:11:22:33:44:55"
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary font-mono focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAddAssetModal(false)}
                  className="px-3 py-1.5 border border-border rounded text-content-secondary hover:bg-surface-subtle"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-brand-primary text-white rounded font-medium hover:bg-brand-primary/90"
                >
                  Save Device
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 9. MODAL: EDIT ASSET */}
      {editingAsset && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-border max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-sm font-semibold text-content-primary">Edit Device {editingAsset.name}</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.target as any;
                try {
                  await apiUpdateBusinessAsset(editingAsset.id, {
                    name: form.name.value,
                    assetType: form.assetType.value,
                    ipAddress: form.ipAddress.value,
                    ownerName: form.ownerName.value,
                    location: form.location.value,
                    criticality: form.criticality.value,
                    osInfo: form.osInfo.value
                  });
                  setEditingAsset(null);
                  showNotification('Device updated successfully');
                  fetchData();
                } catch (err: any) {
                  showNotification(err.message, 'error');
                }
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-content-secondary mb-1">Device Name</label>
                <input
                  name="name"
                  defaultValue={editingAsset.name}
                  required
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-content-secondary mb-1">Device Type</label>
                  <select
                    name="assetType"
                    defaultValue={editingAsset.type}
                    className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                  >
                    <option value="workstation">Office Workstation</option>
                    <option value="laptop">Laptop</option>
                    <option value="server">Server</option>
                    <option value="database">Database</option>
                    <option value="gateway">Network Gateway</option>
                  </select>
                </div>
                <div>
                  <label className="block text-content-secondary mb-1">IP Address</label>
                  <input
                    name="ipAddress"
                    defaultValue={editingAsset.ipAddress}
                    required
                    className="w-full px-3 py-1.5 border border-border rounded text-content-primary font-mono focus:outline-none focus:border-brand-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-content-secondary mb-1">Primary User / Owner</label>
                  <input
                    name="ownerName"
                    defaultValue={editingAsset.ownerName}
                    className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                  />
                </div>
                <div>
                  <label className="block text-content-secondary mb-1">Office Location</label>
                  <input
                    name="location"
                    defaultValue={editingAsset.location}
                    className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setEditingAsset(null)}
                  className="px-3 py-1.5 border border-border rounded text-content-secondary hover:bg-surface-subtle"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-brand-primary text-white rounded font-medium hover:bg-brand-primary/90"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 10. MODAL: PRINTABLE EXECUTIVE SECURITY REPORT */}
      {showReportModal && report && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-border max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="p-4 border-b border-border flex items-center justify-between bg-surface-subtle">
              <div className="flex items-center space-x-2">
                <FileText className="w-5 h-5 text-brand-primary" />
                <div>
                  <h3 className="text-sm font-semibold text-content-primary">
                    Executive Business Security Summary Report
                  </h3>
                  <span className="text-[10px] text-content-tertiary">
                    Report ID: {report.reportId} • Generated on {new Date(report.generatedAt).toLocaleString()}
                  </span>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={handlePrint}
                  className="px-3 py-1.5 bg-white border border-border hover:bg-surface-subtle text-content-primary text-xs font-medium rounded transition flex items-center space-x-1.5 shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5 text-brand-primary" />
                  <span>Print PDF</span>
                </button>
                <button
                  onClick={() => setShowReportModal(false)}
                  className="text-content-tertiary hover:text-content-primary p-1"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-6 text-xs text-content-primary font-sans" id="printable-business-report">
              <div className="border-b border-border pb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-content-primary">{report.organizationName}</h2>
                  <p className="text-xs text-content-secondary">Industry: {report.industry}</p>
                </div>
                <div className="text-right">
                  <span className="text-xl font-bold text-brand-primary">{report.complianceScore}</span>
                  <p className="text-[10px] text-content-tertiary">Security Health Index</p>
                </div>
              </div>

              {/* Plain-English Overview */}
              <div className="space-y-1.5">
                <h4 className="font-semibold text-content-primary text-xs uppercase tracking-wider text-content-tertiary">
                  Executive Condition Summary
                </h4>
                <p className="text-content-secondary leading-relaxed bg-surface-subtle p-3 rounded-lg border border-border">
                  {report.executiveSummary}
                </p>
              </div>

              {/* Status KPIs */}
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-lg border border-border bg-white">
                  <span className="text-xl font-bold text-content-primary">{report.activeAssetsMonitored}</span>
                  <p className="text-[10px] text-content-tertiary mt-0.5">Monitored Office Devices</p>
                </div>
                <div className="p-3 rounded-lg border border-border bg-white">
                  <span className="text-xl font-bold text-status-success">{report.totalIncidentsThisPeriod}</span>
                  <p className="text-[10px] text-content-tertiary mt-0.5">Total Incidents Evaluated</p>
                </div>
                <div className="p-3 rounded-lg border border-border bg-white">
                  <span className="text-xl font-bold text-status-success">{report.unresolvedIncidents}</span>
                  <p className="text-[10px] text-content-tertiary mt-0.5">Unresolved Security Issues</p>
                </div>
              </div>

              {/* Recommended Improvements */}
              <div className="space-y-2">
                <h4 className="font-semibold text-content-primary text-xs uppercase tracking-wider text-content-tertiary">
                  Recommended Security Improvements
                </h4>
                <ul className="space-y-1.5 pl-4 list-disc text-content-secondary">
                  {(report.recommendedImprovements || []).map((imp: string, i: number) => (
                    <li key={i}>{imp}</li>
                  ))}
                </ul>
              </div>

              {/* Affected Devices List */}
              <div className="space-y-2">
                <h4 className="font-semibold text-content-primary text-xs uppercase tracking-wider text-content-tertiary">
                  Device Protection Status List
                </h4>
                <div className="border border-border rounded-lg overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-surface-subtle text-content-tertiary uppercase text-[10px] border-b border-border">
                      <tr>
                        <th className="py-2 px-3">Device Name</th>
                        <th className="py-2 px-3">Type</th>
                        <th className="py-2 px-3">User</th>
                        <th className="py-2 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {(report.affectedDevices || []).map((d: any, idx: number) => (
                        <tr key={idx}>
                          <td className="py-2 px-3 font-medium text-content-primary">{d.name}</td>
                          <td className="py-2 px-3 capitalize">{d.type}</td>
                          <td className="py-2 px-3 text-content-secondary">{d.owner}</td>
                          <td className="py-2 px-3">
                            <span className="px-1.5 py-0.5 rounded text-[10px] bg-status-success/15 text-status-success">
                              {d.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Technical Appendix */}
              {report.technicalAppendix && (
                <div className="pt-4 border-t border-border text-[11px] font-mono text-content-tertiary space-y-1">
                  <span className="font-bold text-content-secondary font-sans">Technical Appendix (For Audit Reference):</span>
                  <p>Telemetry Sensors: {report.technicalAppendix.monitoringSensors}</p>
                  <p>Events Evaluated: {report.technicalAppendix.totalSecurityEventsIngested}</p>
                  <p className="truncate">Cryptographic Integrity SHA-256: {report.technicalAppendix.sha256ReportHash}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
