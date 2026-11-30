import React from 'react';
import {
  Bell,
  X,
  AlertTriangle,
  ShieldAlert,
  Info,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low' | 'Informational';
  timestamp: string;
  read: boolean;
  systemId?: string;
  studentName?: string;
  incidentId?: string;
}

interface NotificationPopoverProps {
  notifications: NotificationItem[];
  isOpen: boolean;
  onClose: () => void;
  onMarkAllRead: () => void;
  onSelectNotification: (item: NotificationItem) => void;
}

export const NotificationPopover: React.FC<NotificationPopoverProps> = ({
  notifications,
  isOpen,
  onClose,
  onMarkAllRead,
  onSelectNotification
}) => {
  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="absolute right-0 top-12 w-96 bg-white border border-border rounded-lg shadow-lg z-50 overflow-hidden font-sans text-xs animate-in fade-in slide-in-from-top-1 duration-150">
      {/* Popover Header */}
      <div className="px-4 py-3 border-b border-border flex items-center justify-between bg-surface-subtle">
        <div className="flex items-center space-x-2">
          <Bell className="w-4 h-4 text-brand-600" />
          <span className="font-semibold text-content-primary">Security Notifications</span>
          {unreadCount > 0 && (
            <span className="bg-brand-100 text-brand-700 text-[10px] font-semibold px-1.5 py-0.5 rounded-full">
              {unreadCount} new
            </span>
          )}
        </div>
        <div className="flex items-center space-x-2">
          {unreadCount > 0 && (
            <button
              onClick={onMarkAllRead}
              className="text-[11px] text-brand-600 hover:text-brand-700 font-medium hover:underline"
            >
              Mark all read
            </button>
          )}
          <button
            onClick={onClose}
            className="p-1 rounded text-content-secondary hover:text-content-primary hover:bg-slate-100 transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Notifications List */}
      <div className="max-h-80 overflow-y-auto divide-y divide-border">
        {notifications.length === 0 ? (
          <div className="p-8 text-center text-content-secondary space-y-1">
            <CheckCircle2 className="w-6 h-6 text-status-success mx-auto mb-2 opacity-80" />
            <p className="font-medium text-content-primary">No active notifications</p>
            <p className="text-[11px] text-content-muted">All systems are currently compliant.</p>
          </div>
        ) : (
          notifications.map((item) => (
            <div
              key={item.id}
              onClick={() => onSelectNotification(item)}
              className={`p-3.5 hover:bg-surface-hover/80 transition cursor-pointer flex items-start space-x-3 ${
                !item.read ? 'bg-brand-50/40' : 'bg-white'
              }`}
            >
              {/* Severity Icon */}
              <div className="mt-0.5 shrink-0">
                {item.severity === 'Critical' || item.severity === 'High' ? (
                  <ShieldAlert className="w-4 h-4 text-status-critical" />
                ) : item.severity === 'Medium' ? (
                  <AlertTriangle className="w-4 h-4 text-status-warning" />
                ) : (
                  <Info className="w-4 h-4 text-status-info" />
                )}
              </div>

              {/* Text content */}
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <p className="font-semibold text-content-primary truncate text-xs">{item.title}</p>
                  <span className="text-[10px] text-content-muted shrink-0">
                    {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-[11px] text-content-secondary line-clamp-2 leading-relaxed">
                  {item.message}
                </p>
                <div className="flex items-center space-x-2 pt-0.5">
                  <span
                    className={`text-[9px] uppercase font-semibold px-1.5 py-0.2 rounded border ${
                      item.severity === 'Critical' || item.severity === 'High'
                        ? 'bg-status-criticalBg text-status-critical border-status-criticalBorder'
                        : item.severity === 'Medium'
                        ? 'bg-status-warningBg text-status-warning border-status-warningBorder'
                        : 'bg-status-infoBg text-status-info border-status-infoBorder'
                    }`}
                  >
                    {item.severity}
                  </span>
                  {item.systemId && (
                    <span className="text-[10px] font-mono text-content-secondary">
                      Target: {item.systemId}
                    </span>
                  )}
                  {item.studentName && (
                    <span className="text-[10px] text-content-muted truncate">
                      • {item.studentName}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Popover Footer */}
      <div className="px-4 py-2 border-t border-border bg-surface-subtle text-right">
        <span className="text-[11px] text-content-muted">
          Real-time incident delivery via CyberMind Event Stream
        </span>
      </div>
    </div>
  );
};
