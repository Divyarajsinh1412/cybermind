import React, { useEffect, useState } from 'react';
import { apiGetIncidentDetails, apiUpdateIncidentStatus } from '../../services/api';
import { Shield, FileText, CheckCircle, Clock, AlertTriangle, Hash, Cpu, X, User, Laptop } from 'lucide-react';

interface EvidenceModalProps {
  incidentId: string;
  onClose: () => void;
  onStatusChanged?: () => void;
}

export const EvidenceModal: React.FC<EvidenceModalProps> = ({ incidentId, onClose, onStatusChanged }) => {
  const [incident, setIncident] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [status, setStatus] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        setLoading(true);
        const data = await apiGetIncidentDetails(incidentId);
        setIncident(data);
        setStatus(data.status);
        setNotes(data.resolution_notes || '');
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [incidentId]);

  const handleUpdateStatus = async (newStatus: string) => {
    try {
      setUpdating(true);
      await apiUpdateIncidentStatus(incidentId, newStatus, notes);
      setStatus(newStatus);
      if (onStatusChanged) onStatusChanged();
    } catch (err) {
      console.error(err);
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-content-primary/40 backdrop-blur-[1px] z-50 flex items-center justify-center p-4 font-sans">
        <div className="bg-white border border-border rounded-xl p-8 max-w-md w-full text-center shadow-lg">
          <div className="w-8 h-8 border-2 border-brand-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-medium text-content-secondary">Retrieving Forensic Evidence Package...</p>
        </div>
      </div>
    );
  }

  if (!incident) return null;

  const firstEvidence = incident.evidence && incident.evidence.length > 0 ? incident.evidence[0] : null;

  return (
    <div className="fixed inset-0 bg-content-primary/40 backdrop-blur-[1px] z-50 flex items-center justify-center p-4 overflow-y-auto font-sans text-xs">
      <div className="bg-white border border-border rounded-xl max-w-3xl w-full shadow-xl overflow-hidden my-8 animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-surface-subtle">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-lg bg-brand-primary/10 text-brand-primary">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-semibold text-sm text-content-primary">{incident.title}</h3>
                {incident.is_simulated && (
                  <span className="text-[10px] font-mono bg-surface-subtle text-content-tertiary border border-border px-1.5 py-0.5 rounded">
                    DEMO DATA
                  </span>
                )}
              </div>
              <p className="text-[11px] text-content-tertiary">Incident ID: {incident.id}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md text-content-tertiary hover:text-content-primary hover:bg-white border border-transparent hover:border-border transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto text-content-secondary">
          {/* Metadata Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-surface-subtle p-3 rounded-lg border border-border">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-content-tertiary block">Severity</span>
              <span className={`text-xs font-semibold ${
                incident.severity === 'Critical' ? 'text-status-critical' :
                incident.severity === 'High' ? 'text-status-warning' :
                incident.severity === 'Medium' ? 'text-status-warning' : 'text-brand-primary'
              }`}>{incident.severity}</span>
            </div>

            <div className="bg-surface-subtle p-3 rounded-lg border border-border">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-content-tertiary block">Category</span>
              <span className="text-xs font-medium text-content-primary">{incident.category}</span>
            </div>

            <div className="bg-surface-subtle p-3 rounded-lg border border-border">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-content-tertiary block">Current Status</span>
              <span className="text-xs font-medium text-status-success">{status}</span>
            </div>

            <div className="bg-surface-subtle p-3 rounded-lg border border-border">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-content-tertiary block">Timestamp</span>
              <span className="text-[11px] text-content-secondary">
                {new Date(incident.created_at).toLocaleTimeString()}
              </span>
            </div>
          </div>

          {/* Student & System Attribution Card (if mapped) */}
          {(incident.student_name || incident.system_id) && (
            <div className="bg-surface-subtle p-4 rounded-lg border border-border space-y-2">
              <div className="flex items-center space-x-2 text-brand-primary text-xs font-semibold">
                <CheckCircle className="w-4 h-4" />
                <span>Verified System & Student Attribution:</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-content-tertiary block text-[11px]">Assigned Student:</span>
                  <span className="font-semibold text-content-primary">{incident.student_name || 'Unmapped'}</span>
                </div>
                <div>
                  <span className="text-content-tertiary block text-[11px]">Roll Number:</span>
                  <span className="font-mono text-content-primary">{incident.student_roll || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-content-tertiary block text-[11px]">Computer System ID:</span>
                  <span className="font-mono font-semibold text-brand-primary">{incident.system_id || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-content-tertiary block text-[11px]">Laboratory Location:</span>
                  <span className="text-content-secondary">{incident.lab_name || 'MCA Lab 304'}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-content-tertiary block text-[11px]">Examination Session:</span>
                  <span className="text-content-secondary truncate">{incident.exam_title || 'General Examination Session'}</span>
                </div>
              </div>
            </div>
          )}

          {/* Technical Telemetry Section */}
          <div className="bg-surface-subtle p-4 rounded-lg border border-border space-y-1.5">
            <div className="flex items-center space-x-2 text-xs text-brand-primary font-semibold">
              <Cpu className="w-4 h-4" />
              <span>AI Anomaly Detection & Telemetry Context:</span>
            </div>
            <p className="text-xs text-content-primary leading-relaxed bg-white p-3 rounded-md border border-border">
              {incident.technical_description}
            </p>
          </div>

          {/* Plain-English Summary */}
          <div className="bg-surface-subtle p-4 rounded-lg border border-border space-y-1.5">
            <span className="text-xs text-brand-primary font-semibold block">
              Plain-Language Interpretation:
            </span>
            <p className="text-xs text-content-secondary leading-relaxed bg-white p-3 rounded-md border border-border">
              {incident.plain_english_summary}
            </p>
          </div>

          {/* Cryptographic Chain of Custody (SHA-256) */}
          {firstEvidence && (
            <div className="bg-surface-subtle p-4 rounded-lg border border-border space-y-2 text-xs">
              <div className="flex items-center space-x-2 text-brand-primary font-semibold">
                <Hash className="w-4 h-4" />
                <span>Cryptographic Evidence Record (SHA-256):</span>
              </div>
              <div className="p-2 bg-white rounded border border-border text-[11px] font-mono text-content-primary break-all select-all">
                {firstEvidence.hashSha256}
              </div>
              <div>
                <span className="text-content-tertiary text-[11px] block mt-2 mb-1">Captured Telemetry Payload:</span>
                <pre className="p-3 bg-white rounded border border-border text-[11px] text-content-primary overflow-x-auto max-h-36 font-mono">
                  {JSON.stringify(firstEvidence.data, null, 2)}
                </pre>
              </div>
            </div>
          )}

          {/* Review Status Controls */}
          <div className="bg-surface-subtle p-4 rounded-lg border border-border space-y-3">
            <span className="text-xs text-content-primary font-semibold block">
              Invigilator & SOC Review Status:
            </span>
            <div className="flex flex-wrap gap-2">
              {['New', 'Under Review', 'Confirmed', 'False Positive', 'Resolved'].map((st) => (
                <button
                  key={st}
                  disabled={updating}
                  onClick={() => handleUpdateStatus(st)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
                    status === st
                      ? 'bg-brand-primary text-white shadow-xs font-semibold'
                      : 'bg-white text-content-secondary hover:text-content-primary border border-border hover:bg-surface-subtle'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div>
              <label className="text-[11px] font-medium text-content-secondary block mb-1">
                Investigation & Resolution Notes:
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Enter investigator observations, examiner notes, or justification for status change..."
                className="w-full bg-white border border-border rounded-md p-2.5 text-xs text-content-primary focus:outline-none focus:border-brand-primary h-20"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-border bg-surface-subtle flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-md bg-white hover:bg-surface-subtle border border-border text-xs font-medium text-content-secondary transition"
          >
            Close Viewer
          </button>
        </div>
      </div>
    </div>
  );
};
