import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Shield,
  Lock,
  Mail,
  ArrowRight,
  ArrowLeft,
  GraduationCap,
  Briefcase,
  Layers,
  AlertCircle,
  UserPlus,
  User,
  CheckCircle2,
  KeyRound
} from 'lucide-react';

interface LoginPageProps {
  onBackToLanding?: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onBackToLanding }) => {
  const { login, register } = useAuth();

  // Mode: 'login' | 'register'
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Register form state
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regRole, setRegRole] = useState('Examiner');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  // Student specific optional fields
  const [studentRoll, setStudentRoll] = useState('');
  const [studentDept, setStudentDept] = useState('Computer Applications');
  const [studentSem, setStudentSem] = useState(4);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Handle Login submission
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please provide both email and password.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await login({ email, password });
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Registration submission
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (!regFullName.trim() || !regEmail.trim() || !regPassword) {
      setError('Full Name, Email, and Password are required.');
      return;
    }

    if (regPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);
      await register({
        fullName: regFullName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        roleName: regRole,
        department: regRole === 'Student' ? studentDept : undefined,
        rollNumber: regRole === 'Student' ? studentRoll : undefined,
        semester: regRole === 'Student' ? studentSem : undefined,
      });
    } catch (err: any) {
      setError(err.message || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (roleEmail: string) => {
    setMode('login');
    setEmail(roleEmail);
    setPassword('Password@123');
    try {
      setLoading(true);
      setError(null);
      await login({ email: roleEmail, password: 'Password@123' });
    } catch (err: any) {
      setError(err.message || 'Quick login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-bg flex items-center justify-center p-6 font-sans text-content-primary">
      <div className="max-w-lg w-full space-y-6">
        {/* Back to Platform Overview / First Page */}
        {onBackToLanding && (
          <div className="flex justify-start">
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-white border border-border text-xs sm:text-sm font-bold text-content-secondary hover:text-brand-primary hover:border-brand-primary/40 shadow-xs transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Platform Overview / Home</span>
            </button>
          </div>
        )}

        {/* Brand Banner */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-brand-primary text-white flex items-center justify-center shadow-md mx-auto mb-2">
            <Shield className="w-7 h-7" />
          </div>
          <h1 className="text-3xl font-black tracking-tight text-content-primary">
            CyberMind
          </h1>
          <p className="text-sm text-content-secondary max-w-md mx-auto font-medium">
            Intelligent Threat Detection, Monitoring &amp; Prevention Platform
          </p>
        </div>

        {/* Content Card */}
        <div className="bg-white p-8 rounded-2xl border border-border shadow-card space-y-6">
          {/* Mode Switcher Tabs */}
          <div className="flex bg-surface-subtle p-1 rounded-xl border border-border">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setSuccessMessage(null);
              }}
              className={`flex-1 py-2 text-xs sm:text-sm font-bold rounded-lg transition flex items-center justify-center space-x-2 ${
                mode === 'login'
                  ? 'bg-white text-brand-primary shadow-xs'
                  : 'text-content-secondary hover:text-content-primary'
              }`}
            >
              <KeyRound className="w-4 h-4" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
                setSuccessMessage(null);
              }}
              className={`flex-1 py-2 text-xs sm:text-sm font-bold rounded-lg transition flex items-center justify-center space-x-2 ${
                mode === 'register'
                  ? 'bg-white text-brand-primary shadow-xs'
                  : 'text-content-secondary hover:text-content-primary'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              <span>Register Account</span>
            </button>
          </div>

          <div className="border-b border-border pb-3">
            <h2 className="text-xs sm:text-sm font-bold text-content-primary uppercase tracking-wider">
              {mode === 'login' ? 'Authentication Portal' : 'Create Organization Identity'}
            </h2>
            <p className="text-xs text-content-secondary mt-0.5">
              {mode === 'login'
                ? 'Sign in to access your assigned security console'
                : 'Register your account to access Academic, Business, or IT Operations'}
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-status-critical/10 border border-status-critical/20 text-status-critical text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3 rounded-lg bg-status-success/10 border border-status-success/20 text-status-success text-xs flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* LOGIN FORM */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs sm:text-sm">
              <div>
                <label className="text-xs sm:text-sm font-bold text-content-secondary block mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="w-5 h-5 text-content-tertiary absolute left-3.5 top-3" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="examiner@cybermind.local, business@cybermind.com"
                    className="w-full bg-white border border-border rounded-xl pl-11 pr-4 py-3 text-sm text-content-primary placeholder-content-tertiary focus:outline-none focus:border-brand-primary transition"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs sm:text-sm font-bold text-content-secondary">Password</label>
                  <span className="text-xs font-mono text-content-tertiary font-medium">Demo: Password@123</span>
                </div>
                <div className="relative">
                  <Lock className="w-5 h-5 text-content-tertiary absolute left-3.5 top-3" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password@123"
                    className="w-full bg-white border border-border rounded-xl pl-11 pr-4 py-3 text-sm text-content-primary placeholder-content-tertiary focus:outline-none focus:border-brand-primary transition"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-5 rounded-xl bg-brand-primary hover:bg-brand-primary/90 text-white text-sm font-bold transition shadow-md flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {loading ? (
                  <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Sign In to Console</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* REGISTRATION FORM */}
          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="text-xs font-medium text-content-secondary block mb-1">Full Legal Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-content-tertiary absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    placeholder="Dr. S. Mukherjee / John Doe"
                    className="w-full bg-white border border-border rounded-lg pl-9 pr-3 py-2 text-xs text-content-primary placeholder-content-tertiary focus:outline-none focus:border-brand-primary transition"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-content-secondary block mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-content-tertiary absolute left-3 top-2.5" />
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="user@presidencyuniversity.in"
                    className="w-full bg-white border border-border rounded-lg pl-9 pr-3 py-2 text-xs text-content-primary placeholder-content-tertiary focus:outline-none focus:border-brand-primary transition"
                    required
                  />
                </div>
              </div>

              {/* Security Role Selector */}
              <div>
                <label className="text-xs font-medium text-content-secondary block mb-1">Assigned Security Role</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'Examiner', label: 'Examiner / Faculty', icon: GraduationCap },
                    { id: 'Business Owner', label: 'Business Owner', icon: Briefcase },
                    { id: 'IT Administrator', label: 'IT SOC Admin', icon: Layers },
                    { id: 'Student', label: 'Student / Candidate', icon: User }
                  ].map((r) => {
                    const Icon = r.icon;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setRegRole(r.id)}
                        className={`p-2 rounded-lg border text-left flex items-center space-x-2 transition ${
                          regRole === r.id
                            ? 'bg-brand-primary/10 border-brand-primary text-brand-primary font-medium'
                            : 'bg-white border-border text-content-secondary hover:bg-surface-subtle'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-[11px] truncate">{r.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Student specific fields */}
              {regRole === 'Student' && (
                <div className="p-3 bg-surface-subtle rounded-lg border border-border space-y-2.5">
                  <div>
                    <label className="text-[11px] font-medium text-content-secondary block mb-1">Roll / Candidate Number</label>
                    <input
                      type="text"
                      value={studentRoll}
                      onChange={(e) => setStudentRoll(e.target.value)}
                      placeholder="e.g. 23MCA14"
                      className="w-full bg-white border border-border rounded-md px-2.5 py-1.5 text-xs text-content-primary font-mono focus:outline-none focus:border-brand-primary"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-content-secondary block mb-1">Academic Department</label>
                    <input
                      type="text"
                      value={studentDept}
                      onChange={(e) => setStudentDept(e.target.value)}
                      placeholder="School of Computer Science"
                      className="w-full bg-white border border-border rounded-md px-2.5 py-1.5 text-xs text-content-primary focus:outline-none focus:border-brand-primary"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-medium text-content-secondary block mb-1">Password</label>
                  <input
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-white border border-border rounded-lg px-3 py-2 text-xs text-content-primary focus:outline-none focus:border-brand-primary transition"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-content-secondary block mb-1">Confirm Password</label>
                  <input
                    type="password"
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-white border border-border rounded-lg px-3 py-2 text-xs text-content-primary focus:outline-none focus:border-brand-primary transition"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-lg bg-brand-primary hover:bg-brand-primary/90 text-white text-xs font-medium transition shadow-xs flex items-center justify-center space-x-2 disabled:opacity-50 mt-2"
              >
                {loading ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Create Enterprise Account</span>
                  </>
                )}
              </button>
            </form>
          )}

          {/* QUICK DEMO LOGINS */}
          <div className="pt-5 border-t border-border space-y-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-content-tertiary block text-center">
              Quick 1-Click Evaluation Accounts
            </span>
            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => handleQuickLogin('examiner@cybermind.com')}
                className="p-3 rounded-xl bg-surface-subtle hover:bg-white border border-border hover:border-brand-primary/40 text-center transition group shadow-2xs"
                title="Academic Guardian: examiner@cybermind.com"
              >
                <GraduationCap className="w-5 h-5 text-brand-primary mx-auto mb-1.5 group-hover:scale-110 transition-transform" />
                <span className="text-xs font-bold text-content-primary block">Examiner</span>
                <span className="text-[11px] text-content-tertiary block font-medium">Academic</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('business@cybermind.com')}
                className="p-3 rounded-xl bg-surface-subtle hover:bg-white border border-border hover:border-brand-primary/40 text-center transition group shadow-2xs"
                title="Business Guardian: business@cybermind.com"
              >
                <Briefcase className="w-5 h-5 text-brand-primary mx-auto mb-1.5 group-hover:scale-110 transition-transform" />
                <span className="text-xs font-bold text-content-primary block">Executive</span>
                <span className="text-[11px] text-content-tertiary block font-medium">Business</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('it.admin@cybermind.local')}
                className="p-3 rounded-xl bg-surface-subtle hover:bg-white border border-border hover:border-brand-primary/40 text-center transition group shadow-2xs"
                title="Enterprise SOC: it.admin@cybermind.local"
              >
                <Layers className="w-5 h-5 text-brand-primary mx-auto mb-1.5 group-hover:scale-110 transition-transform" />
                <span className="text-xs font-bold text-content-primary block">IT SOC Lead</span>
                <span className="text-[11px] text-content-tertiary block font-medium">Operations</span>
              </button>
            </div>
            <div className="text-center text-xs text-content-tertiary pt-1 font-medium">
              Demo Credentials: <span className="font-mono font-bold text-content-primary">Password@123</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-xs text-content-tertiary font-medium">
          CyberMind Enterprise v2.4 • Presidency University MCA Capstone Project
        </div>
      </div>
    </div>
  );
};
