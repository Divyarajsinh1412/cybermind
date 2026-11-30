import React, { useState } from 'react';
import { apiExecutePrevention } from '../../services/api';
import { ShieldAlert, AlertTriangle, CheckCircle, X, Lock, Ban, WifiOff, Globe } from 'lucide-react';

interface PreventionModalProps {
  incidentId?: string;
  defaultAction?: string;
  defaultTarget?: string;
  onClose: () => void;
  onSuccess?: () => void;
}

export const PreventionModal: React.FC<PreventionModalProps> = ({
  incidentId,
  defaultAction = 'block_ip',
  defaultTarget = '',
  onClose,
  onSuccess
}) => {
  const [actionType, setActionType] = useState(defaultAction);
  const [targetIdentifier, setTargetIdentifier] = useState(defaultTarget);
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [result, setResult] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  const actions = [
    { id: 'block_ip', label: 'Firewall API IP Block', icon: <Ban className="w-4 h-4 text-status-critical" />, desc: 'Dispatches DROP rule to perimeter gateway router / firewall' },
    { id: 'isolate_endpoint', label: 'Endpoint Network Quarantine', icon: <WifiOff className="w-4 h-4 text-status-warning" />, desc: 'Isolates computer into restricted management VLAN' },
    { id: 'lock_account', label: 'Suspend User Account', icon: <Lock className="w-4 h-4 text-brand-primary" />, desc: 'Disables user / student account in identity provider and revokes active sessions' },
    { id: 'block_domain', label: 'DNS Sinkhole Policy', icon: <Globe className="w-4 h-4 text-brand-accent" />, desc: 'Blacklists domain across institutional DNS resolvers' }
  ];

  const handleExecute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmed) {
      setError('You must check the administrator confirmation box.');
      return;
    }
    if (!targetIdentifier || !reason) {
      setError('Target identifier and justification reason are required.');
      return;
    }

    try {
      setExecuting(true);
      setError(null);
      const res = await apiExecutePrevention({
        incidentId,
        actionType,
        targetIdentifier,
        reason,
        confirmed: true
      });
      setResult(res);
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err.message || 'Prevention execution failed');
    } finally {
      setExecuting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-content-primary/40 backdrop-blur-[1px] z-50 flex items-center justify-center p-4 font-sans text-xs">
      <div className="bg-white border border-border rounded-xl max-w-xl w-full shadow-xl overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-surface-subtle">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-lg bg-status-critical/10 text-status-critical">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-sm text-content-primary">Authorized Response Containment</h3>
              <p className="text-[11px] text-content-tertiary">Controlled Enforcement Guardrail System</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md text-content-tertiary hover:text-content-primary hover:bg-white border border-transparent hover:border-border transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          {result ? (
            <div className="space-y-4">
              <div className="p-4 bg-status-success/10 border border-status-success/30 rounded-lg space-y-2">
                <div className="flex items-center space-x-2 text-status-success font-semibold text-xs">
                  <CheckCircle className="w-4 h-4" />
                  <span>Containment Action Verified & Dispatched</span>
                </div>
                <p className="text-xs text-content-primary">{result.message}</p>
                <div className="text-[11px] text-content-secondary mt-2 bg-white p-2.5 rounded border border-border">
                  Status: <span className="text-status-success uppercase font-semibold">{result.status}</span> | Target: {result.targetIdentifier}
                </div>
              </div>
              <p className="text-xs text-content-tertiary">
                ✓ Recorded in immutable audit log.
                <br />
                ✓ Gateway perimeter configuration synchronized.
              </p>
              <div className="flex justify-end pt-2">
                <button
                  onClick={onClose}
                  className="px-4 py-2 bg-brand-primary text-white rounded-md text-xs font-medium hover:bg-brand-primary/90 transition shadow-xs"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleExecute} className="space-y-4">
              {error && (
                <div className="p-3 bg-status-critical/10 border border-status-critical/20 rounded-md text-status-critical text-xs flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Action Selection */}
              <div>
                <label className="text-xs font-medium text-content-primary block mb-1.5">
                  Select Containment Action:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {actions.map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => setActionType(act.id)}
                      className={`p-3 rounded-lg border text-left transition ${
                        actionType === act.id
                          ? 'border-brand-primary bg-brand-primary/5 text-content-primary font-medium'
                          : 'border-border bg-white text-content-secondary hover:bg-surface-subtle'
                      }`}
                    >
                      <div className="flex items-center space-x-2 mb-1">
                        {act.icon}
                        <span className="text-xs font-semibold text-content-primary">{act.label}</span>
                      </div>
                      <p className="text-[11px] text-content-tertiary leading-relaxed">{act.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Target Input */}
              <div>
                <label className="text-xs font-medium text-content-primary block mb-1">
                  Target Identifier (IP, Workstation Hostname, User Account, or Domain):
                </label>
                <input
                  type="text"
                  value={targetIdentifier}
                  onChange={(e) => setTargetIdentifier(e.target.value)}
                  placeholder="e.g. 198.51.100.42 or PC-14 or user@domain.com"
                  className="w-full bg-white border border-border rounded-md px-3 py-2 text-xs text-content-primary font-mono focus:outline-none focus:border-brand-primary"
                  required
                />
              </div>

              {/* Reason Input */}
              <div>
                <label className="text-xs font-medium text-content-primary block mb-1">
                  Justification & Incident Reference:
                </label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="State the technical reason, policy violation, or threat attribution requiring containment..."
                  rows={2}
                  className="w-full bg-white border border-border rounded-md p-2.5 text-xs text-content-primary focus:outline-none focus:border-brand-primary"
                  required
                />
              </div>

              {/* Guardrail Checkbox */}
              <div className="p-3 bg-surface-subtle rounded-md border border-border flex items-start space-x-2.5">
                <input
                  type="checkbox"
                  id="guardrailConfirm"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                  className="mt-0.5 rounded border-border text-brand-primary focus:ring-brand-primary"
                />
                <label htmlFor="guardrailConfirm" className="text-[11px] text-content-secondary leading-relaxed cursor-pointer">
                  I confirm that I have verified the telemetry and am authorized to trigger this remediation action across institutional infrastructure.
                </label>
              </div>

              {/* Footer Buttons */}
              <div className="flex justify-end space-x-2.5 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-1.5 rounded-md bg-white hover:bg-surface-subtle border border-border text-xs font-medium text-content-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={executing || !confirmed}
                  className="px-4 py-1.5 rounded-md bg-status-critical hover:bg-status-critical/90 text-white text-xs font-medium transition shadow-xs disabled:opacity-50 flex items-center space-x-1.5"
                >
                  {executing ? (
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>Execute Remediation</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
