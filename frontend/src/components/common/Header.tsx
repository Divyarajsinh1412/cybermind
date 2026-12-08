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
  Info,
  Menu
} from 'lucide-react';
import { NotificationPopover, NotificationItem } from './NotificationPopover';

interface HeaderProps {
  onOpenNotifications?: () => void;
  onOpenAuditReport?: () => void;
  onTriggerDemo?: () => void;
  onSearch?: (term: string) => void;
  onOpenPlatformGuide?: () => void;
  onToggleMobileMenu?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onSearch,
  onOpenPlatformGuide,
  onToggleMobileMenu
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
    <header className="h-16 lg:h-[72px] border-b border-border bg-white sticky top-0 z-40 px-4 sm:px-6 flex items-center justify-between gap-3 select-none shadow-2xs shrink-0">
      {/* Left: Mobile Menu Button + Organization Context & Environment Switcher */}
      <div className="flex items-center gap-3 min-w-0">
        {onToggleMobileMenu && (
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-label="Toggle navigation menu"
            className="lg:hidden w-9 h-9 rounded-lg border border-border bg-surface-subtle hover:bg-surface-hover text-content-primary flex items-center justify-center transition-colors duration-150 shrink-0"
          >
            <Menu className="w-4 h-4" />
          </button>
        )}

        {/* Dynamic Organization Badge with Multi-Tenant Context */}
        <div className="flex items-center gap-2.5 pr-3 border-r border-border shrink-0">
          <div className="w-9 h-9 rounded-lg bg-brand-50 border border-brand-200 text-brand-primary flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4" />
          </div>
          <div className="leading-tight shrink-0 whitespace-nowrap">
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="font-semibold text-content-primary text-[14px] tracking-tight whitespace-nowrap">
                {activeEnv === 'academic'
                  ? 'Presidency University'
                  : activeEnv === 'business'
                  ? 'Apex Horizon Logistics'
                  : activeEnv === 'network_protection'
                  ? 'CyberMind PTDL'
                  : 'CyberMind SOC'}
              </span>
              <span className="hidden sm:inline text-border-dark">|</span>
              <span className="hidden sm:inline text-xs font-medium text-brand-primary whitespace-nowrap">
                {activeEnv === 'academic'
                  ? 'Lab 304'
                  : activeEnv === 'business'
                  ? 'Corporate Wing'
                  : activeEnv === 'network_protection'
                  ? 'Gateway'
                  : 'Tier-3'}
              </span>
            </div>
            <p className="hidden sm:block text-[12px] text-content-tertiary font-normal whitespace-nowrap mt-0.5">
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

        {/* Environment Switcher Pills - Clean 14px Enterprise Tabs */}
        <div className="hidden md:flex items-center p-1 bg-surface-subtle border border-border rounded-lg shrink-0">
          <button
            onClick={() => setActiveEnv('academic')}
            className={`flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 rounded-md text-[13px] xl:text-[14px] transition-all duration-150 whitespace-nowrap shrink-0 ${
              activeEnv === 'academic'
                ? 'bg-white text-brand-primary shadow-2xs font-semibold border border-border/60'
                : 'text-content-secondary hover:text-content-primary font-medium'
            }`}
            title="Academic Guardian: Examination & Lab Security"
          >
            <GraduationCap className="w-4 h-4 shrink-0" />
            <span className="hidden 2xl:inline">Academic Guardian</span>
            <span className="2xl:hidden">Academic</span>
          </button>

          <button
            onClick={() => setActiveEnv('business')}
            className={`flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 rounded-md text-[13px] xl:text-[14px] transition-all duration-150 whitespace-nowrap shrink-0 ${
              activeEnv === 'business'
                ? 'bg-white text-brand-primary shadow-2xs font-semibold border border-border/60'
                : 'text-content-secondary hover:text-content-primary font-medium'
            }`}
            title="Business Guardian: Non-Technical Business Protection"
          >
            <Briefcase className="w-4 h-4 shrink-0" />
            <span className="hidden 2xl:inline">Business Guardian</span>
            <span className="2xl:hidden">Business</span>
          </button>

          <button
            onClick={() => setActiveEnv('it_operations')}
            className={`flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 rounded-md text-[13px] xl:text-[14px] transition-all duration-150 whitespace-nowrap shrink-0 ${
              activeEnv === 'it_operations'
                ? 'bg-white text-brand-primary shadow-2xs font-semibold border border-border/60'
                : 'text-content-secondary hover:text-content-primary font-medium'
            }`}
            title="Enterprise IT Security Operations Center (SOC)"
          >
            <Layers className="w-4 h-4 shrink-0" />
            <span className="hidden 2xl:inline">IT Operations (SOC)</span>
            <span className="2xl:hidden">IT SOC</span>
          </button>

