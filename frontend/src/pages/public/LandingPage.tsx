import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Shield,
  ShieldCheck,
  GraduationCap,
  Briefcase,
  Layers,
  Network,
  Activity,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ChevronRight,
  BookOpen,
  FileText,
  Monitor,
  Award,
  RefreshCw,
  X,
  Menu,
  Lock,
  Terminal
} from 'lucide-react';

interface LandingPageProps {
  onGoToLogin?: () => void;
  onSelectRoleDemo?: (role: 'academic' | 'business' | 'it_operations' | 'network_protection') => void;
  isLoggedIn?: boolean;
  onReturnToConsole?: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onGoToLogin,
  onSelectRoleDemo,
  isLoggedIn = false,
  onReturnToConsole
}) => {
  const { login } = useAuth();
  const [activeTab, setActiveTab] = useState<'academic' | 'business' | 'it' | 'ptdl'>('academic');
  const [activeSection, setActiveSection] = useState<string>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showResearchModal, setShowResearchModal] = useState(false);
  const [authLoading, setAuthLoading] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [activeSimulation, setActiveSimulation] = useState<'exam' | 'business' | 'soc'>('exam');

  const handleFastLogin = async (
    email: string,
    env: 'academic' | 'business' | 'it_operations' | 'network_protection'
  ) => {
    try {
      setAuthLoading(env);
      setAuthError(null);
      await login({ email, password: 'Password@123' });
      if (onSelectRoleDemo) {
        onSelectRoleDemo(env);
      }
    } catch (err: any) {
      setAuthError(err.message || 'Unable to log in to evaluation account.');
    } finally {
      setAuthLoading(null);
    }
  };

  const navItems = [
    { id: 'overview', label: 'Overview', href: '#overview' },
    { id: 'environments', label: 'Environments', href: '#environments' },
    { id: 'interactive-simulator', label: 'Playground', href: '#interactive-simulator' },
    { id: 'architecture', label: 'Architecture', href: '#architecture' },
    { id: 'ai-engine', label: 'AI Engine', href: '#ai-engine' },
    { id: 'demo', label: 'Live Demos', href: '#demo' }
  ];

  const handleNavClick = (id: string) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-surface-bg text-content-primary font-sans antialiased text-[15px] leading-relaxed overflow-x-hidden">
      {/* Logged-in context bar */}
      {isLoggedIn && (
        <div className="bg-brand-primary text-white text-[13px] py-2 px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-50 border-b border-brand-700">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-semibold uppercase tracking-wider bg-white/15 px-2 py-0.5 rounded text-[11px] shrink-0">
              Active Session
            </span>
            <span className="truncate">Reviewing platform architecture and guide.</span>
          </div>
          {onReturnToConsole && (
            <button
              onClick={onReturnToConsole}
              className="flex items-center gap-1.5 font-semibold text-white bg-white/15 hover:bg-white/25 px-3 py-1 rounded-md transition-colors duration-150 shrink-0 text-[13px]"
            >
              <span>Return to Console</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Navigation Bar: ~72px desktop height, crisp navy/white enterprise styling */}
      <nav
        className={`bg-white border-b border-border sticky ${
          isLoggedIn ? 'top-[37px]' : 'top-0'
        } z-40 shadow-2xs`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 lg:h-[72px] flex items-center justify-between gap-4">
          {/* Left: Compact Brand Mark */}
          <a
            href="#overview"
            onClick={() => handleNavClick('overview')}
            className="flex items-center gap-2.5 shrink-0 focus-visible:outline-none rounded-md"
          >
            <div className="w-9 h-9 rounded-lg bg-brand-primary text-white flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-[17px] tracking-tight text-content-primary">
                CyberMind
              </span>
              <span className="hidden sm:inline-block text-[11px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded bg-brand-50 text-brand-primary border border-brand-200">
                Enterprise
              </span>
            </div>
          </a>

          {/* Center: Desktop Navigation Links (14px) */}
          <div className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={() => handleNavClick(item.id)}
                  className={`px-3 py-2 rounded-lg text-[14px] font-medium transition-colors duration-150 whitespace-nowrap ${
                    isActive
                      ? 'text-brand-primary bg-brand-50 font-semibold'
                      : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </div>

          {/* Right: Actions + Mobile Drawer Toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowResearchModal(true)}
              className="hidden md:inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-border bg-white text-content-secondary hover:text-content-primary hover:bg-surface-subtle text-[14px] font-medium transition-colors duration-150"
            >
              <BookOpen className="w-4 h-4 text-brand-primary" />
              <span>Whitepaper</span>
            </button>

            {isLoggedIn ? (
              <button
                type="button"
                onClick={onReturnToConsole}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-brand-primary hover:bg-brand-primary/90 text-white text-[14px] font-semibold transition-colors duration-150 shadow-xs"
              >
                <span>Open Console</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onGoToLogin}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-brand-primary hover:bg-brand-primary/90 text-white text-[14px] font-semibold transition-colors duration-150 shadow-xs"
              >
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="lg:hidden w-10 h-10 rounded-lg border border-border bg-surface-subtle hover:bg-surface-hover text-content-primary flex items-center justify-center transition-colors duration-150"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Responsive Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-border bg-white px-4 py-3 space-y-1">
            {navItems.map((item) => (
              <a
                key={item.id}
                href={item.href}
                onClick={() => handleNavClick(item.id)}
                className={`block px-3 py-2 rounded-lg text-[14px] font-medium transition-colors duration-150 ${
                  activeSection === item.id
                    ? 'bg-brand-50 text-brand-primary font-semibold'
                    : 'text-content-secondary hover:bg-surface-subtle hover:text-content-primary'
                }`}
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setShowResearchModal(true);
              }}
              className="w-full text-left px-3 py-2 rounded-lg text-[14px] font-medium text-content-secondary hover:bg-surface-subtle hover:text-content-primary flex items-center gap-2 transition-colors duration-150"
            >
              <BookOpen className="w-4 h-4 text-brand-primary" />
              <span>Technical Whitepaper</span>
            </button>
          </div>
        )}
      </nav>

      {/* Hero Section: Balanced enterprise hierarchy (30-34px mobile, 34px tablet, 52px desktop) */}
      <section id="overview" className="bg-white border-b border-border py-10 sm:py-12 lg:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-primary text-[12px] sm:text-[13px] font-semibold">
              <Award className="w-3.5 h-3.5 text-brand-primary shrink-0" />
              <span>Unified Multi-Environment Threat Detection &amp; Defense Platform</span>
            </div>

            <h1 className="text-[30px] sm:text-[34px] lg:text-[52px] font-bold text-content-primary tracking-tight leading-[1.15] max-w-3xl mx-auto">
              Unified Security Intelligence Across{' '}
              <span className="text-brand-primary">Academic &amp; Enterprise</span> Teams
            </h1>

            <p className="text-[16px] sm:text-[17px] text-content-secondary leading-[1.6] max-w-2xl mx-auto">
              Monitor university examination labs without invasive client agents, translate alerts into plain English for business leadership, and triage SOC telemetry with Isolation Forest AI.
            </p>

            {/* Primary CTAs: 44-48px button height */}
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (isLoggedIn && onReturnToConsole) {
                    onReturnToConsole();
                  } else if (onGoToLogin) {
                    onGoToLogin();
                  }
                }}
                className="inline-flex items-center justify-center gap-2 h-11 sm:h-12 px-6 rounded-lg bg-brand-primary hover:bg-brand-primary/90 text-white text-[14px] sm:text-[15px] font-semibold shadow-xs transition-colors duration-150"
              >
                <span>{isLoggedIn ? 'Return to Security Console' : 'Launch Security Console'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setShowResearchModal(true)}
                className="inline-flex items-center justify-center gap-2 h-11 sm:h-12 px-5 rounded-lg bg-white border border-border text-content-primary hover:bg-surface-subtle hover:border-border-dark text-[14px] sm:text-[15px] font-semibold transition-colors duration-150"
              >
                <FileText className="w-4 h-4 text-brand-primary" />
                <span>Technical Whitepaper</span>
              </button>
            </div>

            {authError && (
              <div className="max-w-md mx-auto p-3 bg-status-criticalBg border border-status-criticalBorder text-status-critical rounded-lg text-[13px] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}
          </div>

          {/* Enterprise Platform Overview Strip (Clean cards, 16-24px spacing, no fake counters) */}
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-6xl mx-auto">
            <div className="bg-surface-subtle border border-border rounded-xl p-5 hover:border-brand-300 transition-colors duration-150">
              <div className="flex items-center gap-2 text-brand-primary mb-2">
                <GraduationCap className="w-4 h-4 shrink-0" />
                <span className="text-[12px] font-semibold uppercase tracking-wider">Academic Guardian</span>
              </div>
              <h2 className="text-[17px] font-semibold text-content-primary">Exam Lab Surveillance</h2>
              <p className="text-[13px] text-content-secondary mt-1 leading-relaxed">
                Non-invasive 2D seating grid, restricted AI domain alerts, and instant desk isolation.
              </p>
            </div>

            <div className="bg-surface-subtle border border-border rounded-xl p-5 hover:border-brand-300 transition-colors duration-150">
              <div className="flex items-center gap-2 text-status-success mb-2">
                <Briefcase className="w-4 h-4 shrink-0" />
                <span className="text-[12px] font-semibold uppercase tracking-wider">Business Guardian</span>
              </div>
              <h2 className="text-[17px] font-semibold text-content-primary">Executive Clarity</h2>
              <p className="text-[13px] text-content-secondary mt-1 leading-relaxed">
                Translates technical telemetry into structured 6-point plain-English risk briefs.
              </p>
            </div>

            <div className="bg-surface-subtle border border-border rounded-xl p-5 hover:border-brand-300 transition-colors duration-150">
              <div className="flex items-center gap-2 text-brand-accent mb-2">
                <Layers className="w-4 h-4 shrink-0" />
                <span className="text-[12px] font-semibold uppercase tracking-wider">Enterprise IT SOC</span>
              </div>
              <h2 className="text-[17px] font-semibold text-content-primary">SIEM &amp; MITRE ATT&amp;CK</h2>
              <p className="text-[13px] text-content-secondary mt-1 leading-relaxed">
                Unified incident triage, endpoint process logs, and human-confirmed containment.
              </p>
            </div>

            <div className="bg-surface-subtle border border-border rounded-xl p-5 hover:border-brand-300 transition-colors duration-150">
              <div className="flex items-center gap-2 text-status-info mb-2">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span className="text-[12px] font-semibold uppercase tracking-wider">Explainable AI</span>
              </div>
              <h2 className="text-[17px] font-semibold text-content-primary">Isolation Forest Engine</h2>
              <p className="text-[13px] text-content-secondary mt-1 leading-relaxed">
                Evaluates 7 behavioral telemetry dimensions with Z-score feature attribution.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Operational Environments Section */}
      <section id="environments" className="py-12 border-b border-border bg-surface-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <span className="text-[12px] font-semibold text-brand-primary uppercase tracking-wider">
              Role-Tailored Workspaces
            </span>
            <h2 className="text-[26px] sm:text-[30px] font-bold text-content-primary mt-1 leading-tight">
              Purpose-Built Views for Every Stakeholder
            </h2>
            <p className="text-[14px] sm:text-[15px] text-content-secondary mt-2">
              Eliminate dashboard overload with contextual interfaces designed around actual operational decisions.
            </p>
          </div>

          {/* Environment Selector Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
            {[
              { id: 'academic', label: '1. Academic Guardian', icon: GraduationCap },
              { id: 'business', label: '2. Business Guardian', icon: Briefcase },
              { id: 'it', label: '3. Enterprise IT SOC', icon: Layers },
              { id: 'ptdl', label: '4. PTDL Network Layer', icon: Network }
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`inline-flex items-center gap-2 h-10 px-4 rounded-lg text-[14px] font-medium transition-colors duration-150 ${
                    isActive
                      ? 'bg-brand-primary text-white shadow-xs font-semibold'
                      : 'bg-white text-content-secondary hover:text-content-primary border border-border'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Active Tab Showcase Card */}
          <div className="bg-white border border-border rounded-xl p-5 sm:p-6 max-w-5xl mx-auto shadow-card">
            {activeTab === 'academic' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-brand-50 border border-brand-200 text-brand-primary text-[12px] font-semibold">
                    <GraduationCap className="w-3.5 h-3.5" />
                    <span>Academic Guardian • Laboratory Proctoring</span>
                  </div>
                  <h3 className="text-[20px] sm:text-[22px] font-bold text-content-primary leading-snug">
                    Real-Time Examination Laboratory Proctoring
                  </h3>
                  <p className="text-[14px] sm:text-[15px] text-content-secondary leading-relaxed">
                    Monitor registered laboratory desks during assessments without invasive webcam feeds. Detects restricted AI tool visits, unauthorized USB storage, and credential anomalies.
                  </p>

                  <div className="space-y-2.5 pt-1 text-[14px]">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-status-success shrink-0 mt-1" />
                      <span className="text-content-secondary">
                        <strong className="text-content-primary font-semibold">2D Seating Layout:</strong> Live desk status mapped to student roll numbers and active exam sessions.
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-status-success shrink-0 mt-1" />
                      <span className="text-content-secondary">
                        <strong className="text-content-primary font-semibold">Policy Telemetry:</strong> Flags restricted AI portals, forbidden downloads, and port sweeps.
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-status-success shrink-0 mt-1" />
                      <span className="text-content-secondary">
                        <strong className="text-content-primary font-semibold">Violation Audit Reports:</strong> One-click examiner report with timestamps and SHA-256 evidence.
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleFastLogin('examiner@cybermind.com', 'academic')}
                      disabled={authLoading === 'academic'}
                      className="inline-flex items-center gap-2 h-11 px-5 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-lg text-[14px] font-semibold transition-colors duration-150"
                    >
                      {authLoading === 'academic' ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Signing in...</span>
                        </>
                      ) : (
                        <>
                          <span>Open Examiner Console</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                    <span className="text-[12px] text-content-tertiary">Demo: examiner@cybermind.com</span>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-surface-subtle p-4 rounded-xl border border-border space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-border">
                    <span className="text-[13px] font-semibold text-content-primary">Lab Seating Preview</span>
                    <span className="text-[11px] font-semibold text-status-success bg-status-successBg px-2 py-0.5 rounded border border-status-successBorder">
                      Exam Active
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {[
                      { id: 'PC-01', status: 'normal' },
                      { id: 'PC-02', status: 'normal' },
                      { id: 'PC-03', status: 'normal' },
                      { id: 'PC-04', status: 'review' },
                      { id: 'PC-05', status: 'normal' },
                      { id: 'PC-06', status: 'normal' },
                      { id: 'PC-07', status: 'normal' },
                      { id: 'PC-08', status: 'normal' },
                      { id: 'PC-09', status: 'normal' },
                      { id: 'PC-10', status: 'normal' },
                      { id: 'PC-11', status: 'normal' },
                      { id: 'PC-12', status: 'incident' },
                      { id: 'PC-13', status: 'normal' },
                      { id: 'PC-14', status: 'normal' },
                      { id: 'PC-15', status: 'normal' }
                    ].map((pc) => (
                      <div
                        key={pc.id}
                        className={`p-2 rounded-md text-center border text-[11px] font-mono ${
                          pc.status === 'incident'
                            ? 'bg-status-criticalBg border-status-critical text-status-critical font-semibold'
                            : pc.status === 'review'
                            ? 'bg-status-warningBg border-status-warning text-status-warning font-semibold'
                            : 'bg-white border-border text-content-primary'
                        }`}
                      >
                        <div>{pc.id}</div>
                        <div className="text-[9px] text-content-tertiary capitalize">{pc.status}</div>
                      </div>
                    ))}
                  </div>
                  <div className="p-3 bg-status-criticalBg border border-status-criticalBorder rounded-lg text-[12px]">
                    <div className="flex items-center gap-1.5 text-status-critical font-semibold">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>Alert on PC-12: Restricted AI Domain</span>
                    </div>
                    <p className="text-content-secondary mt-0.5">
                      Outbound query to <code className="font-mono text-status-critical">chatgpt.com</code> flagged for invigilator review.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'business' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-status-successBg border border-status-successBorder text-status-success text-[12px] font-semibold">
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>Business Guardian • Executive Portal</span>
                  </div>
                  <h3 className="text-[20px] sm:text-[22px] font-bold text-content-primary leading-snug">
                    Plain-English Security Visibility for Leadership
                  </h3>
                  <p className="text-[14px] sm:text-[15px] text-content-secondary leading-relaxed">
                    Designed for non-technical business owners who need clear operational answers without parsing raw firewall logs or CVE identifiers.
                  </p>

                  <div className="space-y-2.5 pt-1 text-[14px]">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-status-success shrink-0 mt-1" />
                      <span className="text-content-secondary">
                        <strong className="text-content-primary font-semibold">4-State Health Posture:</strong> Clear operational status (Protected, Attention Required, Critical Issue, or Monitoring Unavailable).
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-status-success shrink-0 mt-1" />
                      <span className="text-content-secondary">
                        <strong className="text-content-primary font-semibold">6-Point Alert Translation:</strong> Explains what happened, why it matters, affected asset, urgency, action, and resolution status.
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-status-success shrink-0 mt-1" />
                      <span className="text-content-secondary">
                        <strong className="text-content-primary font-semibold">One-Click IT Escalation:</strong> Dispatch alerts directly to your IT administrator with audit tracking.
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleFastLogin('business@cybermind.com', 'business')}
                      disabled={authLoading === 'business'}
                      className="inline-flex items-center gap-2 h-11 px-5 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-lg text-[14px] font-semibold transition-colors duration-150"
                    >
                      {authLoading === 'business' ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Signing in...</span>
                        </>
                      ) : (
                        <>
                          <span>Open Business Console</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                    <span className="text-[12px] text-content-tertiary">Demo: business@cybermind.com</span>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-surface-subtle p-4 rounded-xl border border-border space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-border">
                    <span className="text-[13px] font-semibold text-content-primary">Executive Risk Card</span>
                    <span className="text-[11px] font-semibold text-status-warning bg-status-warningBg px-2 py-0.5 rounded border border-status-warningBorder">
                      Attention Required
                    </span>
                  </div>
                  <div className="p-3.5 bg-white border border-border rounded-lg space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-semibold text-content-primary">Multiple Failed Logins</span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-status-warningBg text-status-warning">
                        High
                      </span>
                    </div>
                    <p className="text-[13px] text-content-secondary leading-relaxed">
                      Repeated unsuccessful sign-in attempts were detected for a company account from an unrecognized address.
                    </p>
                    <div className="pt-2 border-t border-border text-[12px] text-brand-primary font-medium">
                      Recommended: Request IT review and verify Two-Factor Authentication.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'it' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-brand-50 border border-brand-200 text-brand-primary text-[12px] font-semibold">
                    <Layers className="w-3.5 h-3.5" />
                    <span>Enterprise IT Operations • SIEM &amp; SOAR</span>
                  </div>
                  <h3 className="text-[20px] sm:text-[22px] font-bold text-content-primary leading-snug">
                    Centralized Telemetry &amp; MITRE ATT&amp;CK Triage
                  </h3>
                  <p className="text-[14px] sm:text-[15px] text-content-secondary leading-relaxed">
                    Built for SOC analysts and IT administrators to inspect endpoints, running processes, authentication logs, network flows, and execute guarded containment actions.
                  </p>

                  <div className="space-y-2.5 pt-1 text-[14px]">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-status-success shrink-0 mt-1" />
                      <span className="text-content-secondary">
                        <strong className="text-content-primary font-semibold">MITRE ATT&amp;CK Mapping:</strong> Aligns incidents with tactics including Credential Access (T1110) and Discovery (T1046).
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-status-success shrink-0 mt-1" />
                      <span className="text-content-secondary">
                        <strong className="text-content-primary font-semibold">Guarded Response Actions:</strong> Supports IP blocking, host isolation, and account locks with audit verification.
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-status-success shrink-0 mt-1" />
                      <span className="text-content-secondary">
                        <strong className="text-content-primary font-semibold">Immutable Audit Trail:</strong> Records every operator action with timestamps and target identifiers.
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleFastLogin('admin@cybermind.com', 'it_operations')}
                      disabled={authLoading === 'it_operations'}
                      className="inline-flex items-center gap-2 h-11 px-5 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-lg text-[14px] font-semibold transition-colors duration-150"
                    >
                      {authLoading === 'it_operations' ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Signing in...</span>
                        </>
                      ) : (
                        <>
                          <span>Open IT SOC Console</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                    <span className="text-[12px] text-content-tertiary">Demo: admin@cybermind.com</span>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-surface-subtle p-4 rounded-xl border border-border space-y-3 font-mono">
                  <div className="flex items-center justify-between pb-2 border-b border-border font-sans">
                    <span className="text-[13px] font-semibold text-content-primary">SOC Telemetry Queue</span>
                    <span className="text-[11px] font-semibold text-brand-primary bg-brand-50 px-2 py-0.5 rounded border border-brand-200">
                      MITRE Linked
                    </span>
                  </div>
                  <div className="space-y-2 text-[12px]">
                    <div className="p-3 bg-white border border-border rounded-lg">
                      <div className="font-semibold text-content-primary">T1110 • Credential Access</div>
                      <div className="text-content-secondary mt-0.5">Repeated SSH authentication failures correlated</div>
                    </div>
                    <div className="p-3 bg-white border border-border rounded-lg">
                      <div className="font-semibold text-content-primary">T1046 • Network Service Scan</div>
                      <div className="text-content-secondary mt-0.5">Subnet port sweep flagged via Isolation Forest</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'ptdl' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-brand-50 border border-brand-200 text-brand-primary text-[12px] font-semibold">
                    <Network className="w-3.5 h-3.5" />
                    <span>PTDL Module • Pre-Firewall Threat Detection</span>
                  </div>
                  <h3 className="text-[20px] sm:text-[22px] font-bold text-content-primary leading-snug">
                    Ingress Anomaly Analysis &amp; Policy Staging
                  </h3>
                  <p className="text-[14px] sm:text-[15px] text-content-secondary leading-relaxed">
                    Evaluates ingress traffic metadata alongside perimeter firewalls in passive SPAN/TAP monitoring mode or virtual inline testbed mode with fail-open safety defaults.
                  </p>

                  <div className="space-y-2.5 pt-1 text-[14px]">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-status-success shrink-0 mt-1" />
                      <span className="text-content-secondary">
                        <strong className="text-content-primary font-semibold">Fail-Open Safety Policy:</strong> Passive mirror capture avoids introducing inline network disruption.
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-status-success shrink-0 mt-1" />
                      <span className="text-content-secondary">
                        <strong className="text-content-primary font-semibold">SOAR Rule Staging:</strong> Generates structured firewall drop rules for administrator approval.
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleFastLogin('admin@cybermind.com', 'network_protection')}
                      disabled={authLoading === 'network_protection'}
                      className="inline-flex items-center gap-2 h-11 px-5 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-lg text-[14px] font-semibold transition-colors duration-150"
                    >
                      <span>Open PTDL Console</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-surface-subtle p-4 rounded-xl border border-border space-y-2.5 text-[13px]">
                  <div className="flex items-center justify-between pb-2 border-b border-border">
                    <span className="font-semibold text-content-primary">Ingress Pipeline Flow</span>
                    <span className="text-[11px] font-mono text-status-success font-semibold">FAIL-OPEN</span>
                  </div>
                  <div className="p-2.5 bg-white border border-border rounded-lg flex justify-between">
                    <span className="font-medium text-content-primary">1. Ingress Mirror</span>
                    <span className="font-mono text-[12px] text-content-tertiary">SPAN / TAP</span>
                  </div>
                  <div className="p-2.5 bg-brand-50 border border-brand-200 rounded-lg flex justify-between text-brand-primary font-medium">
                    <span>2. Isolation Forest Scoring</span>
                    <span className="font-mono text-[12px]">XAI Vector</span>
                  </div>
                  <div className="p-2.5 bg-white border border-border rounded-lg flex justify-between">
                    <span className="font-medium text-content-primary">3. Staged Firewall Action</span>
                    <span className="font-mono text-[12px] text-status-success">Guarded</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Interactive Scenario Preview */}
      <section id="interactive-simulator" className="py-12 border-b border-border bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <span className="text-[12px] font-semibold text-brand-primary uppercase tracking-wider">
              Scenario Walkthrough
            </span>
            <h2 className="text-[26px] sm:text-[30px] font-bold text-content-primary mt-1 leading-tight">
              Interactive Detection &amp; Correlation Flow
            </h2>
            <p className="text-[14px] sm:text-[15px] text-content-secondary mt-2">
              Explore how telemetry is correlated into role-appropriate insights across CyberMind modules.
            </p>
          </div>

          <div className="max-w-5xl mx-auto bg-surface-subtle border border-border rounded-xl p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setActiveSimulation('exam')}
                className={`p-4 rounded-lg border text-left transition-colors duration-150 ${
                  activeSimulation === 'exam'
                    ? 'border-brand-primary bg-white shadow-xs'
                    : 'border-border bg-surface-subtle hover:bg-white'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-[15px] text-content-primary">
                  <GraduationCap className="w-4 h-4 text-brand-primary shrink-0" />
                  <span>1. Exam Policy Event</span>
                </div>
                <p className="text-[13px] text-content-secondary mt-1">
                  Restricted AI domain access intercepted during active exam session.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setActiveSimulation('business')}
                className={`p-4 rounded-lg border text-left transition-colors duration-150 ${
                  activeSimulation === 'business'
                    ? 'border-brand-primary bg-white shadow-xs'
                    : 'border-border bg-surface-subtle hover:bg-white'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-[15px] text-content-primary">
                  <Briefcase className="w-4 h-4 text-status-success shrink-0" />
                  <span>2. Executive Alert</span>
                </div>
                <p className="text-[13px] text-content-secondary mt-1">
                  Credential brute-force translated into clear non-technical language.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setActiveSimulation('soc')}
                className={`p-4 rounded-lg border text-left transition-colors duration-150 ${
                  activeSimulation === 'soc'
                    ? 'border-brand-primary bg-white shadow-xs'
                    : 'border-border bg-surface-subtle hover:bg-white'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-[15px] text-content-primary">
                  <Terminal className="w-4 h-4 text-status-critical shrink-0" />
                  <span>3. SOC Anomaly Triage</span>
                </div>
                <p className="text-[13px] text-content-secondary mt-1">
                  Multi-feature deviation flagged with SHA-256 forensic evidence.
                </p>
              </button>
            </div>

            <div className="p-5 rounded-lg border border-border bg-white space-y-4">
              {activeSimulation === 'exam' && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="badge-critical">Incident Detected</span>
                      <span className="font-semibold text-[15px] text-content-primary">
                        Restricted AI Website Access Attempt
                      </span>
                    </div>
                    <span className="text-[12px] font-mono text-content-tertiary">Target: PC-12</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[13px]">
                    <div className="p-3 bg-surface-subtle rounded-lg border border-border">
                      <span className="text-content-tertiary text-[12px] block">Correlation Engine</span>
                      <strong className="text-content-primary font-semibold mt-0.5 block">
                        Seat Assignment Lookup
                      </strong>
                      <span className="text-content-secondary">Links workstation ID to active student roster.</span>
                    </div>
                    <div className="p-3 bg-surface-subtle rounded-lg border border-border">
                      <span className="text-content-tertiary text-[12px] block">Threat Intelligence</span>
                      <strong className="text-status-critical font-semibold mt-0.5 block">
                        Restricted Domain Match
                      </strong>
                      <span className="text-content-secondary">Matches institutional policy domains list.</span>
                    </div>
                    <div className="p-3 bg-surface-subtle rounded-lg border border-border">
                      <span className="text-content-tertiary text-[12px] block">Invigilator Control</span>
                      <strong className="text-brand-primary font-semibold mt-0.5 block">
                        SHA-256 Evidence &amp; Lock
                      </strong>
                      <span className="text-content-secondary">Allows instant warning or desk isolation.</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span className="text-[13px] text-content-secondary">
                      Sign in as Examiner to trigger live scenarios inside Computer Lab 304.
                    </span>
                    <button
                      type="button"
                      onClick={() => handleFastLogin('examiner@cybermind.com', 'academic')}
                      className="h-9 px-4 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-lg text-[13px] font-semibold transition-colors duration-150 inline-flex items-center gap-1.5"
                    >
                      <span>Try in Academic Guardian</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </>
              )}

              {activeSimulation === 'business' && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="badge-warning">Executive Alert</span>
                      <span className="font-semibold text-[15px] text-content-primary">
                        Repeated Failed Sign-In Attempts Detected
                      </span>
                    </div>
                    <span className="text-[12px] text-status-warning font-semibold">Attention Required</span>
                  </div>
                  <p className="text-[14px] text-content-secondary leading-relaxed">
                    <strong className="text-content-primary font-semibold">Plain-English Brief:</strong> Multiple unsuccessful authentication attempts occurred on an internal system. Left unaddressed, password guessing could expose company documents or operational accounts.
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span className="text-[13px] text-content-secondary">
                      Business owners can escalate directly to IT administrators with one click.
                    </span>
                    <button
                      type="button"
                      onClick={() => handleFastLogin('business@cybermind.com', 'business')}
                      className="h-9 px-4 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-lg text-[13px] font-semibold transition-colors duration-150 inline-flex items-center gap-1.5"
                    >
                      <span>Try in Business Guardian</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </>
              )}

              {activeSimulation === 'soc' && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="badge-info">Isolation Forest ML</span>
                      <span className="font-semibold text-[15px] text-content-primary">
                        Behavioral Anomaly &amp; Z-Score Attribution
                      </span>
                    </div>
                    <span className="text-[12px] font-mono text-brand-primary font-semibold">7 Features Evaluated</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[12px] font-mono">
                    <div className="p-2.5 bg-surface-subtle rounded-lg border border-border">
                      <span className="text-content-tertiary text-[11px] block">failed_login_count_15m</span>
                      <span className="text-content-primary font-semibold">Brute-force tracking</span>
                    </div>
                    <div className="p-2.5 bg-surface-subtle rounded-lg border border-border">
                      <span className="text-content-tertiary text-[11px] block">conn_per_min</span>
                      <span className="text-content-primary font-semibold">Connection velocity</span>
                    </div>
                    <div className="p-2.5 bg-surface-subtle rounded-lg border border-border">
                      <span className="text-content-tertiary text-[11px] block">egress_bytes_mb</span>
                      <span className="text-content-primary font-semibold">Outbound volume</span>
                    </div>
                    <div className="p-2.5 bg-surface-subtle rounded-lg border border-border">
                      <span className="text-content-tertiary text-[11px] block">unique_dest_ports</span>
                      <span className="text-content-primary font-semibold">Port scan breadth</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span className="text-[13px] text-content-secondary">
                      Includes automated local evaluator fallback if the Python AI microservice is offline.
                    </span>
                    <button
                      type="button"
                      onClick={() => handleFastLogin('admin@cybermind.com', 'it_operations')}
                      className="h-9 px-4 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-lg text-[13px] font-semibold transition-colors duration-150 inline-flex items-center gap-1.5"
                    >
                      <span>Try in IT SOC Console</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Architecture Pipeline */}
      <section id="architecture" className="py-12 border-b border-border bg-surface-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <span className="text-[12px] font-semibold text-brand-primary uppercase tracking-wider">
              System Architecture
            </span>
            <h2 className="text-[26px] sm:text-[30px] font-bold text-content-primary mt-1 leading-tight">
              End-to-End Telemetry &amp; Defense Pipeline
            </h2>
            <p className="text-[14px] sm:text-[15px] text-content-secondary mt-2">
              Modular data flow from event ingestion to explainable scoring, role-based delivery, and audited containment.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-6xl mx-auto">
            {[
              {
                step: '1',
                title: 'Telemetry Ingestion',
                desc: 'Captures workstation activity, authentication attempts, network flows, and restricted domain queries.',
                tag: 'Events • Auth • Flows',
                highlight: false
              },
              {
                step: '2',
                title: 'Correlation & Intel',
                desc: 'Links events with active exam seats, registered corporate assets, and threat intelligence indicators.',
                tag: 'SQLite / Knex ORM',
                highlight: false
              },
              {
                step: '3',
                title: 'Isolation Forest AI',
                desc: 'Python Flask microservice evaluates 7 behavioral metrics with Z-score natural-language explanations.',
                tag: 'Scikit-Learn • XAI',
                highlight: true
              },
              {
                step: '4',
                title: 'Role Delivery & Guarded Action',
                desc: 'Broadcasts alerts via WebSockets and enforces human-confirmed containment with SHA-256 audit logs.',
                tag: 'WebSockets • RBAC',
                highlight: false
              }
            ].map((stage) => (
              <div
                key={stage.step}
                className="bg-white p-5 rounded-xl border border-border shadow-card space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-[13px] ${
                      stage.highlight
                        ? 'bg-brand-primary text-white'
                        : 'bg-brand-50 text-brand-primary border border-brand-200'
                    }`}
                  >
                    {stage.step}
                  </div>
                  <h3 className="text-[17px] font-semibold text-content-primary">{stage.title}</h3>
                  <p className="text-[13px] sm:text-[14px] text-content-secondary leading-relaxed">
                    {stage.desc}
                  </p>
                </div>
                <div className="text-[12px] font-mono text-content-tertiary bg-surface-subtle px-2.5 py-1.5 rounded-md border border-border">
                  {stage.tag}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AI Engine & Research Section */}
      <section id="ai-engine" className="py-12 border-b border-border bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start max-w-6xl mx-auto">
            <div className="lg:col-span-6 space-y-4">
              <span className="text-[12px] font-semibold text-brand-primary uppercase tracking-wider">
                Explainable Machine Learning
              </span>
              <h2 className="text-[26px] sm:text-[30px] font-bold text-content-primary leading-tight">
                Scikit-Learn Isolation Forest Anomaly Engine
              </h2>
              <p className="text-[14px] sm:text-[15px] text-content-secondary leading-relaxed">
                CyberMind evaluates 7 standardized behavioral telemetry features, calculating Z-score deviations from baseline distributions alongside transparent natural-language reasoning.
              </p>

              <div className="space-y-3 pt-1">
                <div className="p-4 bg-surface-subtle rounded-lg border border-border">
                  <div className="flex items-center justify-between text-[14px] font-semibold text-content-primary">
                    <span>Authentication &amp; Privilege Signals</span>
                    <span className="text-brand-primary font-mono text-[12px]">failed_login_count_15m</span>
                  </div>
                  <p className="text-[13px] text-content-secondary mt-1">
                    Tracks brute-force login bursts, off-hours usage flags, and privilege escalation indicators.
                  </p>
                </div>

                <div className="p-4 bg-surface-subtle rounded-lg border border-border">
                  <div className="flex items-center justify-between text-[14px] font-semibold text-content-primary">
                    <span>Network Rate &amp; Port Dispersion</span>
                    <span className="text-brand-primary font-mono text-[12px]">conn_per_min, unique_dest_ports</span>
                  </div>
                  <p className="text-[13px] text-content-secondary mt-1">
                    Detects reconnaissance port scanning and abnormal outbound byte volumes against calibrated baselines.
                  </p>
                </div>

                <div className="p-4 bg-surface-subtle rounded-lg border border-border">
                  <div className="flex items-center justify-between text-[14px] font-semibold text-content-primary">
                    <span>Academic Policy Triggers</span>
                    <span className="text-brand-primary font-mono text-[12px]">restricted_domain_queries</span>
                  </div>
                  <p className="text-[13px] text-content-secondary mt-1">
                    Flags restricted AI assistant access during active examination sessions with human verification.
                  </p>
                </div>
              </div>
            </div>

            <div id="capstone" className="lg:col-span-6 bg-surface-subtle p-5 sm:p-6 rounded-xl border border-border space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <span className="text-[12px] font-semibold text-brand-primary uppercase tracking-wider">
                    Decision Calibration
                  </span>
                  <h3 className="text-[18px] font-bold text-content-primary mt-0.5">
                    Transparent Risk Tiers &amp; Resilience
                  </h3>
                </div>
                <span className="text-[12px] font-mono text-brand-primary bg-white px-2.5 py-1 rounded-md border border-border font-semibold">
                  120 Trees
                </span>
              </div>

              <div className="space-y-3 text-[13px]">
                <div className="p-3 bg-white rounded-lg border border-border flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-content-primary">Critical Severity (Score 85–99)</div>
                    <div className="text-content-secondary text-[12px]">Privilege escalation, severe outlier score, or massive egress</div>
                  </div>
                  <span className="badge-critical shrink-0">Critical</span>
                </div>
                <div className="p-3 bg-white rounded-lg border border-border flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-content-primary">High Severity (Score 65–84)</div>
                    <div className="text-content-secondary text-[12px]">Repeated failed logins or restricted AI tool domain queries</div>
                  </div>
                  <span className="badge-warning shrink-0">High</span>
                </div>
                <div className="p-3 bg-white rounded-lg border border-border flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-content-primary">Baseline Compliant</div>
                    <div className="text-content-secondary text-[12px]">Matches organizational statistical baseline with fallback protection</div>
                  </div>
                  <span className="badge-normal shrink-0">Normal</span>
                </div>
              </div>

              <div className="p-4 bg-white border border-border rounded-lg space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[14px] font-semibold text-content-primary">Capstone Technical Documentation</span>
                  <Award className="w-4 h-4 text-brand-primary" />
                </div>
                <p className="text-[13px] text-content-secondary leading-relaxed">
                  Built for the Presidency University MCA Capstone Project with deterministic JS fallback scoring when the Flask ML engine is unreachable.
                </p>
                <button
                  type="button"
                  onClick={() => setShowResearchModal(true)}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-primary hover:underline pt-1"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Inspect Architecture Summary</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* One-Click Evaluation Role Cards */}
      <section id="demo" className="py-12 border-b border-border bg-surface-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <span className="text-[12px] font-semibold text-brand-primary uppercase tracking-wider">
              Instant Evaluation
            </span>
            <h2 className="text-[26px] sm:text-[30px] font-bold text-content-primary mt-1 leading-tight">
              Launch Role-Based Consoles
            </h2>
            <p className="text-[14px] sm:text-[15px] text-content-secondary mt-2">
              Sign in directly with seeded evaluation personas to inspect real database telemetry and security workflows.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-5xl mx-auto">
            <div className="bg-white border border-border hover:border-brand-300 rounded-xl p-5 shadow-card flex flex-col justify-between transition-colors duration-150">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-primary border border-brand-200 flex items-center justify-center">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-[17px] font-semibold text-content-primary">Examiner Persona</h3>
                  <p className="text-[12px] font-semibold text-brand-primary">Academic Guardian</p>
                </div>
                <p className="text-[13px] sm:text-[14px] text-content-secondary leading-relaxed">
                  Monitor Lab 304 workstations, inspect exam incidents, manage restricted AI domains, and export violation reports.
                </p>
                <div className="px-3 py-2 bg-surface-subtle rounded-lg border border-border text-[12px] font-mono text-content-secondary">
                  examiner@cybermind.com
                </div>
              </div>
              <div className="pt-4">
                <button
                  type="button"
                  onClick={() => handleFastLogin('examiner@cybermind.com', 'academic')}
                  disabled={authLoading === 'academic'}
                  className="w-full h-11 px-4 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-lg text-[14px] font-semibold transition-colors duration-150 flex items-center justify-center gap-2"
                >
                  {authLoading === 'academic' ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <span>Launch Academic Guardian</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="bg-white border border-border hover:border-brand-300 rounded-xl p-5 shadow-card flex flex-col justify-between transition-colors duration-150">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-lg bg-status-successBg text-status-success border border-status-successBorder flex items-center justify-center">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-[17px] font-semibold text-content-primary">Business Owner Persona</h3>
                  <p className="text-[12px] font-semibold text-status-success">Business Guardian</p>
                </div>
                <p className="text-[13px] sm:text-[14px] text-content-secondary leading-relaxed">
                  View plain-English 6-point security alerts, asset health status, IT escalations, and executive reports.
                </p>
                <div className="px-3 py-2 bg-surface-subtle rounded-lg border border-border text-[12px] font-mono text-content-secondary">
                  business@cybermind.com
                </div>
              </div>
              <div className="pt-4">
                <button
                  type="button"
                  onClick={() => handleFastLogin('business@cybermind.com', 'business')}
                  disabled={authLoading === 'business'}
                  className="w-full h-11 px-4 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-lg text-[14px] font-semibold transition-colors duration-150 flex items-center justify-center gap-2"
                >
                  {authLoading === 'business' ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <span>Launch Business Guardian</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="bg-white border border-border hover:border-brand-300 rounded-xl p-5 shadow-card flex flex-col justify-between transition-colors duration-150">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-accent border border-brand-200 flex items-center justify-center">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-[17px] font-semibold text-content-primary">SOC Lead Persona</h3>
                  <p className="text-[12px] font-semibold text-brand-primary">Enterprise IT Operations</p>
                </div>
                <p className="text-[13px] sm:text-[14px] text-content-secondary leading-relaxed">
                  Triage endpoints, network flows, MITRE ATT&amp;CK tactics, guarded response actions, and immutable audit logs.
                </p>
                <div className="px-3 py-2 bg-surface-subtle rounded-lg border border-border text-[12px] font-mono text-content-secondary">
                  admin@cybermind.com
                </div>
              </div>
              <div className="pt-4">
                <button
                  type="button"
                  onClick={() => handleFastLogin('admin@cybermind.com', 'it_operations')}
                  disabled={authLoading === 'it_operations'}
                  className="w-full h-11 px-4 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-lg text-[14px] font-semibold transition-colors duration-150 flex items-center justify-center gap-2"
                >
                  {authLoading === 'it_operations' ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <span>Launch IT SOC Console</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Enterprise Footer */}
      <footer className="bg-white py-8 text-[13px] text-content-secondary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-brand-primary text-white flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <span className="font-semibold text-[14px] text-content-primary">CyberMind Enterprise</span>
              <p className="text-[12px] text-content-tertiary">
                Presidency University MCA Capstone Project &bull; Multi-Environment Threat Defense
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-[13px] font-medium">
            <button
              type="button"
              onClick={() => setShowResearchModal(true)}
              className="hover:text-brand-primary transition-colors duration-150"
            >
              Architecture Summary
            </button>
            <a href="#environments" className="hover:text-brand-primary transition-colors duration-150">
              Environments
            </a>
            <a href="#demo" className="hover:text-brand-primary transition-colors duration-150">
              Live Demos
            </a>
            <div className="flex items-center gap-1.5 text-status-success font-semibold">
              <Lock className="w-3.5 h-3.5" />
              <span>RBAC &amp; Audit Protected</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Technical Architecture Modal */}
      {showResearchModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl border border-border shadow-lg max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="p-5 border-b border-border flex items-center justify-between bg-surface-subtle">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-brand-50 text-brand-primary border border-brand-200">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-[16px] font-bold text-content-primary">
                    CyberMind Architecture &amp; Technical Summary
                  </h3>
                  <p className="text-[12px] text-content-secondary">
                    Presidency University Master of Computer Applications (MCA) Capstone
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowResearchModal(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-content-tertiary hover:text-content-primary hover:bg-white border border-transparent hover:border-border transition-colors duration-150"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-[14px] text-content-secondary leading-relaxed">
              <div className="space-y-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-primary bg-brand-50 px-2.5 py-0.5 rounded border border-brand-200">
                  Platform Abstract
                </span>
                <p className="text-content-primary">
                  CyberMind unifies academic examination proctoring, plain-English corporate risk intelligence, and enterprise SIEM/SOAR incident triage into one multi-tenant web platform powered by Isolation Forest anomaly scoring and explainable Z-score feature attribution.
                </p>
              </div>

              <div className="space-y-2.5">
                <h4 className="text-[14px] font-semibold text-content-primary border-b border-border pb-1">
                  1. Core 7-Feature Anomaly Pipeline (Python Flask + Fallback Engine)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[12px]">
                  <div className="p-2.5 bg-surface-subtle rounded-md border border-border">
                    <span className="font-semibold text-content-primary">failed_login_count_15m</span>: Auth burst rate
                  </div>
                  <div className="p-2.5 bg-surface-subtle rounded-md border border-border">
                    <span className="font-semibold text-content-primary">conn_per_min</span>: Network connection velocity
                  </div>
                  <div className="p-2.5 bg-surface-subtle rounded-md border border-border">
                    <span className="font-semibold text-content-primary">egress_bytes_mb</span>: Outbound transfer volume
                  </div>
                  <div className="p-2.5 bg-surface-subtle rounded-md border border-border">
                    <span className="font-semibold text-content-primary">unique_dest_ports</span>: Reconnaissance breadth
                  </div>
                  <div className="p-2.5 bg-surface-subtle rounded-md border border-border">
                    <span className="font-semibold text-content-primary">off_hours_flag</span>: Off-schedule activity
                  </div>
                  <div className="p-2.5 bg-surface-subtle rounded-md border border-border">
                    <span className="font-semibold text-content-primary">privilege_escalation_flag</span>: Elevation events
                  </div>
                  <div className="p-2.5 bg-surface-subtle rounded-md border border-border sm:col-span-2">
                    <span className="font-semibold text-content-primary">restricted_domain_queries</span>: Exam restricted AI domain hits
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-[14px] font-semibold text-content-primary border-b border-border pb-1">
                  2. Security &amp; Governance Controls
                </h4>
                <ul className="list-disc pl-5 space-y-1 text-[13px]">
                  <li>Role-Based Access Control (RBAC) with JWT authentication and bcrypt credential hashing.</li>
                  <li>SHA-256 incident evidence integrity hashes and immutable security audit logs.</li>
                  <li>WebSocket real-time alert broadcasting across connected examiner, executive, and SOC sessions.</li>
                </ul>
              </div>
            </div>

            <div className="p-4 border-t border-border bg-surface-subtle flex items-center justify-between gap-3">
              <span className="text-[12px] text-content-tertiary truncate">
                CyberMind Multi-Environment Security Architecture
              </span>
              <button
                type="button"
                onClick={() => setShowResearchModal(false)}
                className="h-9 px-4 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-lg text-[13px] font-semibold transition-colors duration-150 shrink-0"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
