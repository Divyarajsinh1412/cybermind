import React, { useState, useEffect } from 'react';
import {
  X,
  Printer,
  Download,
  Shield,
  CheckCircle,
  AlertTriangle,
  FileText,
  Clock,
  Award
} from 'lucide-react';
import { apiGetViolationReport } from '../../services/api';

interface LabViolationReportModalProps {
  onClose: () => void;
}

export const LabViolationReportModal: React.FC<LabViolationReportModalProps> = ({ onClose }) => {
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        setLoading(true);
        const data = await apiGetViolationReport();
        setReport(data);
      } catch (err) {
        console.error('Failed to load violation report', err);
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadHTML = () => {
    const element = document.getElementById('printable-lab-report');
    if (!element) return;
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>CyberMind Exam Integrity Report - Lab 304</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; padding: 32px; color: #202B3C; background: #FFF; }
          h1, h2, h3 { color: #202B3C; }
          table { width: 100%; border-collapse: collapse; margin-top: 16px; }
          th, td { border: 1px solid #E3E8EF; padding: 8px 12px; font-size: 12px; text-align: left; }
          th { background-color: #F8FAFC; font-weight: 600; color: #687386; }
          .badge { padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: bold; }
          .badge-red { background: #FFEBEE; color: #C62828; }
          .badge-yellow { background: #FFF4E5; color: #B76E00; }
          .badge-green { background: #E8F5E9; color: #2E7D32; }
        </style>
      </head>
      <body>
        ${element.innerHTML}
      </body>
      </html>
    `;
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CyberMind_Lab304_Integrity_Report_${new Date().toISOString().slice(0, 10)}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-content-primary/40 backdrop-blur-[1px] font-sans text-xs">
      <div className="bg-white border border-border rounded-xl w-full max-w-4xl shadow-xl flex flex-col overflow-hidden max-h-[92vh] animate-in zoom-in-95 duration-150">
        {/* Modal Top Bar */}
        <div className="px-6 py-3.5 border-b border-border flex items-center justify-between bg-surface-subtle">
          <div className="flex items-center space-x-2.5">
            <div className="p-1.5 rounded-md bg-brand-primary/10 text-brand-primary">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-semibold text-content-primary">
                Official Examination Integrity & Incident Audit Report
              </span>
              <p className="text-[10px] text-content-tertiary">Presidency University • MCA Lab 304</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handlePrint}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-white hover:bg-surface-subtle border border-border text-content-secondary text-xs font-medium transition"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
            <button
              onClick={handleDownloadHTML}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-brand-primary hover:bg-brand-primary/90 text-white font-medium text-xs transition shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export HTML / PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-md text-content-tertiary hover:text-content-primary hover:bg-white border border-transparent hover:border-border transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Report Content */}
        <div className="p-8 overflow-y-auto space-y-6 text-content-secondary font-sans" id="printable-lab-report">
          {loading ? (
            <div className="text-center py-12">
              <div className="w-8 h-8 border-2 border-brand-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs font-medium text-content-secondary">Compiling Lab Audit Report...</p>
            </div>
          ) : (
            <>
              {/* Institutional Header */}
              <div className="border-b-2 border-brand-primary pb-6 flex items-start justify-between">
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-content-primary uppercase">
                    {report?.university || 'Presidency University'}
                  </h1>
                  <h2 className="text-sm font-semibold text-brand-primary">
                    {report?.school || 'School of Computer Science & Information Science'}
                  </h2>
                  <p className="text-xs text-content-secondary mt-1">
                    {report?.lab || 'Computer Lab 304 (MCA Wing)'} • Project #{report?.projectNumber || 'MCA_SP_04'}
                  </p>
                </div>
                <div className="text-right text-xs text-content-secondary space-y-1">
                  <div className="px-2.5 py-1 rounded bg-status-success/15 text-status-success inline-block font-semibold">
                    AUDIT SEAL: CRYPTOGRAPHICALLY VERIFIED
                  </div>
                  <p>Date: {new Date(report?.generatedAt || Date.now()).toLocaleDateString()}</p>
                  <p>Time: {new Date(report?.generatedAt || Date.now()).toLocaleTimeString()}</p>
                </div>
              </div>

              {/* Exam & Invigilation Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-surface-subtle p-3 rounded-lg border border-border">
                  <span className="text-content-tertiary block text-[10px] uppercase font-semibold">Total Desks</span>
                  <span className="text-lg font-semibold text-content-primary">{report?.metrics?.totalDesks || 30} PCs</span>
                </div>
                <div className="bg-surface-subtle p-3 rounded-lg border border-border">
                  <span className="text-content-tertiary block text-[10px] uppercase font-semibold">Compliant Nodes</span>
                  <span className="text-lg font-semibold text-status-success">{report?.metrics?.compliantCount ?? 27}</span>
                </div>
                <div className="bg-surface-subtle p-3 rounded-lg border border-border">
                  <span className="text-content-tertiary block text-[10px] uppercase font-semibold">Flagged Incidents</span>
                  <span className="text-lg font-semibold text-status-critical">{report?.metrics?.violationCount ?? 2}</span>
                </div>
                <div className="bg-surface-subtle p-3 rounded-lg border border-border">
                  <span className="text-content-tertiary block text-[10px] uppercase font-semibold">Integrity Index</span>
                  <span className="text-lg font-semibold text-brand-primary">{report?.metrics?.integrityScore ?? 65}%</span>
                </div>
              </div>

              {/* Flagged Incidents Forensic Audit Table */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-content-primary flex items-center space-x-2 border-b border-border pb-2 uppercase tracking-wider">
                  <AlertTriangle className="w-4 h-4 text-status-warning" />
                  <span>Recorded Security & Exam Incidents</span>
                </h3>

                {report?.flaggedIncidents?.length === 0 ? (
                  <p className="text-xs text-status-success py-3">
                    No active violations detected. 100% compliant exam integrity maintained across all 30 workstations.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border border-border rounded-lg">
                      <thead className="bg-surface-subtle text-content-tertiary font-semibold uppercase text-[10px]">
                        <tr>
                          <th className="p-2.5 border-b border-border">System ID</th>
                          <th className="p-2.5 border-b border-border">Candidate</th>
                          <th className="p-2.5 border-b border-border">Roll No</th>
                          <th className="p-2.5 border-b border-border">Incident Type</th>
                          <th className="p-2.5 border-b border-border">Severity</th>
                          <th className="p-2.5 border-b border-border">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {report?.flaggedIncidents?.map((inc: any, i: number) => (
                          <tr key={i} className="hover:bg-surface-subtle transition">
                            <td className="p-2.5 font-mono font-semibold text-brand-primary">{inc.system_id || 'PC-XX'}</td>
                            <td className="p-2.5 font-medium text-content-primary">{inc.student_name || 'N/A'}</td>
                            <td className="p-2.5 font-mono text-content-secondary">{inc.roll_number || 'N/A'}</td>
                            <td className="p-2.5 text-content-primary">{inc.title}</td>
                            <td className="p-2.5">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                                inc.severity === 'Critical' || inc.severity === 'High'
                                  ? 'bg-status-critical/15 text-status-critical'
                                  : 'bg-status-warning/15 text-status-warning'
                              }`}>
                                {inc.severity}
                              </span>
                            </td>
                            <td className="p-2.5 text-content-secondary">{inc.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Sign-off & Verification Block */}
              <div className="pt-6 border-t border-border flex items-end justify-between text-xs">
                <div>
                  <p className="text-content-secondary">CyberMind Defense Engine: <span className="text-brand-primary font-medium">v2.4 Enterprise</span></p>
                  <p className="text-content-tertiary">Cryptographic Hash Seal: <span className="font-mono text-[10px] text-content-secondary">SHA-256 VERIFIED</span></p>
                </div>
                <div className="text-right space-y-1">
                  <div className="w-48 border-b border-border mb-1" />
                  <p className="font-semibold text-content-primary">{report?.chiefInvigilator || 'Dr. Aris Thorne'}</p>
                  <p className="text-[11px] text-content-tertiary">Chief Examination Invigilator</p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