          <button
            onClick={() => setActiveEnv('network_protection')}
            className={`flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 rounded-md text-[13px] xl:text-[14px] transition-all duration-150 whitespace-nowrap shrink-0 ${
              activeEnv === 'network_protection'
                ? 'bg-white text-brand-primary shadow-2xs font-semibold border border-border/60'
                : 'text-content-secondary hover:text-content-primary font-medium'
            }`}
            title="Pre-Firewall Threat Detection Layer (PTDL)"
          >
            <Building2 className="w-4 h-4 shrink-0" />
            <span className="hidden 2xl:inline">Network Protection (PTDL)</span>
            <span className="2xl:hidden">PTDL</span>
          </button>
        </div>
      </div>

      {/* Middle: Optional Search Bar (Ultra-wide displays only) */}
      <div className="hidden 2xl:flex items-center max-w-[210px] w-full mx-2 shrink min-w-0">
        <div className="relative w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-content-tertiary" />
          <input
            type="text"
            value={searchTerm}
            onChange={handleSearchChange}
            placeholder="Search CVEs, systems..."
            className="w-full bg-surface-subtle border border-border rounded-lg pl-9 pr-8 py-1.5 text-[13px] text-content-primary placeholder-content-tertiary focus:outline-none focus:border-brand-primary focus:bg-white transition-colors duration-150"
          />
          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-mono text-content-tertiary bg-white px-1.5 py-0.5 rounded border border-border">
            ⌘K
          </span>
        </div>
      </div>

      {/* Right Controls: Guide, Clock, Notifications, Profile & Sign Out */}
      <div className="flex items-center gap-2 shrink-0">
        {onOpenPlatformGuide && (
          <button
            onClick={onOpenPlatformGuide}
            title="About CyberMind & Platform Guide"
            className="hidden sm:flex items-center gap-1.5 h-9 px-3 rounded-lg border border-brand-200 bg-brand-50 hover:bg-brand-100/70 text-brand-primary text-[13px] font-semibold transition-colors duration-150 shrink-0 whitespace-nowrap"
          >
            <Info className="w-4 h-4 text-brand-primary shrink-0" />
            <span>Platform Guide</span>
          </button>
        )}

        {/* Live Clock */}
        <div className="hidden xl:flex items-center gap-2 h-9 px-3 bg-surface-subtle border border-border rounded-lg text-content-secondary text-[13px] shrink-0">
          <Clock className="w-3.5 h-3.5 text-content-tertiary shrink-0" />
          <span className="font-mono font-medium text-content-primary tracking-wide">{timeStr || '12:00:00'}</span>
          <span className="w-1.5 h-1.5 rounded-full bg-status-success shrink-0" />
        </div>

        {/* Audio Toggle */}
        <button
          onClick={() => setSoundEnabled(!soundEnabled)}
          title={soundEnabled ? 'Alert audio enabled' : 'Alert audio muted'}
          className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors duration-150 shrink-0 ${
            soundEnabled
              ? 'border-border bg-surface-subtle text-brand-primary hover:bg-white hover:border-brand-primary/40'
              : 'border-border bg-surface-subtle text-content-tertiary hover:bg-white'
          }`}
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        {/* Notification Centre */}
        <div className="relative shrink-0" ref={popoverRef}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            title="Security Notifications"
            className={`w-9 h-9 rounded-lg border flex items-center justify-center relative transition-colors duration-150 ${
              showNotifications
                ? 'border-brand-primary bg-brand-50 text-brand-primary'
                : 'border-border bg-surface-subtle text-content-secondary hover:bg-white hover:text-content-primary hover:border-brand-primary/40'
            }`}
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-status-critical text-white text-[10px] font-bold flex items-center justify-center">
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

        {/* User Profile & Logout */}
        {user && (
          <div className="flex items-center gap-2 pl-2 border-l border-border shrink-0">
            <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-surface-subtle border border-border hover:bg-white transition-colors duration-150 shrink-0">
              <div className="w-7 h-7 rounded-md bg-brand-primary text-white flex items-center justify-center font-semibold text-xs shrink-0">
                {user.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
              </div>
              <div className="text-left leading-tight whitespace-nowrap min-w-0">
                <p className="text-[13px] font-semibold text-content-primary truncate max-w-[140px]">
                  {user.fullName.replace(/\s*\([^)]*\)/g, '').trim() || user.fullName}
                </p>
                <p className="text-[11px] text-content-tertiary capitalize font-medium truncate max-w-[140px]">
                  {user.role}
                </p>
              </div>
            </div>

            <button
              onClick={logout}
              title="Sign Out of CyberMind"
              className="w-9 h-9 rounded-lg border border-border bg-surface-subtle hover:bg-status-criticalBg hover:border-status-criticalBorder hover:text-status-critical text-content-secondary flex items-center justify-center transition-colors duration-150 shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
