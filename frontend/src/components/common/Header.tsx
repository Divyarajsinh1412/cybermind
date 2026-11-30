import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Search,
  Volume2,
  VolumeX,
  LogOut,
  Clock,
  GraduationCap,
  Briefcase,
  Layers,
  Bell,
  Building2,
  ChevronDown,
  UserCheck,
  Info,
  BookOpen
} from 'lucide-react';
import { NotificationPopover, NotificationItem } from './NotificationPopover';

interface HeaderProps {
  onOpenNotifications?: () => void;
  onOpenAuditReport?: () => void;
  onTriggerDemo?: () => void;
  onSearch?: (term: string) => void;
  onOpenPlatformGuide?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenAuditReport,
  onTriggerDemo,
  onSearch,
  onOpenPlatformGuide
}) => {
  const { user, logout, activeEnv, setActiveEnv, realtimeAlert } = useAuth();
  const [timeStr, setTimeStr] = useState<string>('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const popoverRef = useRef<HTMLDivElement>(null);

  // Enterprise Security Notifications state
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 'notif-1',
      title: 'Restricted AI Access Attempt',
      message: 'Restricted website access attempted on PC-14 during active examination.',
      severity: 'Critical',
      timestamp: '2 min ago',
      read: false,
      systemId: 'PC-14',
      studentName: 'Aarav Sharma'
    },
    {
      id: 'notif-2',
      title: 'High Process Anomaly',
      message: 'Unusual background script execution detected on PC-08.',
      severity: 'High',
      timestamp: '8 min ago',
      read: false,
      systemId: 'PC-08',
      studentName: 'Priya Patel'
    },
    {
      id: 'notif-3',
      title: 'Examination Lab Synchronized',
      message: '30 workstations connected and reporting telemetry in MCA Lab 304.',
      severity: 'Informational',
      timestamp: '25 min ago',
      read: true
    }
  ]);

  // Live Clock updater
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString('en-US', {
          hour12: false,
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Listen to incoming WebSocket alerts and append to notifications
  useEffect(() => {
    if (realtimeAlert) {
      const newNotif: NotificationItem = {
        id: `notif-${Date.now()}`,
        title: realtimeAlert.incident?.title || realtimeAlert.alert?.alert_title || 'Security Event Detected',
        message: realtimeAlert.alert?.alert_message || realtimeAlert.incident?.plain_english_summary || 'Anomalous telemetry received.',
        severity: (realtimeAlert.incident?.severity as any) || 'High',
        timestamp: 'Just now',
        read: false,
        systemId: realtimeAlert.alert?.system_id || realtimeAlert.incident?.system_id,
        studentName: realtimeAlert.alert?.student_name,
        incidentId: realtimeAlert.incident?.id
      };
      setNotifications(prev => [newNotif, ...prev]);
    }
  }, [realtimeAlert]);

  // Handle clicking outside to close popover
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleMarkAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const handleSelectNotification = (item: NotificationItem) => {
    setNotifications(prev =>
      prev.map(n => (n.id === item.id ? { ...n, read: true } : n))
    );
    setShowNotifications(false);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    if (onSearch) {
      onSearch(e.target.value);
    }
  };

  return (
    <header className="h-16 border-b border-border bg-white sticky top-0 z-40 px-6 flex items-center justify-between select-none shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
      {/* Left: Organization Context & Environment Switcher - Clean, Non-Wrapping Enterprise Layout */}
      <div className="flex items-center space-x-3 xl:space-x-4 shrink-0 min-w-0">
        {/* Dynamic Organization Badge with Multi-Tenant Context */}
        <div className="flex items-center space-x-3 pr-3.5 border-r border-border shrink-0">
          <div className="w-9 h-9 rounded-xl bg-brand-50 border border-brand-200 text-brand-primary flex items-center justify-center font-bold shadow-2xs shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="leading-tight shrink-0 whitespace-nowrap">
            <div className="flex items-center space-x-1.5 whitespace-nowrap">
              <span className="font-extrabold text-content-primary text-sm tracking-tight whitespace-nowrap">
                {activeEnv === 'academic'
                  ? 'Presidency University'
                  : activeEnv === 'business'
                  ? 'Apex Horizon Logistics'
                  : activeEnv === 'network_protection'
                  ? 'CyberMind PTDL'
                  : 'CyberMind SOC HQ'}
              </span>
              <span className="text-content-tertiary">|</span>
              <span className="text-xs font-semibold text-brand-primary whitespace-nowrap">
                {activeEnv === 'academic'
                  ? 'Lab 304'
                  : activeEnv === 'business'
                  ? 'Corporate Wing'
                  : activeEnv === 'network_protection'
                  ? 'Gateway'
                  : 'SOC Tier-3'}
              </span>
            </div>
            <p className="text-[11px] text-content-tertiary font-medium whitespace-nowrap mt-0.5">
              {activeEnv === 'academic'
                ? 'Academic Laboratory Sentinel'
                : activeEnv === 'business'
                ? 'Business Risk Management'
                : activeEnv === 'network_protection'
                ? 'Pre-Firewall Ingress Protection'
                : 'Enterprise SIEM & SOAR'}
            </p>
          </div>
        </div>

        {/* Environment Switcher Pills - Clean Compact Sizing to Prevent Header Overflow */}
        <div className="hidden sm:flex items-center p-1 bg-surface-subtle border border-border rounded-xl shrink-0">
          <button
            onClick={() => setActiveEnv('academic')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
              activeEnv === 'academic'
                ? 'bg-white text-brand-primary shadow-xs font-bold'
                : 'text-content-secondary hover:text-content-primary'
            }`}
            title="Academic Guardian: Examination & Lab Security"
          >
            <GraduationCap className="w-4 h-4 shrink-0" />
            <span className="hidden 2xl:inline">Academic Guardian</span>
            <span className="2xl:hidden">Academic</span>
          </button>

          <button
            onClick={() => setActiveEnv('business')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
              activeEnv === 'business'
                ? 'bg-white text-brand-primary shadow-xs font-bold'
                : 'text-content-secondary hover:text-content-primary'
            }`}
            title="Business Guardian: Non-Technical Business Protection"
          >
            <Briefcase className="w-4 h-4 shrink-0" />
            <span className="hidden 2xl:inline">Business Guardian</span>
            <span className="2xl:hidden">Business</span>
          </button>

          <button
            onClick={() => setActiveEnv('it_operations')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
              activeEnv === 'it_operations'
                ? 'bg-white text-brand-primary shadow-xs font-bold'
                : 'text-content-secondary hover:text-content-primary'
            }`}
            title="Enterprise IT Security Operations Center (SOC)"
          >
            <Layers className="w-4 h-4 shrink-0" />
            <span className="hidden 2xl:inline">IT Operations (SOC)</span>
            <span className="2xl:hidden">IT SOC</span>
          </button>

          <button
            onClick={() => setActiveEnv('network_protection')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
              activeEnv === 'network_protection'
                ? 'bg-white text-brand-primary shadow-xs font-bold'
                : 'text-content-secondary hover:text-content-primary'
            }`}
            title="Pre-Firewall Threat Detection Layer (PTDL)"
          >
            <Building2 className="w-4 h-4 shrink-0" />
            <span className="hidden 2xl:inline">Network Protection (PTDL)</span>
            <span className="2xl:hidden">PTDL</span>
          </button>
        </div>
      </div>

      {/* Middle: Optional Search Bar (Visible on ultra-wide 2xl screens only to guarantee zero crowding) */}
      <div className="hidden 2xl:flex items-center max-w-[200px] w-full mx-3 shrink min-w-0">
        <div className="relative w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-content-tertiary" />
          <input
            type="text"
            value={searchTerm}
            onChange={handleSearchChange}
            placeholder="Search CVEs, systems..."
            className="w-full bg-surface-subtle border border-border rounded-xl pl-9 pr-8 py-1.5 text-xs text-content-primary placeholder-content-tertiary focus:outline-none focus:border-brand-primary focus:bg-white transition"
          />
          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono text-content-tertiary bg-white px-1.5 py-0.5 rounded border border-border">
            ⌘K
          </span>
        </div>
      </div>

      {/* Right Controls: Clock, Notifications, User Profile & Actions - Comfortable, Uncramped Layout */}
      <div className="flex items-center space-x-2 xl:space-x-2.5 shrink-0 pl-2">
        {/* Platform Overview & Guide Button */}
        {onOpenPlatformGuide && (
          <button
            onClick={onOpenPlatformGuide}
            title="About CyberMind & Platform Guide"
            className="hidden sm:flex items-center space-x-1.5 px-3 py-2 rounded-xl border border-brand-200 bg-brand-50 hover:bg-brand-100/80 text-brand-primary text-xs font-bold transition shadow-2xs shrink-0 whitespace-nowrap"
          >
            <Info className="w-4 h-4 text-brand-primary shrink-0" />
            <span className="whitespace-nowrap">Platform Guide</span>
          </button>
        )}

        {/* Live Clock */}
        <div className="hidden md:flex items-center space-x-2 px-3 py-2 bg-surface-subtle border border-border rounded-xl text-content-secondary text-xs shrink-0 shadow-2xs">
          <Clock className="w-4 h-4 text-content-tertiary shrink-0" />
          <span className="font-mono font-bold text-content-primary tracking-wider">{timeStr || '12:00:00'}</span>
          <span className="w-2 h-2 rounded-full bg-status-success animate-pulse ml-0.5 shrink-0" />
        </div>

        {/* Audio Toggle */}
        <button
          onClick={() => setSoundEnabled(!soundEnabled)}
          title={soundEnabled ? 'Alert audio enabled' : 'Alert audio muted'}
          className={`w-9.5 h-9.5 rounded-xl border flex items-center justify-center transition shadow-2xs shrink-0 ${
            soundEnabled
              ? 'border-border bg-surface-subtle text-brand-primary hover:bg-white hover:border-brand-primary/40'
              : 'border-border bg-surface-subtle text-content-tertiary hover:bg-white'
          }`}
        >
          {soundEnabled ? <Volume2 className="w-4.5 h-4.5" /> : <VolumeX className="w-4.5 h-4.5" />}
        </button>

        {/* Notification Centre with Popover */}
        <div className="relative shrink-0" ref={popoverRef}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            title="Security Notifications"
            className={`w-9.5 h-9.5 rounded-xl border flex items-center justify-center relative transition shadow-2xs ${
              showNotifications
                ? 'border-brand-primary bg-brand-primary/10 text-brand-primary'
                : 'border-border bg-surface-subtle text-content-secondary hover:bg-white hover:text-content-primary hover:border-brand-primary/40'
            }`}
          >
            <Bell className="w-4.5 h-4.5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4.5 h-4.5 rounded-full bg-status-critical text-white text-[10px] font-black flex items-center justify-center shadow-xs">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          <NotificationPopover
            notifications={notifications}
            isOpen={showNotifications}
            onClose={() => setShowNotifications(false)}
            onMarkAllRead={handleMarkAllRead}
            onSelectNotification={handleSelectNotification}
          />
        </div>

        {/* User Profile Card & Logout - Clean Non-Squished Enterprise Pill */}
        {user && (
          <div className="flex items-center space-x-2 pl-2 border-l border-border shrink-0">
            <div className="flex items-center space-x-2.5 px-3 py-1.5 rounded-xl bg-surface-subtle border border-border shadow-2xs hover:bg-white transition shrink-0">
              <div className="w-8 h-8 rounded-lg bg-brand-primary text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
                {user.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
              </div>
              <div className="text-left leading-tight whitespace-nowrap min-w-0">
                <p className="text-xs font-bold text-content-primary truncate max-w-[150px]">
                  {user.fullName.replace(/\s*\([^)]*\)/g, '').trim() || user.fullName}
                </p>
                <p className="text-[11px] text-content-secondary capitalize font-medium truncate max-w-[150px]">
                  {user.role}
                </p>
              </div>
            </div>

            <button
              onClick={logout}
              title="Sign Out of CyberMind"
              className="p-2 rounded-xl border border-border bg-surface-subtle hover:bg-status-criticalBg hover:border-status-criticalBorder hover:text-status-critical text-content-secondary transition shadow-2xs shrink-0"
            >
              <LogOut className="w-4.5 h-4.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
