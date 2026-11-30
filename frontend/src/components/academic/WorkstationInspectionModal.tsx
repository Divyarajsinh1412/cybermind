import React, { useState } from 'react';
import {
  X,
  ShieldAlert,
  AlertTriangle,
  Monitor,
  Terminal,
  Clock,
  Send,
  Lock,
  Unlock,
  FileText,
  Download,
  CheckCircle,
  Hash,
  ExternalLink
} from 'lucide-react';
import {
  apiSendStudentWarning,
  apiToggleWorkstationLock,
  apiDismissFlag
} from '../../services/api';

interface WorkstationInspectionModalProps {
  system: any;
  onClose: () => void;
  onActionComplete: () => void;
  onOpenReport?: () => void;
}

export const WorkstationInspectionModal: React.FC<WorkstationInspectionModalProps> = ({
  system,
  onClose,
  onActionComplete,
  onOpenReport
}) => {
  const [warningMessage, setWarningMessage] = useState('');
  const [actionNotice, setActionNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!system) return null;

  const student = system.assignedStudent;
  const incident = system.activeIncident;
  const isViolation = system.status === 'violation' || incident?.severity === 'High' || incident?.severity === 'Critical';
  const isSuspicious = system.status === 'suspicious' || incident?.severity === 'Medium';
  const isLocked = system.status === 'locked';

  const presets = [
    '▲ Please close unauthorized tabs and return to the exam workspace.',
    '▲ Suspicious background process detected. Cease immediately.',
    '▲ Official Warning: Invigilator is observing your workstation.'
  ];

  const handleSendWarning = async (customMsg?: string) => {
    const msg = (customMsg || warningMessage).trim();
    if (!msg) {
      setActionNotice({ type: 'error', text: 'Please enter or select a warning message' });
      return;
    }
    setSubmitting(true);
    try {
      await apiSendStudentWarning({
        systemId: system.system_id,
        studentName: student?.name || 'Student',
        message: msg
      });
      setActionNotice({
        type: 'success',
        text: `Official warning broadcasted to student screen on ${system.system_id}!`
      });
      setWarningMessage('');
      onActionComplete();
    } catch (err: any) {
      setActionNotice({ type: 'error', text: err.message || 'Failed to send warning' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleLock = async () => {
    setSubmitting(true);
    try {
      const willLock = !isLocked;
      await apiToggleWorkstationLock({
        systemId: system.system_id,
        lock: willLock
      });
      setActionNotice({
        type: 'success',
        text: willLock
          ? `Workstation ${system.system_id} remotely LOCKED. Student input blocked.`
          : `Workstation ${system.system_id} UNLOCKED. Examination mode restored.`
      });
      onActionComplete();
    } catch (err: any) {
      setActionNotice({ type: 'error', text: err.message || 'Lock toggle failed' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDismiss = async () => {
    setSubmitting(true);
    try {
      await apiDismissFlag({ systemId: system.system_id });
      setActionNotice({
        type: 'success',
        text: `Incident flag dismissed. Workstation ${system.system_id} restored to Compliant (Green).`
      });
      setTimeout(() => {
        onActionComplete();
        onClose();
      }, 700);
    } catch (err: any) {
      setActionNotice({ type: 'error', text: err.message || 'Dismissal failed' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fadeIn">
      <div className="bg-[#0B101D] border border-cyan-500/40 rounded-2xl w-full max-w-4xl shadow-2xl shadow-cyan-950/50 flex flex-col overflow-hidden max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#1C2A44] flex items-center justify-between bg-[#080C16]">
          <div className="flex items-center space-x-3">
            <div className={`p-2 rounded-xl ${
              isLocked
                ? 'bg-amber-950/80 border border-amber-600 text-amber-400'
                : isViolation
                ? 'bg-red-950/80 border border-red-600 text-red-400 animate-pulse'
                : isSuspicious
                ? 'bg-amber-950/80 border border-amber-600 text-amber-400'
                : 'bg-emerald-950/80 border border-emerald-600 text-emerald-400'
            }`}>
              <Monitor className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-mono text-base font-bold text-white">
                  WORKSTATION FORENSIC INSPECTION & TEACHER ACTIONS: {system.system_id}
                </span>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase border ${
                  isLocked
                    ? 'bg-amber-950 text-amber-300 border-amber-600'
                    : isViolation
                    ? 'bg-red-950 text-red-300 border-red-600'
                    : isSuspicious
                    ? 'bg-amber-950 text-amber-300 border-amber-600'
                    : 'bg-emerald-950 text-emerald-300 border-emerald-600'
                }`}>
                  {isLocked ? 'LOCKED' : isViolation ? 'CRITICAL VIOLATION DETECTED' : isSuspicious ? 'SUSPICIOUS' : 'COMPLIANT'}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                {student?.name || 'Unassigned'} • Roll: {student?.rollNumber || 'N/A'} • IP: {system.ip_address} • Lab 304 (MCA Wing)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Notice Toast */}
        {actionNotice && (
          <div className={`px-6 py-2.5 text-xs font-mono flex items-center justify-between border-b ${
            actionNotice.type === 'success'
              ? 'bg-emerald-950/90 text-emerald-300 border-emerald-800'
              : 'bg-red-950/90 text-red-300 border-red-800'
          }`}>
            <span>{actionNotice.text}</span>
            <button onClick={() => setActionNotice(null)} className="text-xs underline hover:opacity-80">
              Dismiss
            </button>
          </div>
        )}

        {/* Two-Column Body */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 overflow-y-auto">
          {/* LEFT COLUMN: Forensic Evidence & Telemetry */}
          <div className="space-y-4">
            {/* Flagged Incident Summary Box */}
            <div className={`p-4 rounded-xl border ${
              isViolation
                ? 'bg-red-950/40 border-red-800/80'
                : isSuspicious
                ? 'bg-amber-950/40 border-amber-800/80'
                : 'bg-slate-900/60 border-[#1C2A44]'
            }`}>
              <div className="flex items-center space-x-2 mb-2">
                <ShieldAlert className={`w-4 h-4 ${isViolation ? 'text-red-400' : isSuspicious ? 'text-amber-400' : 'text-emerald-400'}`} />
                <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200">
                  {incident?.title || 'Normal Examination Telemetry'}
                </h4>
              </div>
              <p className="text-xs font-mono text-slate-300 leading-relaxed">
                {incident?.plainEnglishSummary || incident?.technicalDescription || 'Workstation compliant. Active inside permitted IDE.'}
              </p>
            </div>

            {/* Telemetry Breakdown */}
            <div className="bg-[#080C16] border border-[#1C2A44] rounded-xl p-4 space-y-2.5 font-mono text-xs">
              <div className="flex justify-between border-b border-[#152033] pb-1.5">
                <span className="text-slate-400">Computer / System ID:</span>
                <span className="text-cyan-400 font-bold">{system.system_id}</span>
              </div>
              <div className="flex justify-between border-b border-[#152033] pb-1.5">
                <span className="text-slate-400">Assigned Student:</span>
                <span className="text-slate-200">{student?.name || 'Aarav Sharma'} ({student?.rollNumber || 'MCA-2024-001'})</span>
              </div>
              <div className="flex justify-between border-b border-[#152033] pb-1.5">
                <span className="text-slate-400">Active Window / App:</span>
                <span className={`font-semibold ${isViolation ? 'text-red-400' : isSuspicious ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {system.activeApp || 'Visual Studio Code - lab_practical.py'}
                </span>
              </div>
              <div className="flex justify-between border-b border-[#152033] pb-1.5">
                <span className="text-slate-400">Workstation IP:</span>
                <span className="text-slate-300">{system.ip_address}</span>
              </div>
              <div className="flex justify-between border-b border-[#152033] pb-1.5">
                <span className="text-slate-400">Cryptographic Hash:</span>
                <span className="text-slate-400 text-[11px] truncate max-w-[200px]" title="SHA-256 Verified Evidence">
                  {incident?.evidence?.[0]?.hash_sha256 || 'e99a18c428cb612a45d0f62c823f99e4'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Network Sockets:</span>
                <span className="text-slate-300">
                  {isViolation ? `${system.ip_address}:54322 -> 185.199.110.133:443` : 'Local Subnet 192.168.10.0/24 (Intranet Only)'}
                </span>
              </div>
            </div>

            {/* Alert Timeline */}
            <div className="bg-[#080C16] border border-[#1C2A44] rounded-xl p-4">
              <h5 className="text-[11px] font-mono font-bold text-slate-400 uppercase tracking-wider mb-2">
                Alert Timeline for {system.system_id} ({student?.name || 'Student'})
              </h5>
              <div className="space-y-2 font-mono text-[11px]">
                {incident && (
                  <div className="flex items-start space-x-2 text-red-400">
                    <span className="text-slate-400 shrink-0">11:33:21</span>
                    <span>[{incident.severity?.toUpperCase() || 'CRITICAL'}] {incident.title}: {incident.plainEnglishSummary}</span>
                  </div>
                )}
                <div className="flex items-start space-x-2 text-slate-400">
                  <span className="shrink-0">11:12:15</span>
                  <span>Exam login authenticated. Workstation compliant.</span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Invigilator One-Click Control Actions */}
          <div className="space-y-4">
            <div className="bg-[#080C16] border border-cyan-800/40 rounded-xl p-4 space-y-4">
              <div className="flex items-center justify-between border-b border-[#1C2A44] pb-2">
                <h4 className="text-xs font-mono font-bold text-cyan-400 tracking-wider">
                  &gt;_ INVIGILATOR ONE-CLICK CONTROL ACTIONS
                </h4>
                <span className="text-[10px] font-mono text-slate-400">Quick Presets:</span>
              </div>

              {/* Quick Presets */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-mono text-slate-400">
                  1. Screen Warning Message:
                </label>
                {presets.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setWarningMessage(preset);
                      handleSendWarning(preset);
                    }}
                    className="w-full text-left p-2 rounded-lg bg-[#0D1424] hover:bg-[#152033] border border-[#1C2A44] hover:border-cyan-600/60 text-slate-300 hover:text-white font-mono text-[11px] transition"
                  >
                    {preset}
                  </button>
                ))}
              </div>

              {/* Custom Warning Input + Yellow Push Button */}
              <div className="space-y-2 pt-1">
                <input
                  type="text"
                  value={warningMessage}
                  onChange={(e) => setWarningMessage(e.target.value)}
                  placeholder="Enter custom warning message..."
                  className="w-full bg-[#0D1424] border border-[#1C2A44] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 font-mono focus:outline-none focus:border-amber-500"
                />

                <button
                  onClick={() => handleSendWarning()}
                  disabled={submitting}
                  className="w-full py-2.5 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 active:scale-98 text-slate-950 font-bold font-mono text-xs flex items-center justify-center space-x-2 shadow-md shadow-amber-500/20 transition disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5 fill-current" />
                  <span>[ 📢 Push Alert Warning to Student Screen ]</span>
                </button>
              </div>

              {/* Action Buttons Row: Lock Workstation (Orange) & Generate Incident Report (Cyan) */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={handleToggleLock}
                  disabled={submitting}
                  className={`py-2.5 px-3 rounded-lg font-bold font-mono text-xs flex items-center justify-center space-x-1.5 transition disabled:opacity-50 ${
                    isLocked
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : 'bg-orange-600 hover:bg-orange-500 text-white shadow-md shadow-orange-600/20'
                  }`}
                >
                  {isLocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  <span>{isLocked ? '[ 🔓 Unlock Workstation ]' : '[ 🔒 Lock Student Workstation ]'}</span>
                </button>

                <button
                  onClick={onOpenReport}
                  className="py-2.5 px-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold font-mono text-xs flex items-center justify-center space-x-1.5 shadow-md shadow-cyan-500/20 transition"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>[ 📄 Generate Exam Incident Report ]</span>
                </button>
              </div>

              {/* Export Full Lab Report Button (Blue) */}
              <button
                onClick={onOpenReport}
                className="w-full py-2.5 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold font-mono text-xs flex items-center justify-center space-x-2 shadow-md shadow-blue-600/20 transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>[ 🌐 Export Lab Violation Report (PDF/HTML) ]</span>
              </button>

              {/* Dismiss Flag / Mark Handled Link */}
              <div className="text-center pt-2 border-t border-[#1C2A44]">
                <button
                  onClick={handleDismiss}
                  disabled={submitting}
                  className="text-xs font-mono text-slate-400 hover:text-emerald-400 underline transition cursor-pointer"
                >
                  Dismiss Flag / Mark Handled
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

