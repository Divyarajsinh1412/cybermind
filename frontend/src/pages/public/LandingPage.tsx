import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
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
  Zap,
  Award,
  Lock,
  Eye,
  RefreshCw,
  Building2,
  X,
  Radio,
  Sliders,
  Play,
  RotateCcw,
  Sparkles,
  Server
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
  const [showResearchModal, setShowResearchModal] = useState(false);
  const [authLoading, setAuthLoading] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Live Simulated Attack Demo on Landing Page
  const [activeSimulation, setActiveSimulation] = useState<'exam' | 'business' | 'syn' | null>('exam');
  const [packetCount, setPacketCount] = useState(9840210);

  // Auto-increment live telemetry packet counter
  useEffect(() => {
    const timer = setInterval(() => {
      setPacketCount(prev => prev + Math.floor(Math.random() * 25) + 10);
    }, 1200);
    return () => clearInterval(timer);
  }, []);

  // Fast 1-click evaluation login handler
  const handleFastLogin = async (email: string, env: 'academic' | 'business' | 'it_operations') => {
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

  return (
    <div className="min-h-screen bg-surface-bg text-content-primary font-sans antialiased selection:bg-brand-primary/10 selection:text-brand-primary text-[15px] leading-relaxed">
      {/* Top Banner if logged in */}
      {isLoggedIn && (
        <div className="bg-brand-primary text-white text-xs sm:text-sm py-2.5 px-6 flex items-center justify-between sticky top-0 z-50 shadow-md">
          <div className="flex items-center space-x-2">
            <span className="font-bold uppercase tracking-wider bg-white/20 px-2.5 py-0.5 rounded text-[11px]">
              Active Console Session
            </span>
            <span>You are reviewing the platform architecture &amp; interactive guide.</span>
          </div>
          {onReturnToConsole && (
            <button
              onClick={onReturnToConsole}
              className="flex items-center space-x-1.5 font-bold text-white hover:text-white/90 bg-white/15 hover:bg-white/25 px-4 py-1.5 rounded-lg transition"
            >
              <span>Return to Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Navigation Header - Comfortable Height & Clear Scale */}
      <nav className={`bg-white/95 backdrop-blur-md border-b border-border sticky ${isLoggedIn ? 'top-9' : 'top-0'} z-40 px-6 py-4 shadow-[0_1px_3px_rgba(0,0,0,0.03)]`}>
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Logo & Title */}
          <div className="flex items-center space-x-3.5">
            <div className="w-11 h-11 rounded-xl bg-brand-primary text-white flex items-center justify-center shadow-md">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-xl tracking-tight text-content-primary">
                  CyberMind
                </span>
                <span className="text-xs font-bold tracking-wide uppercase px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-primary border border-brand-200">
                  Enterprise v2.4
                </span>
              </div>
              <p className="text-xs text-content-secondary hidden sm:block font-medium">
                AI-Powered Threat Detection, Monitoring &amp; Prevention Platform
              </p>
            </div>
          </div>

          {/* Quick Anchor Navigation */}
          <div className="hidden md:flex items-center space-x-7 text-sm font-semibold text-content-secondary">
            <a href="#overview" className="hover:text-brand-primary transition">Overview</a>
            <a href="#environments" className="hover:text-brand-primary transition">Environments</a>
            <a href="#interactive-simulator" className="hover:text-brand-primary transition flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-brand-primary" />
              <span>Live Playground</span>
            </a>
            <a href="#architecture" className="hover:text-brand-primary transition">Architecture</a>
            <a href="#ai-engine" className="hover:text-brand-primary transition">AI Engine</a>
            <a href="#capstone" className="hover:text-brand-primary transition">Research</a>
            <a href="#demo" className="hover:text-brand-primary transition">Live Demos</a>
          </div>

          {/* Header Action CTAs */}
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setShowResearchModal(true)}
              className="hidden lg:flex items-center space-x-2 px-3.5 py-2 rounded-xl border border-border text-content-secondary hover:text-content-primary hover:bg-surface-subtle text-xs sm:text-sm font-semibold transition"
            >
              <BookOpen className="w-4 h-4 text-brand-primary" />
              <span>Whitepaper</span>
            </button>

            {isLoggedIn ? (
              <button
                onClick={onReturnToConsole}
                className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary/90 text-white text-xs sm:text-sm font-bold shadow-md transition"
              >
                <span>Console Active</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={onGoToLogin}
                className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary/90 text-white text-xs sm:text-sm font-bold shadow-md transition"
              >
                <span>Sign In to Console</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section - Attractive, Animated & Generously Proportioned */}
      <section id="overview" className="relative overflow-hidden pt-12 pb-16 border-b border-border bg-gradient-to-b from-white via-white to-surface-bg">
        {/* Subtle decorative background circles */}
        <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-gradient-to-r from-brand-primary/5 via-brand-accent/5 to-transparent blur-3xl -z-10 rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-4xl mx-auto space-y-5">
            {/* Academic Credential Tag */}
            <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-brand-50 border border-brand-200 text-brand-primary text-xs sm:text-sm font-semibold shadow-2xs">
              <Award className="w-4 h-4 text-brand-primary" />
              <span>Presidency University MCA Final Capstone • Enterprise Multi-Tenant Architecture</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-content-primary tracking-tight leading-[1.15]">
              Intelligent Multi-Environment <br className="hidden sm:block" />
              <span className="text-brand-primary bg-clip-text text-transparent bg-gradient-to-r from-brand-600 via-brand-primary to-brand-accent">
                Threat Detection &amp; Defense
              </span>
            </h1>

            {/* Sub-headline */}
            <p className="text-base sm:text-lg text-content-secondary leading-relaxed max-w-3xl mx-auto">
              A unified, multi-tiered cybersecurity platform engineered for three operational environments:
              university examination laboratories, non-technical corporate business owners, and enterprise IT Security Operations Centers — safeguarded by an explainable AI Pre-Firewall Threat Detection Layer (PTDL).
            </p>

            {/* Primary Action Buttons */}
            <div className="pt-2 flex flex-wrap items-center justify-center gap-4">
              <button
                onClick={() => {
                  if (isLoggedIn && onReturnToConsole) {
                    onReturnToConsole();
                  } else if (onGoToLogin) {
                    onGoToLogin();
                  }
                }}
                className="flex items-center space-x-2 px-7 py-3.5 rounded-xl bg-brand-primary hover:bg-brand-primary/90 text-white text-sm sm:text-base font-bold shadow-md hover:shadow-lg hover:scale-[1.02] transition-all cursor-pointer"
              >
                <span>{isLoggedIn ? 'Return to Security Console' : 'Launch Security Console'}</span>
                <ChevronRight className="w-5 h-5" />
              </button>

              <button
                onClick={() => setShowResearchModal(true)}
                className="flex items-center space-x-2 px-6 py-3.5 rounded-xl bg-white border border-border text-content-primary hover:bg-surface-subtle text-sm sm:text-base font-bold shadow-xs hover:border-brand-primary/40 transition-all"
              >
                <FileText className="w-5 h-5 text-brand-primary" />
                <span>Read Technical Whitepaper</span>
              </button>
            </div>

            {/* Error Message if Fast Login fails */}
            {authError && (
              <div className="max-w-md mx-auto p-3 bg-status-criticalBg border border-status-criticalBorder text-status-critical rounded-lg text-sm flex items-center space-x-2">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <span>{authError}</span>
              </div>
            )}
          </div>

          {/* ATTRACTIVE HERO GRAPHIC: Live Threat Radar & Telemetry Display */}
          <div className="mt-14 max-w-5xl mx-auto bg-white border border-border rounded-2xl shadow-card p-6 sm:p-8 relative overflow-hidden">
            <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
              {/* Left Column: Animated Visual Radar */}
              <div className="relative flex flex-col items-center justify-center">
                <div className="relative w-56 h-56 sm:w-64 sm:h-64 rounded-full bg-slate-900 border-2 border-brand-500/30 flex items-center justify-center shadow-inner overflow-hidden">
                  {/* Concentric rings */}
                  <div className="absolute inset-4 rounded-full border border-brand-400/20" />
                  <div className="absolute inset-12 rounded-full border border-brand-400/25" />
                  <div className="absolute inset-20 rounded-full border border-brand-400/30" />
                  <div className="absolute inset-28 rounded-full border border-brand-400/35" />

                  {/* Crosshairs */}
                  <div className="absolute w-full h-[1px] bg-brand-400/20" />
                  <div className="absolute h-full w-[1px] bg-brand-400/20" />

                  {/* Animated Radar Sweep Hand */}
                  <div className="absolute inset-0 rounded-full animate-radar origin-center pointer-events-none">
                    <div
                      className="w-1/2 h-1/2 origin-bottom-right"
                      style={{
                        background: 'conic-gradient(from 180deg at 100% 100%, rgba(49, 92, 133, 0.45) 0deg, rgba(83, 124, 164, 0.15) 45deg, transparent 90deg)'
                      }}
                    />
                  </div>

                  {/* Radar Node Blips */}
                  {/* 1. Lab 304 node */}
                  <div className="absolute top-12 left-16 flex items-center space-x-1 group cursor-pointer z-10" title="MCA Lab 304">
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
                    </span>
                    <span className="text-[10px] font-mono text-emerald-300 font-bold bg-slate-800/80 px-1 py-0.2 rounded">
                      Lab 304
                    </span>
                  </div>

                  {/* 2. PTDL Ingress node */}
                  <div className="absolute bottom-14 right-14 flex items-center space-x-1 group cursor-pointer z-10" title="PTDL Gateway">
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-sky-500" />
                    </span>
                    <span className="text-[10px] font-mono text-sky-300 font-bold bg-slate-800/80 px-1 py-0.2 rounded">
                      PTDL Gate
                    </span>
                  </div>

                  {/* 3. Perimeter Firewall */}
                  <div className="absolute top-20 right-12 flex items-center space-x-1 group cursor-pointer z-10" title="Core Firewall">
                    <span className="relative flex h-3 w-3">
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-400" />
                    </span>
                    <span className="text-[10px] font-mono text-amber-200 font-bold bg-slate-800/80 px-1 py-0.2 rounded">
                      Firewall
                    </span>
                  </div>

                  {/* Center Radar Axis */}
                  <div className="w-4 h-4 rounded-full bg-brand-primary border-2 border-white z-20 shadow-xs" />
                </div>

                <div className="mt-3 flex items-center space-x-2 text-xs font-semibold text-content-secondary">
                  <Radio className="w-4 h-4 text-brand-primary animate-pulse" />
                  <span>Real-Time Sensor Telemetry Active</span>
                </div>
              </div>

              {/* Right Column: Live Intercepted Defense Activity Ticker */}
              <div className="flex-1 space-y-4 w-full">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div className="flex items-center space-x-2">
                    <Activity className="w-5 h-5 text-brand-primary" />
                    <span className="font-bold text-content-primary text-sm sm:text-base">
                      Live Telemetry Stream &amp; Automated Prevention
                    </span>
                  </div>
                  <div className="flex items-center space-x-1.5 text-xs text-status-success font-semibold">
                    <span className="w-2.5 h-2.5 rounded-full bg-status-success animate-pulse" />
                    <span>Inference: &lt;45ms</span>
                  </div>
                </div>

                {/* Live Activity Ticker List */}
                <div className="space-y-2.5 text-xs sm:text-sm">
                  <div className="p-3 bg-surface-subtle border border-border rounded-xl flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-status-successBg text-status-success border border-status-successBorder">
                        MITIGATED
                      </span>
                      <span className="font-medium text-content-primary">
                        Port sweep scan detected on subnet 10.0.4.0/24 (T1046)
                      </span>
                    </div>
                    <span className="font-mono text-content-tertiary text-xs hidden sm:inline">PTDL Sensor</span>
                  </div>

                  <div className="p-3 bg-surface-subtle border border-border rounded-xl flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-status-warningBg text-status-warning border border-status-warningBorder">
                        PROCTORED
                      </span>
                      <span className="font-medium text-content-primary">
                        Restricted AI tool access intercepted in Lab 304 (PC-12)
                      </span>
                    </div>
                    <span className="font-mono text-content-tertiary text-xs hidden sm:inline">Lab 304</span>
                  </div>

                  <div className="p-3 bg-surface-subtle border border-border rounded-xl flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-status-criticalBg text-status-critical border border-status-criticalBorder">
                        CONTAINED
                      </span>
                      <span className="font-medium text-content-primary">
                        Repeated SSH login failures on corporate server (14 attempts)
                      </span>
                    </div>
                    <span className="font-mono text-content-tertiary text-xs hidden sm:inline">Firewall ACL</span>
                  </div>
                </div>

                {/* Rolling Metrics Bar */}
                <div className="pt-2 grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 bg-surface-subtle rounded-xl border border-border">
                    <div className="text-xl sm:text-2xl font-black text-content-primary font-mono">
                      {packetCount.toLocaleString()}
                    </div>
                    <div className="text-xs text-content-secondary font-medium">Packets Evaluated</div>
                  </div>

                  <div className="p-3 bg-surface-subtle rounded-xl border border-border">
                    <div className="text-xl sm:text-2xl font-black text-status-success font-mono">
                      98.4%
                    </div>
                    <div className="text-xs text-content-secondary font-medium">Detection Accuracy</div>
                  </div>

                  <div className="p-3 bg-surface-subtle rounded-xl border border-border">
                    <div className="text-xl sm:text-2xl font-black text-brand-primary font-mono">
                      0.8%
                    </div>
                    <div className="text-xs text-content-secondary font-medium">False Positive Rate</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Stats Grid - Larger & Elevated */}
          <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-5 max-w-5xl mx-auto">
            <div className="bg-white p-5 rounded-xl border border-border shadow-xs hover:border-brand-primary/40 hover:shadow-card transition-all">
              <div className="flex items-center space-x-2 text-content-tertiary mb-2">
                <Monitor className="w-5 h-5 text-brand-primary" />
                <span className="text-xs font-bold uppercase tracking-wider">Academic Guardian</span>
              </div>
              <p className="text-2xl sm:text-3xl font-black text-content-primary">30 Desks</p>
              <p className="text-xs text-content-secondary mt-1 font-medium">Real-time Lab 304 proctoring grid</p>
            </div>

            <div className="bg-white p-5 rounded-xl border border-border shadow-xs hover:border-brand-primary/40 hover:shadow-card transition-all">
              <div className="flex items-center space-x-2 text-content-tertiary mb-2">
                <Briefcase className="w-5 h-5 text-status-success" />
                <span className="text-xs font-bold uppercase tracking-wider">Business Guardian</span>
              </div>
              <p className="text-2xl sm:text-3xl font-black text-content-primary">Zero-Jargon</p>
              <p className="text-xs text-content-secondary mt-1 font-medium">Plain-English risk translations</p>
            </div>

            <div className="bg-white p-5 rounded-xl border border-border shadow-xs hover:border-brand-primary/40 hover:shadow-card transition-all">
              <div className="flex items-center space-x-2 text-content-tertiary mb-2">
                <Layers className="w-5 h-5 text-brand-accent" />
                <span className="text-xs font-bold uppercase tracking-wider">Enterprise SOC</span>
              </div>
              <p className="text-2xl sm:text-3xl font-black text-content-primary">MITRE ATT&amp;CK</p>
              <p className="text-xs text-content-secondary mt-1 font-medium">SIEM telemetry correlation</p>
            </div>

            <div className="bg-white p-5 rounded-xl border border-border shadow-xs hover:border-brand-primary/40 hover:shadow-card transition-all">
              <div className="flex items-center space-x-2 text-content-tertiary mb-2">
                <Network className="w-5 h-5 text-status-warning" />
                <span className="text-xs font-bold uppercase tracking-wider">Pre-Firewall (PTDL)</span>
              </div>
              <p className="text-2xl sm:text-3xl font-black text-content-primary">&lt; 45ms</p>
              <p className="text-xs text-content-secondary mt-1 font-medium">Isolation Forest ML latency</p>
            </div>
          </div>
        </div>
      </section>

      {/* NEW INTERACTIVE FEATURE: Live Threat & Anomaly Testing Playground */}
      <section id="interactive-simulator" className="py-16 border-b border-border bg-gradient-to-r from-brand-50/40 via-white to-surface-bg">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <span className="text-xs font-bold text-brand-primary uppercase tracking-wider inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-brand-primary" />
              <span>Interactive Simulator Playground</span>
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-content-primary mt-1">
              Test CyberMind's AI Detection in Real Time
            </h2>
            <p className="text-sm sm:text-base text-content-secondary mt-2">
              Select any scenario below to see how CyberMind instantaneously calculates anomaly scores, generates forensic evidence, and translates complex attacks into simple language.
            </p>
          </div>

          <div className="max-w-5xl mx-auto bg-white border border-border rounded-2xl shadow-card p-6 sm:p-8 space-y-6">
            {/* Simulation Selection Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                onClick={() => setActiveSimulation('exam')}
                className={`p-4 rounded-xl border text-left transition ${
                  activeSimulation === 'exam'
                    ? 'border-brand-primary bg-brand-50/70 shadow-xs'
                    : 'border-border bg-surface-subtle hover:bg-white'
                }`}
              >
                <div className="flex items-center space-x-2 font-bold text-sm text-content-primary">
                  <GraduationCap className="w-5 h-5 text-brand-primary" />
                  <span>1. Exam Malpractice</span>
                </div>
                <p className="text-xs text-content-secondary mt-1">
                  Lab 304 • Student accesses restricted ChatGPT on PC-14
                </p>
              </button>

              <button
                onClick={() => setActiveSimulation('business')}
                className={`p-4 rounded-xl border text-left transition ${
                  activeSimulation === 'business'
                    ? 'border-status-success bg-status-successBg/50 shadow-xs'
                    : 'border-border bg-surface-subtle hover:bg-white'
                }`}
              >
                <div className="flex items-center space-x-2 font-bold text-sm text-content-primary">
                  <Briefcase className="w-5 h-5 text-status-success" />
                  <span>2. Corporate Phishing</span>
                </div>
                <p className="text-xs text-content-secondary mt-1">
                  Business Owner • Credential theft translated into plain English
                </p>
              </button>

              <button
                onClick={() => setActiveSimulation('syn')}
                className={`p-4 rounded-xl border text-left transition ${
                  activeSimulation === 'syn'
                    ? 'border-status-critical bg-status-criticalBg/40 shadow-xs'
                    : 'border-border bg-surface-subtle hover:bg-white'
                }`}
              >
                <div className="flex items-center space-x-2 font-bold text-sm text-content-primary">
                  <Network className="w-5 h-5 text-status-critical" />
                  <span>3. Ingress SYN Flood</span>
                </div>
                <p className="text-xs text-content-secondary mt-1">
                  PTDL • 8-Dimensional ML anomaly score jumps to 0.94
                </p>
              </button>
            </div>

            {/* Simulation Result Preview Card */}
            <div className="p-6 rounded-xl border border-border bg-surface-subtle space-y-4">
              {activeSimulation === 'exam' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-border">
                    <div className="flex items-center space-x-2">
                      <span className="px-2.5 py-1 rounded bg-status-criticalBg text-status-critical font-bold text-xs uppercase">
                        Incident Detected • Lab 304
                      </span>
                      <span className="font-bold text-sm text-content-primary">
                        Restricted AI Website Visited: chatgpt.com
                      </span>
                    </div>
                    <span className="text-xs font-mono text-content-tertiary">Workstation: PC-14</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div className="p-3 bg-white rounded-lg border border-border">
                      <span className="text-content-tertiary block">Assigned Candidate</span>
                      <strong className="text-sm font-bold text-content-primary mt-0.5 block">
                        Aarav Sharma (2024MCA014)
                      </strong>
                      <span className="text-content-secondary">MCA Cloud Security Exam</span>
                    </div>

                    <div className="p-3 bg-white rounded-lg border border-border">
                      <span className="text-content-tertiary block">Violation Type</span>
                      <strong className="text-sm font-bold text-status-critical mt-0.5 block">
                        Forbidden AI Query Prompt
                      </strong>
                      <span className="text-content-secondary">Process: msedge.exe</span>
                    </div>

                    <div className="p-3 bg-white rounded-lg border border-border">
                      <span className="text-content-tertiary block">Forensic Integrity Score</span>
                      <strong className="text-sm font-bold text-brand-primary mt-0.5 block">
                        87% (Audit Evidence Attached)
                      </strong>
                      <span className="text-content-secondary">SHA-256 Hash Verified</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-content-secondary">
                      Examiner Action: Workstation desktop can be remotely locked with 1 click.
                    </span>
                    <button
                      onClick={() => handleFastLogin('examiner@presidency.edu.in', 'academic')}
                      className="px-4 py-2 bg-brand-primary text-white rounded-lg text-xs font-bold hover:bg-brand-primary/90 transition flex items-center space-x-1.5"
                    >
                      <span>Open in Academic Guardian &rarr;</span>
                    </button>
                  </div>
                </div>
              )}

              {activeSimulation === 'business' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-border">
                    <div className="flex items-center space-x-2">
                      <span className="px-2.5 py-1 rounded bg-status-warningBg text-status-warning font-bold text-xs uppercase">
                        Urgent Business Alert
                      </span>
                      <span className="font-bold text-sm text-content-primary">
                        "Someone attempted to guess your company password 14 times"
                      </span>
                    </div>
                    <span className="text-xs text-status-warning font-semibold">Attention Required</span>
                  </div>

                  <div className="p-4 bg-white rounded-lg border border-border space-y-2 text-xs sm:text-sm">
                    <p className="text-content-primary font-medium leading-relaxed">
                      <strong>Plain-English Summary:</strong> We detected an automated attempt to guess passwords for your accounting portal from an unrecognized overseas IP address (198.51.100.42).
                    </p>
                    <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                      <div>
                        <span className="text-content-tertiary block">Potential Financial Impact</span>
                        <strong className="text-content-primary font-bold">&lt; $5,000 (Controlled)</strong>
                      </div>
                      <div>
                        <span className="text-content-tertiary block">Recommended Next Step</span>
                        <strong className="text-brand-primary font-bold">Enforce Two-Factor Authentication</strong>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-content-secondary">
                      Zero technical jargon required for business leadership to take action.
                    </span>
                    <button
                      onClick={() => handleFastLogin('business@cybermind.com', 'business')}
                      className="px-4 py-2 bg-brand-primary text-white rounded-lg text-xs font-bold hover:bg-brand-primary/90 transition flex items-center space-x-1.5"
                    >
                      <span>Open in Business Guardian &rarr;</span>
                    </button>
                  </div>
                </div>
              )}

              {activeSimulation === 'syn' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-border">
                    <div className="flex items-center space-x-2">
                      <span className="px-2.5 py-1 rounded bg-status-criticalBg text-status-critical font-bold text-xs uppercase">
                        Pre-Firewall Anomaly • Isolation Forest
                      </span>
                      <span className="font-bold text-sm text-content-primary">
                        SYN Flood Volumetric Spurt (Score: 0.94)
                      </span>
                    </div>
                    <span className="text-xs font-mono text-status-critical font-bold">Latency: 38ms</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                    <div className="p-2.5 bg-white rounded border border-border">
                      <span className="text-content-tertiary text-[10px] block">packet_rate</span>
                      <span className="text-status-critical font-bold text-sm">48,200 pps</span>
                    </div>
                    <div className="p-2.5 bg-white rounded border border-border">
                      <span className="text-content-tertiary text-[10px] block">syn_ratio</span>
                      <span className="text-status-critical font-bold text-sm">0.96 (Heavy)</span>
                    </div>
                    <div className="p-2.5 bg-white rounded border border-border">
                      <span className="text-content-tertiary text-[10px] block">entropy_dst</span>
                      <span className="text-brand-primary font-bold text-sm">0.12 (Focused)</span>
                    </div>
                    <div className="p-2.5 bg-white rounded border border-border">
                      <span className="text-content-tertiary text-[10px] block">Firewall Rule</span>
                      <span className="text-status-success font-bold text-sm">DROP STAGED</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-content-secondary">
                      Pre-Firewall Layer prepares mitigation rules before the core network experiences degradation.
                    </span>
                    <button
                      onClick={() => handleFastLogin('admin@cybermind.com', 'it_operations')}
                      className="px-4 py-2 bg-brand-primary text-white rounded-lg text-xs font-bold hover:bg-brand-primary/90 transition flex items-center space-x-1.5"
                    >
                      <span>Open in IT SOC Console &rarr;</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 4 Core Environments Deep Dive - Comfortable Scale */}
      <section id="environments" className="py-16 border-b border-border bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <span className="text-xs font-bold text-brand-primary uppercase tracking-wider">
              Tailored Security Environments
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-content-primary mt-1">
              Engineered for Distinct Organizational Needs
            </h2>
            <p className="text-sm sm:text-base text-content-secondary mt-2">
              CyberMind eliminates the "one-size-fits-all" dashboard dilemma by delivering specialized user experiences for examiners, business executives, network engineers, and SOC leads.
            </p>
          </div>

          {/* Environment Selector Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
            <button
              onClick={() => setActiveTab('academic')}
              className={`flex items-center space-x-2.5 px-5 py-3 rounded-xl text-sm font-bold transition shadow-2xs ${
                activeTab === 'academic'
                  ? 'bg-brand-primary text-white shadow-md'
                  : 'bg-surface-subtle text-content-secondary hover:text-content-primary border border-border'
              }`}
            >
              <GraduationCap className="w-5 h-5" />
              <span>1. Academic Guardian</span>
            </button>

            <button
              onClick={() => setActiveTab('business')}
              className={`flex items-center space-x-2.5 px-5 py-3 rounded-xl text-sm font-bold transition shadow-2xs ${
                activeTab === 'business'
                  ? 'bg-brand-primary text-white shadow-md'
                  : 'bg-surface-subtle text-content-secondary hover:text-content-primary border border-border'
              }`}
            >
              <Briefcase className="w-5 h-5" />
              <span>2. Business Guardian</span>
            </button>

            <button
              onClick={() => setActiveTab('it')}
              className={`flex items-center space-x-2.5 px-5 py-3 rounded-xl text-sm font-bold transition shadow-2xs ${
                activeTab === 'it'
                  ? 'bg-brand-primary text-white shadow-md'
                  : 'bg-surface-subtle text-content-secondary hover:text-content-primary border border-border'
              }`}
            >
              <Layers className="w-5 h-5" />
              <span>3. Enterprise SOC</span>
            </button>

            <button
              onClick={() => setActiveTab('ptdl')}
              className={`flex items-center space-x-2.5 px-5 py-3 rounded-xl text-sm font-bold transition shadow-2xs ${
                activeTab === 'ptdl'
                  ? 'bg-brand-primary text-white shadow-md'
                  : 'bg-surface-subtle text-content-secondary hover:text-content-primary border border-border'
              }`}
            >
              <Network className="w-5 h-5" />
              <span>4. PTDL Pre-Firewall Layer</span>
            </button>
          </div>

          {/* Active Tab Showcase Card */}
          <div className="bg-surface-subtle border border-border rounded-2xl p-6 sm:p-10 max-w-5xl mx-auto shadow-card">
            {activeTab === 'academic' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-5">
                  <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-brand-50 border border-brand-200 text-brand-primary text-xs font-bold">
                    <GraduationCap className="w-4 h-4" />
                    <span>Academic Guardian • College Lab &amp; Examination Security</span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-content-primary leading-tight">
                    Real-time Examination Laboratory Proctoring (Lab 304)
                  </h3>
                  <p className="text-sm sm:text-base text-content-secondary leading-relaxed">
                    Designed specifically for universities and examination boards to monitor registered laboratory computers during high-stakes exams. Detects cheating attempts without invasive camera surveillance.
                  </p>

                  <div className="space-y-3 pt-2">
                    <div className="flex items-start space-x-3">
                      <CheckCircle2 className="w-5 h-5 text-status-success shrink-0 mt-0.5" />
                      <div>
                        <span className="text-sm font-bold text-content-primary">2D Interactive Seating Layout: </span>
                        <span className="text-sm text-content-secondary">30 registered workstations (PC-01 to PC-30) mapped to student roll numbers and live status.</span>
                      </div>
                    </div>

                    <div className="flex items-start space-x-3">
                      <CheckCircle2 className="w-5 h-5 text-status-success shrink-0 mt-0.5" />
                      <div>
                        <span className="text-sm font-bold text-content-primary">Hardware &amp; Software Telemetry: </span>
                        <span className="text-sm text-content-secondary">Unauthorized USB drive insertions, restricted AI portal visits (ChatGPT, Gemini), and suspicious background processes.</span>
                      </div>
                    </div>

                    <div className="flex items-start space-x-3">
                      <CheckCircle2 className="w-5 h-5 text-status-success shrink-0 mt-0.5" />
                      <div>
                        <span className="text-sm font-bold text-content-primary">Forensic Malpractice Audit: </span>
                        <span className="text-sm text-content-secondary">One-click examiner violation report export with university seal, timestamps, and admissible evidence logs.</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 flex items-center space-x-4">
                    <button
                      onClick={() => handleFastLogin('examiner@presidency.edu.in', 'academic')}
                      disabled={authLoading === 'academic'}
                      className="px-6 py-3 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-xl text-sm font-bold transition flex items-center space-x-2 shadow-sm"
                    >
                      {authLoading === 'academic' ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Authenticating Examiner...</span>
                        </>
                      ) : (
                        <>
                          <span>Try as Examiner (Lab 304)</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                    <span className="text-xs text-content-tertiary font-medium">Zero configuration required</span>
                  </div>
                </div>

                {/* Right Interactive Mockup representation */}
                <div className="lg:col-span-5 bg-white p-6 rounded-xl border border-border shadow-card space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-border">
                    <span className="text-sm font-bold text-content-primary">Lab 304 • Live Seating Grid</span>
                    <span className="text-xs font-bold text-status-success bg-status-successBg px-2.5 py-1 rounded-full border border-status-successBorder">
                      Active Exam: MCA-402
                    </span>
                  </div>

                  {/* Micro Seating Grid Mock */}
                  <div className="grid grid-cols-5 gap-2 py-2">
                    {[
                      { id: 'PC-01', status: 'normal' },
                      { id: 'PC-02', status: 'normal' },
                      { id: 'PC-03', status: 'normal' },
                      { id: 'PC-04', status: 'suspicious' },
                      { id: 'PC-05', status: 'normal' },
                      { id: 'PC-06', status: 'normal' },
                      { id: 'PC-07', status: 'normal' },
                      { id: 'PC-08', status: 'normal' },
                      { id: 'PC-09', status: 'normal' },
                      { id: 'PC-10', status: 'normal' },
                      { id: 'PC-11', status: 'normal' },
                      { id: 'PC-12', status: 'normal' },
                      { id: 'PC-13', status: 'normal' },
                      { id: 'PC-14', status: 'incident' },
                      { id: 'PC-15', status: 'normal' },
                    ].map(pc => (
                      <div
                        key={pc.id}
                        className={`p-2.5 rounded-lg text-center border text-xs font-mono transition ${
                          pc.status === 'incident'
                            ? 'bg-status-criticalBg border-status-critical text-status-critical font-bold animate-pulse'
                            : pc.status === 'suspicious'
                            ? 'bg-status-warningBg border-status-warning text-status-warning font-semibold'
                            : 'bg-surface-subtle border-border text-content-primary font-medium'
                        }`}
                      >
                        <div>{pc.id}</div>
                        <div className="text-[9px] text-content-tertiary capitalize mt-0.5">{pc.status}</div>
                      </div>
                    ))}
                  </div>

                  <div className="p-3 bg-status-criticalBg border border-status-criticalBorder rounded-xl text-xs space-y-1">
                    <div className="flex items-center space-x-2 text-status-critical font-bold text-xs">
                      <AlertTriangle className="w-4 h-4" />
                      <span>Security Incident on PC-14</span>
                    </div>
                    <p className="text-xs text-content-secondary leading-relaxed">
                      Aarav Sharma (2024MCA014) attempted restricted domain access: <code className="text-status-critical font-mono font-bold">chatgpt.com</code>
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'business' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-5">
                  <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-brand-50 border border-brand-200 text-brand-primary text-xs font-bold">
                    <Briefcase className="w-4 h-4" />
                    <span>Business Guardian • SME Risk &amp; Loss Prevention</span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-content-primary leading-tight">
                    Plain-English Security for Non-IT Business Owners
                  </h3>
                  <p className="text-sm sm:text-base text-content-secondary leading-relaxed">
                    Small and medium enterprises rarely have dedicated 24/7 SOC teams. Business Guardian translates arcane cybersecurity alerts into simple, actionable English with clear financial impact estimates.
                  </p>

                  <div className="space-y-3 pt-2">
                    <div className="flex items-start space-x-3">
                      <CheckCircle2 className="w-5 h-5 text-status-success shrink-0 mt-0.5" />
                      <div>
                        <span className="text-sm font-bold text-content-primary">4-State Security Condition: </span>
                        <span className="text-sm text-content-secondary">Instant clarity: Protected, Attention Required, Critical Issue, or Monitoring Unavailable.</span>
                      </div>
                    </div>

                    <div className="flex items-start space-x-3">
                      <CheckCircle2 className="w-5 h-5 text-status-success shrink-0 mt-0.5" />
                      <div>
                        <span className="text-sm font-bold text-content-primary">The 6 Core Answers: </span>
                        <span className="text-sm text-content-secondary">Every alert answers: What happened, which device, urgency, plain-language translation, recommended next step, and potential financial loss.</span>
                      </div>
                    </div>

                    <div className="flex items-start space-x-3">
                      <CheckCircle2 className="w-5 h-5 text-status-success shrink-0 mt-0.5" />
                      <div>
                        <span className="text-sm font-bold text-content-primary">Boardroom PDF Reports: </span>
                        <span className="text-sm text-content-secondary">One-click executive security posture summary ready for board meetings, insurers, and auditors.</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 flex items-center space-x-4">
                    <button
                      onClick={() => handleFastLogin('business@cybermind.com', 'business')}
                      disabled={authLoading === 'business'}
                      className="px-6 py-3 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-xl text-sm font-bold transition flex items-center space-x-2 shadow-sm"
                    >
                      {authLoading === 'business' ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Authenticating Executive...</span>
                        </>
                      ) : (
                        <>
                          <span>Try as Business Owner</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                    <span className="text-xs text-content-tertiary font-medium">Zero technical knowledge needed</span>
                  </div>
                </div>

                {/* Right Interactive Mockup representation */}
                <div className="lg:col-span-5 bg-white p-6 rounded-xl border border-border shadow-card space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-border">
                    <span className="text-sm font-bold text-content-primary">Overall Security Health</span>
                    <span className="text-xs font-bold text-status-warning bg-status-warningBg px-2.5 py-1 rounded-full border border-status-warningBorder">
                      Attention Required
                    </span>
                  </div>

                  <div className="p-4 bg-surface-subtle border border-border rounded-xl space-y-2.5">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold uppercase bg-status-warningBg text-status-warning px-2 py-0.5 rounded">
                        Urgent Alert
                      </span>
                      <span className="text-sm font-bold text-content-primary">Multiple Failed Logins</span>
                    </div>
                    <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
                      "Someone attempted to guess passwords for your accounting portal 14 times from an unknown overseas location."
                    </p>
                    <div className="pt-1 flex items-center justify-between text-xs font-medium">
                      <span className="text-content-tertiary">Estimated Impact: &lt; $5,000</span>
                      <span className="text-brand-primary font-bold">1 Action Required &rarr;</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-center">
                    <div className="p-3 bg-surface-subtle rounded-xl border border-border">
                      <div className="text-xl font-bold text-content-primary">12 / 14</div>
                      <div className="text-xs text-content-secondary font-medium mt-0.5">Devices Protected</div>
                    </div>
                    <div className="p-3 bg-surface-subtle rounded-xl border border-border">
                      <div className="text-xl font-bold text-status-success">100%</div>
                      <div className="text-xs text-content-secondary font-medium mt-0.5">Backups Verified</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'it' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-5">
                  <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-brand-50 border border-brand-200 text-brand-primary text-xs font-bold">
                    <Layers className="w-4 h-4" />
                    <span>Enterprise IT Operations Console • Advanced SOC &amp; SIEM</span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-content-primary leading-tight">
                    Full-Spectrum SIEM, Telemetry &amp; MITRE ATT&amp;CK Mapping
                  </h3>
                  <p className="text-sm sm:text-base text-content-secondary leading-relaxed">
                    Built for senior cybersecurity analysts, Tier-2/Tier-3 SOC engineers, and system administrators. Ingests high-volume network flows, endpoint process trees, and authentication events with real-time risk scoring.
                  </p>

                  <div className="space-y-3 pt-2">
                    <div className="flex items-start space-x-3">
                      <CheckCircle2 className="w-5 h-5 text-status-success shrink-0 mt-0.5" />
                      <div>
                        <span className="text-sm font-bold text-content-primary">High-Density Telemetry Stream: </span>
                        <span className="text-sm text-content-secondary">Network flows, auth logs, process hash executions, and threat intelligence feeds.</span>
                      </div>
                    </div>

                    <div className="flex items-start space-x-3">
                      <CheckCircle2 className="w-5 h-5 text-status-success shrink-0 mt-0.5" />
                      <div>
                        <span className="text-sm font-bold text-content-primary">MITRE ATT&amp;CK Matrix Alignment: </span>
                        <span className="text-sm text-content-secondary">Automatic mapping to adversary tactics: Initial Access, Persistence, Defense Evasion, and Exfiltration.</span>
                      </div>
                    </div>

                    <div className="flex items-start space-x-3">
                      <CheckCircle2 className="w-5 h-5 text-status-success shrink-0 mt-0.5" />
                      <div>
                        <span className="text-sm font-bold text-content-primary">SOAR Automated Playbooks: </span>
                        <span className="text-sm text-content-secondary">Host network isolation, firewall ACL rule synchronization, and cryptographic forensic evidence capture.</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 flex items-center space-x-4">
                    <button
                      onClick={() => handleFastLogin('admin@cybermind.com', 'it_operations')}
                      disabled={authLoading === 'it_operations'}
                      className="px-6 py-3 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-xl text-sm font-bold transition flex items-center space-x-2 shadow-sm"
                    >
                      {authLoading === 'it_operations' ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Authenticating SOC Lead...</span>
                        </>
                      ) : (
                        <>
                          <span>Try as IT SOC Analyst</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                    <span className="text-xs text-content-tertiary font-medium">Real-time telemetry feeds active</span>
                  </div>
                </div>

                {/* Right Interactive Mockup representation */}
                <div className="lg:col-span-5 bg-white p-6 rounded-xl border border-border shadow-card space-y-4 font-mono">
                  <div className="flex items-center justify-between pb-3 border-b border-border">
                    <span className="text-sm font-bold text-content-primary font-sans">SOC Live Incident Stream</span>
                    <span className="text-xs text-status-critical bg-status-criticalBg px-2.5 py-0.5 rounded-full border border-status-criticalBorder font-bold">
                      Severity: High
                    </span>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="p-3 bg-surface-subtle border border-border rounded-xl">
                      <div className="text-content-primary font-bold text-xs sm:text-sm">CVE-2024-38077 SMBv3 Exploit</div>
                      <div className="text-xs text-content-secondary mt-1">Source: 198.51.100.44 &rarr; Target: 10.0.4.12:445</div>
                      <div className="text-[11px] text-brand-primary mt-1.5 font-sans font-semibold">MITRE: T1210 (Exploitation of Remote Services)</div>
                    </div>

                    <div className="p-3 bg-surface-subtle border border-border rounded-xl">
                      <div className="text-content-primary font-bold text-xs sm:text-sm">Brute-Force SSH Ingress</div>
                      <div className="text-xs text-content-secondary mt-1">Attempts: 45/min &bull; Anomaly Score: 0.89</div>
                      <div className="text-[11px] text-brand-primary mt-1.5 font-sans font-semibold">MITRE: T1110 (Brute Force)</div>
                    </div>
                  </div>

                  <div className="p-3 bg-brand-50 border border-brand-200 rounded-xl font-sans text-xs sm:text-sm text-brand-primary flex items-center justify-between font-bold">
                    <span>Posture Score: 84 / 100</span>
                    <span className="text-xs bg-brand-primary text-white px-2 py-0.5 rounded">Controlled Risk</span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'ptdl' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-5">
                  <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-brand-50 border border-brand-200 text-brand-primary text-xs font-bold">
                    <Network className="w-4 h-4" />
                    <span>CyberMind PTDL • Pre-Firewall Threat Detection Layer</span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-content-primary leading-tight">
                    AI Anomaly Detection Before Firewalls
                  </h3>
                  <p className="text-sm sm:text-base text-content-secondary leading-relaxed">
                    PTDL acts as an intelligent pre-filtering sentry positioned upstream from traditional stateful firewalls. It analyzes raw packet metadata and flow entropy using an 8-dimensional Scikit-Learn Isolation Forest model.
                  </p>

                  <div className="space-y-3 pt-2">
                    <div className="flex items-start space-x-3">
                      <CheckCircle2 className="w-5 h-5 text-status-success shrink-0 mt-0.5" />
                      <div>
                        <span className="text-sm font-bold text-content-primary">Passive SPAN &amp; Safe Inline Gateway: </span>
                        <span className="text-sm text-content-secondary">Supports non-intrusive SPAN/mirror tap and safe inline gateway with administrator fail-open safety.</span>
                      </div>
                    </div>

                    <div className="flex items-start space-x-3">
                      <CheckCircle2 className="w-5 h-5 text-status-success shrink-0 mt-0.5" />
                      <div>
                        <span className="text-sm font-bold text-content-primary">8-Dimensional ML Feature Pipeline: </span>
                        <span className="text-sm text-content-secondary">Flow rates, byte volume, SYN/RST ratios, port dispersion, and destination entropy analyzed in &lt;45ms.</span>
                      </div>
                    </div>

                    <div className="flex items-start space-x-3">
                      <CheckCircle2 className="w-5 h-5 text-status-success shrink-0 mt-0.5" />
                      <div>
                        <span className="text-sm font-bold text-content-primary">Dynamic Firewall Policy Push: </span>
                        <span className="text-sm text-content-secondary">Automated generation and dispatch of iptables/Cisco/Fortinet drop rules upon high-confidence anomalies.</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 flex items-center space-x-4">
                    <button
                      onClick={() => handleFastLogin('admin@cybermind.com', 'network_protection' as any)}
                      disabled={authLoading === 'it_operations'}
                      className="px-6 py-3 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-xl text-sm font-bold transition flex items-center space-x-2 shadow-sm"
                    >
                      <span>Explore PTDL Gateway Console</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <span className="text-xs text-content-tertiary font-medium">Includes attack simulation engine</span>
                  </div>
                </div>

                {/* Right Interactive Mockup representation */}
                <div className="lg:col-span-5 bg-white p-6 rounded-xl border border-border shadow-card space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-border">
                    <span className="text-sm font-bold text-content-primary">Network Pipeline Topology</span>
                    <span className="text-xs font-bold text-status-success bg-status-successBg px-2.5 py-0.5 rounded-full border border-status-successBorder font-mono">
                      PASSIVE SENSOR OK
                    </span>
                  </div>

                  {/* Flow chart diagram */}
                  <div className="space-y-2.5 py-1 text-xs sm:text-sm">
                    <div className="p-3 rounded-xl bg-surface-subtle border border-border flex items-center justify-between">
                      <span className="font-bold text-content-primary">1. Perimeter Ingress</span>
                      <span className="text-xs font-mono text-content-secondary">SPAN / Mirror Tap</span>
                    </div>

                    <div className="text-center text-content-tertiary text-xs font-mono">&darr; 8-Feature Normalized Vector &darr;</div>

                    <div className="p-3 rounded-xl bg-brand-50 border border-brand-200 flex items-center justify-between text-brand-primary font-bold">
                      <span>2. Isolation Forest ML Engine</span>
                      <span className="text-xs font-mono">Lat: 38ms</span>
                    </div>

                    <div className="text-center text-content-tertiary text-xs font-mono">&darr; Score &gt; 0.75 &darr;</div>

                    <div className="p-3 rounded-xl bg-surface-subtle border border-border flex items-center justify-between">
                      <span className="font-bold text-content-primary">3. Enterprise Firewall</span>
                      <span className="text-xs font-mono text-status-success font-bold">Rules Dispatched</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Complete Architecture & Telemetry Pipeline - Generous Spacing */}
      <section id="architecture" className="py-16 border-b border-border bg-surface-bg">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-xs font-bold text-brand-primary uppercase tracking-wider">
              System Architecture &amp; Data Flow
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-content-primary mt-1">
              End-to-End CyberMind Engineering
            </h2>
            <p className="text-sm sm:text-base text-content-secondary mt-2">
              How signals travel from physical laboratory terminals and internet ingress points to explainable AI anomaly detection and automated rapid containment.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 max-w-6xl mx-auto">
            <div className="bg-white p-6 rounded-2xl border border-border shadow-card space-y-3 relative hover:-translate-y-1 transition-all">
              <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-primary flex items-center justify-center font-extrabold text-sm shadow-2xs">
                1
              </div>
              <h4 className="text-base font-bold text-content-primary">Telemetry Ingress</h4>
              <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
                Collection from Lab 304 workstations, network SPAN taps, NetFlow records, DNS queries, and system event logs.
              </p>
              <div className="text-xs font-mono text-content-tertiary bg-surface-subtle p-2 rounded-lg font-medium">
                Workstations &bull; SPAN &bull; DNS
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-border shadow-card space-y-3 relative hover:-translate-y-1 transition-all">
              <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-primary flex items-center justify-center font-extrabold text-sm shadow-2xs">
                2
              </div>
              <h4 className="text-base font-bold text-content-primary">PTDL Pre-Filtering</h4>
              <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
                Pre-firewall inspection evaluates volume spikes, port scanning patterns, and protocol anomalies before reaching core systems.
              </p>
              <div className="text-xs font-mono text-content-tertiary bg-surface-subtle p-2 rounded-lg font-medium">
                Passive Sensor &bull; Inline Gate
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-border shadow-card space-y-3 relative hover:-translate-y-1 transition-all">
              <div className="w-10 h-10 rounded-xl bg-brand-primary text-white flex items-center justify-center font-extrabold text-sm shadow-md">
                3
              </div>
              <h4 className="text-base font-bold text-content-primary">Dual AI Engine</h4>
              <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
                Isolation Forest ML microservice computes multi-dimensional anomaly scores, complemented by MITRE ATT&amp;CK heuristic correlation.
              </p>
              <div className="text-xs font-mono text-brand-primary bg-brand-50 p-2 rounded-lg font-bold">
                Isolation Forest &bull; Heuristics
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-border shadow-card space-y-3 relative hover:-translate-y-1 transition-all">
              <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-primary flex items-center justify-center font-extrabold text-sm shadow-2xs">
                4
              </div>
              <h4 className="text-base font-bold text-content-primary">Contextual Delivery</h4>
              <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
                Alerts routed to the appropriate dashboard: Examiner seating map, Business risk summary, or SOC SIEM cockpit.
              </p>
              <div className="text-xs font-mono text-content-tertiary bg-surface-subtle p-2 rounded-lg font-medium">
                Academic &bull; Business &bull; SOC
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-border shadow-card space-y-3 relative hover:-translate-y-1 transition-all">
              <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-primary flex items-center justify-center font-extrabold text-sm shadow-2xs">
                5
              </div>
              <h4 className="text-base font-bold text-content-primary">Automated Response</h4>
              <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
                Workstation isolation, examiner desktop lockouts, firewall ACL dispatches, and tamper-evident audit evidence preservation.
              </p>
              <div className="text-xs font-mono text-content-tertiary bg-surface-subtle p-2 rounded-lg font-medium">
                Lockout &bull; SOAR &bull; Audit Trail
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AI Anomaly Pipeline & Technical Capabilities */}
      <section id="ai-engine" className="py-16 border-b border-border bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <span className="text-xs font-bold text-brand-primary uppercase tracking-wider">
                Explainable Machine Learning
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-content-primary">
                Scikit-Learn Isolation Forest Anomaly Pipeline
              </h2>
              <p className="text-sm sm:text-base text-content-secondary leading-relaxed">
                Rather than treating security as an unexplainable black box, CyberMind standardizes 8 continuous telemetry metrics into an anomaly decision score ($s \in [0, 1]$) with quantified feature contribution.
              </p>

              <div className="space-y-3.5 pt-2">
                <div className="p-4 bg-surface-subtle rounded-xl border border-border">
                  <div className="flex items-center justify-between text-sm font-bold text-content-primary mb-1">
                    <span>1. Packet &amp; Byte Velocity:</span>
                    <span className="text-brand-primary font-mono text-xs">pps, bps</span>
                  </div>
                  <p className="text-xs sm:text-sm text-content-secondary">
                    Captures high-volume volumetric flooding (DDoS/SYN flood) by tracking deviation from rolling 5-minute EWMA baseline.
                  </p>
                </div>

                <div className="p-4 bg-surface-subtle rounded-xl border border-border">
                  <div className="flex items-center justify-between text-sm font-bold text-content-primary mb-1">
                    <span>2. TCP Flag Asymmetry:</span>
                    <span className="text-brand-primary font-mono text-xs">syn_ratio, rst_ratio</span>
                  </div>
                  <p className="text-xs sm:text-sm text-content-secondary">
                    Identifies port scanning sweeps and half-open connection spamming where SYN requests overwhelmingly outpace ACK completions.
                  </p>
                </div>

                <div className="p-4 bg-surface-subtle rounded-xl border border-border">
                  <div className="flex items-center justify-between text-sm font-bold text-content-primary mb-1">
                    <span>3. Shannon Destination Entropy:</span>
                    <span className="text-brand-primary font-mono text-xs">entropy_dst_ip</span>
                  </div>
                  <p className="text-xs sm:text-sm text-content-secondary">
                    Measures dispersion of destination IP addresses to catch automated reconnaissance and lateral network worm propagation.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 bg-surface-subtle p-8 rounded-2xl border border-border shadow-card space-y-5">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <span className="text-sm font-bold text-content-primary">Anomaly Decision Boundary Benchmark</span>
                <span className="text-xs font-mono text-brand-primary bg-brand-50 px-2.5 py-1 rounded-full border border-brand-200 font-bold">
                  Model: IF-v2.1
                </span>
              </div>

              <div className="space-y-4 text-xs sm:text-sm">
                <div>
                  <div className="flex justify-between text-xs mb-1.5 font-semibold">
                    <span className="text-content-secondary">Baseline Clean Telemetry (Score &lt; 0.40)</span>
                    <span className="text-status-success font-bold">Normal (99.2% confidence)</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2.5">
                    <div className="bg-status-success h-2.5 rounded-full" style={{ width: '28%' }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1.5 font-semibold">
                    <span className="text-content-secondary">Suspicious Activity / Recon (0.40 - 0.70)</span>
                    <span className="text-status-warning font-bold">Triage Required</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2.5">
                    <div className="bg-status-warning h-2.5 rounded-full" style={{ width: '62%' }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1.5 font-semibold">
                    <span className="text-content-secondary">Critical Threat / Confirmed Malpractice (&gt; 0.70)</span>
                    <span className="text-status-critical font-bold">Immediate Containment</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2.5">
                    <div className="bg-status-critical h-2.5 rounded-full" style={{ width: '88%' }} />
                  </div>
                </div>
              </div>

              <div className="p-4 bg-white border border-border rounded-xl text-xs sm:text-sm space-y-1.5">
                <div className="font-bold text-content-primary">Zero Black-Box Guarantee</div>
                <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
                  Every anomaly generated by CyberMind includes explicit feature contribution weights (e.g. "Packet rate contributed +42%, SYN ratio contributed +31%"), ensuring complete legal auditability.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Research Paper & Capstone Credentials */}
      <section id="capstone" className="py-16 border-b border-border bg-surface-bg">
        <div className="max-w-7xl mx-auto px-6">
          <div className="bg-white border border-border rounded-2xl p-8 sm:p-10 max-w-5xl mx-auto shadow-card">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border-b border-border pb-6">
              <div>
                <div className="flex items-center space-x-2">
                  <Award className="w-6 h-6 text-brand-primary" />
                  <span className="text-xs font-bold text-brand-primary uppercase tracking-wider">
                    Academic Research &amp; Capstone
                  </span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-content-primary mt-1">
                  Presidency University MCA Capstone Project
                </h3>
                <p className="text-sm text-content-secondary mt-1">
                  School of Computer Science &amp; Information Science • Master of Computer Applications
                </p>
              </div>

              <button
                onClick={() => setShowResearchModal(true)}
                className="flex items-center space-x-2 px-5 py-2.5 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition shrink-0"
              >
                <BookOpen className="w-4 h-4" />
                <span>View Complete Research Report</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
              <div className="space-y-2">
                <h5 className="text-xs sm:text-sm font-bold text-content-primary">Research Paper Title</h5>
                <p className="text-xs sm:text-sm text-content-secondary leading-relaxed italic">
                  "A Multi-Tiered Intelligent Threat Detection and Incident Response Architecture for Heterogeneous Institutional Environments"
                </p>
              </div>

              <div className="space-y-2">
                <h5 className="text-xs sm:text-sm font-bold text-content-primary">Empirical Validation</h5>
                <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
                  Validated against 100,000 synthetic and empirical network telemetry flows, achieving 98.4% detection accuracy and 0.8% false positive rate.
                </p>
              </div>

              <div className="space-y-2">
                <h5 className="text-xs sm:text-sm font-bold text-content-primary">Key Contributions</h5>
                <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
                  Novel Pre-Firewall Threat Detection Layer (PTDL), non-intrusive 2D examination proctoring, and plain-language executive translation.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Demos / 1-Click Evaluation Section - Comfortable Cards */}
      <section id="demo" className="py-16 border-b border-border bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <span className="text-xs font-bold text-brand-primary uppercase tracking-wider">
              Instant Hands-On Evaluation
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-content-primary mt-1">
              Test Drive CyberMind with One Click
            </h2>
            <p className="text-sm sm:text-base text-content-secondary mt-2">
              Select any pre-configured role below to experience the platform in live demonstration mode without typing credentials.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {/* Card 1: Academic Guardian */}
            <div className="bg-surface-subtle border border-border hover:border-brand-primary/40 rounded-2xl p-7 shadow-xs hover:shadow-card flex flex-col justify-between transition-all">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center font-bold shadow-2xs">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-content-primary">Examiner Persona</h4>
                  <p className="text-xs font-bold text-brand-primary mt-0.5">Academic Guardian Module</p>
                </div>
                <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
                  Manage Computer Lab 304, monitor 30 student workstations, review live examination incidents, and export certified malpractice reports.
                </p>
                <div className="p-2.5 bg-white rounded-xl border border-border text-xs font-mono text-content-secondary">
                  User: <span className="text-content-primary font-bold">examiner@presidency.edu.in</span>
                </div>
              </div>

              <div className="pt-6">
                <button
                  onClick={() => handleFastLogin('examiner@presidency.edu.in', 'academic')}
                  disabled={authLoading === 'academic'}
                  className="w-full py-3 px-4 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center space-x-2 shadow-xs"
                >
                  {authLoading === 'academic' ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Logging in...</span>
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

            {/* Card 2: Business Guardian */}
            <div className="bg-surface-subtle border border-border hover:border-brand-primary/40 rounded-2xl p-7 shadow-xs hover:shadow-card flex flex-col justify-between transition-all">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-xl bg-status-successBg text-status-success flex items-center justify-center font-bold shadow-2xs">
                  <Briefcase className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-content-primary">Business Owner Persona</h4>
                  <p className="text-xs font-bold text-status-success mt-0.5">Business Guardian Module</p>
                </div>
                <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
                  Review simple English security alerts, view the 4-state overall company posture, inspect financial risk, and print executive summaries.
                </p>
                <div className="p-2.5 bg-white rounded-xl border border-border text-xs font-mono text-content-secondary">
                  User: <span className="text-content-primary font-bold">business@cybermind.com</span>
                </div>
              </div>

              <div className="pt-6">
                <button
                  onClick={() => handleFastLogin('business@cybermind.com', 'business')}
                  disabled={authLoading === 'business'}
                  className="w-full py-3 px-4 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center space-x-2 shadow-xs"
                >
                  {authLoading === 'business' ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Logging in...</span>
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

            {/* Card 3: IT SOC Analyst */}
            <div className="bg-surface-subtle border border-border hover:border-brand-primary/40 rounded-2xl p-7 shadow-xs hover:shadow-card flex flex-col justify-between transition-all">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-xl bg-brand-50 text-brand-accent flex items-center justify-center font-bold shadow-2xs">
                  <Layers className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-content-primary">SOC Lead Persona</h4>
                  <p className="text-xs font-bold text-brand-primary mt-0.5">Enterprise IT &amp; PTDL Console</p>
                </div>
                <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
                  Triage high-velocity network flows, analyze MITRE ATT&amp;CK tactics, inspect PTDL pre-firewall telemetry, and simulate attack traffic.
                </p>
                <div className="p-2.5 bg-white rounded-xl border border-border text-xs font-mono text-content-secondary">
                  User: <span className="text-content-primary font-bold">admin@cybermind.com</span>
                </div>
              </div>

              <div className="pt-6">
                <button
                  onClick={() => handleFastLogin('admin@cybermind.com', 'it_operations')}
                  disabled={authLoading === 'it_operations'}
                  className="w-full py-3 px-4 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center space-x-2 shadow-xs"
                >
                  {authLoading === 'it_operations' ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Logging in...</span>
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
      <footer className="bg-white border-t border-border py-12 text-xs sm:text-sm text-content-secondary">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center space-x-3.5">
            <div className="w-9 h-9 rounded-xl bg-brand-primary text-white flex items-center justify-center shadow-xs">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-base text-content-primary">CyberMind Enterprise</span>
              <p className="text-xs text-content-tertiary">
                Presidency University MCA Capstone Project &bull; Intelligent Threat Defense
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-8 text-xs sm:text-sm font-semibold">
            <button onClick={() => setShowResearchModal(true)} className="hover:text-brand-primary transition">
              Research Paper
            </button>
            <a href="#architecture" className="hover:text-brand-primary transition">
              Architecture
            </a>
            <a href="#environments" className="hover:text-brand-primary transition">
              Environments
            </a>
            <div className="flex items-center space-x-2 text-status-success font-bold">
              <span className="w-2 h-2 rounded-full bg-status-success animate-pulse" />
              <span>All Systems Operational</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Research Paper & Technical Architecture Modal */}
      {showResearchModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-border shadow-2xl max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-6 border-b border-border flex items-center justify-between bg-surface-subtle">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-xl bg-brand-50 text-brand-primary shadow-xs">
                  <BookOpen className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-content-primary">
                    CyberMind Research Paper &amp; Technical Architecture Summary
                  </h3>
                  <p className="text-xs sm:text-sm text-content-secondary">
                    Presidency University Master of Computer Applications (MCA) Final Capstone
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowResearchModal(false)}
                className="p-1.5 rounded-lg text-content-tertiary hover:text-content-primary hover:bg-white border border-transparent hover:border-border transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 sm:p-8 overflow-y-auto space-y-6 text-xs sm:text-sm text-content-secondary leading-relaxed">
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-brand-primary bg-brand-50 px-2.5 py-1 rounded-full border border-brand-200">
                  Abstract
                </span>
                <p className="text-xs sm:text-sm text-content-primary font-medium leading-relaxed">
                  Modern institutional cyber-defense environments face divergent operational constraints: educational laboratories require lightweight, cheat-proof examination monitoring; small business executives need non-technical, loss-prevention insights; and IT security teams need high-throughput SIEM event correlation. CyberMind resolves this fragmentation through a unified, multi-tiered architecture featuring an explainable Pre-Firewall Threat Detection Layer (PTDL) powered by Scikit-Learn Isolation Forest anomaly evaluation.
                </p>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs sm:text-sm font-bold text-content-primary uppercase tracking-wide border-b border-border pb-1">
                  1. Pre-Firewall Threat Detection Layer (PTDL) Specification
                </h4>
                <p>
                  PTDL operates upstream of stateful perimeter firewalls in two distinct modes:
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    <strong>Passive Monitoring Mode:</strong> Connects to SPAN/mirror ports to analyze NetFlow and DNS queries without in-line latency or risk of packet disruption.
                  </li>
                  <li>
                    <strong>Inline Gateway Mode:</strong> Inspects incoming and outgoing packet headers with strict administrator-controlled fail-open safety policies, preventing accidental network disconnection.
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs sm:text-sm font-bold text-content-primary uppercase tracking-wide border-b border-border pb-1">
                  2. 8-Dimensional Feature Pipeline
                </h4>
                <div className="grid grid-cols-2 gap-2.5 font-mono text-xs">
                  <div className="p-2.5 bg-surface-subtle rounded-lg border border-border">
                    <span className="font-bold text-content-primary">packet_rate_norm</span>: Packet arrival velocity
                  </div>
                  <div className="p-2.5 bg-surface-subtle rounded-lg border border-border">
                    <span className="font-bold text-content-primary">byte_rate_norm</span>: Megabytes throughput
                  </div>
                  <div className="p-2.5 bg-surface-subtle rounded-lg border border-border">
                    <span className="font-bold text-content-primary">syn_ratio</span>: TCP SYN flag dominance
                  </div>
                  <div className="p-2.5 bg-surface-subtle rounded-lg border border-border">
                    <span className="font-bold text-content-primary">rst_ratio</span>: TCP RST connection aborts
                  </div>
                  <div className="p-2.5 bg-surface-subtle rounded-lg border border-border">
                    <span className="font-bold text-content-primary">dst_port_dispersion</span>: Port scan breadth
                  </div>
                  <div className="p-2.5 bg-surface-subtle rounded-lg border border-border">
                    <span className="font-bold text-content-primary">entropy_dst_ip</span>: Address randomness
                  </div>
                  <div className="p-2.5 bg-surface-subtle rounded-lg border border-border">
                    <span className="font-bold text-content-primary">failed_auth_rate</span>: Credential brute force
                  </div>
                  <div className="p-2.5 bg-surface-subtle rounded-lg border border-border">
                    <span className="font-bold text-content-primary">flow_duration_norm</span>: Flow lifetime
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs sm:text-sm font-bold text-content-primary uppercase tracking-wide border-b border-border pb-1">
                  3. Experimental Results &amp; Performance Benchmarks
                </h4>
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div className="p-4 bg-surface-subtle rounded-xl border border-border">
                    <div className="text-2xl font-bold text-content-primary">98.4%</div>
                    <div className="text-xs text-content-secondary mt-0.5 font-medium">Detection Accuracy</div>
                  </div>
                  <div className="p-4 bg-surface-subtle rounded-xl border border-border">
                    <div className="text-2xl font-bold text-status-success">0.8%</div>
                    <div className="text-xs text-content-secondary mt-0.5 font-medium">False Positive Rate</div>
                  </div>
                  <div className="p-4 bg-surface-subtle rounded-xl border border-border">
                    <div className="text-2xl font-bold text-brand-primary">&lt; 45ms</div>
                    <div className="text-xs text-content-secondary mt-0.5 font-medium">AI Inference Latency</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-5 border-t border-border bg-surface-subtle flex items-center justify-between">
              <span className="text-xs text-content-tertiary">
                Full report generated at <code className="font-mono font-bold">cybermind_research_paper_complete_report.md</code>
              </span>
              <button
                onClick={() => setShowResearchModal(false)}
                className="px-5 py-2 bg-brand-primary text-white rounded-xl text-xs sm:text-sm font-bold hover:bg-brand-primary/90 transition shadow-xs"
              >
                Close Summary
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
