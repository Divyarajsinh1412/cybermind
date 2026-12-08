import React, { useState, useEffect, useRef } from 'react';
import {
  apiGetLabSystems,
  apiGetAcademicIncidents,
  apiGetRestrictedDomains,
  apiUpdateRestrictedDomains,
  apiGetRestrictedWebEvents,
  apiGetStudents,
  apiCreateStudent,
  apiUpdateStudent,
  apiDeleteStudent,
  apiCreateWorkstation,
  apiUpdateWorkstation,
  apiDeleteWorkstation,
  apiGetExamSessions,
  apiCreateExamSession,
  apiUpdateExamSession,
  apiDeleteExamSession,
  apiUpdateExamStatus,
  apiAssignStudent,
  apiRemoveAssignment,
  apiGetAssignmentHistory,
  apiUpdateAcademicIncidentStatus,
  apiEscalateIncident,
  apiToggleWorkstationLock,
  apiTriggerScenario,
  apiResetSimulation,
  apiGetStudentPortal,
  apiGenerateEnrollmentToken,
  apiGetNetworkInfo
} from '../../services/api';
import { WorkstationDetailsDrawer } from '../../components/academic/WorkstationDetailsDrawer';
import { LabViolationReportModal } from '../../components/academic/LabViolationReportModal';
import { LiveMonitoringPanel } from '../../components/academic/LiveMonitoringPanel';
import { ConnectionGuideModal } from '../../components/academic/ConnectionGuideModal';
import { useAuth } from '../../context/AuthContext';
import {
  GraduationCap,
  Play,
  Pause,
  RotateCcw,
  Download,
  Search,
  Filter,
  AlertTriangle,
  CheckCircle2,
  Lock,
  Unlock,
  Clock,
  Laptop,
  Monitor,
  Users,
  ShieldAlert,
  Globe,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  FileText,
  Plus,
  Trash2,
  Edit,
  UserCheck,
  Calendar,
  Send,
  HelpCircle,
  AlertCircle,
  Eye,
  CheckSquare,
  Copy,
  Check,
  KeyRound,
  BookOpen
} from 'lucide-react';

interface AcademicGuardianPageProps {
  activeNavView?: string;
  onOpenAuditReport?: () => void;
}

export const AcademicGuardianPage: React.FC<AcademicGuardianPageProps> = ({
  activeNavView,
  onOpenAuditReport
}) => {
  const { user, realtimeAlert } = useAuth();
  const [studentPortalData, setStudentPortalData] = useState<any | null>(null);

  // Active sub-navigation tab
  const [activeTab, setActiveTab] = useState<
    'live-monitoring' | 'seating' | 'activity' | 'workstations' | 'students' | 'sessions' | 'ai-monitoring' | 'incidents'
  >(user?.role === 'College IT Administrator' ? 'live-monitoring' : 'seating');

  // Sync tab with sidebar selection
  useEffect(() => {
    if (activeNavView === 'live-monitoring') {
      setActiveTab('live-monitoring');
    } else if (activeNavView === 'exam-sentinel' || activeNavView === 'exam-monitoring') {
      setActiveTab('seating');
    } else if (activeNavView === 'lab-workstations') {
      setActiveTab('workstations');
    } else if (activeNavView === 'students') {
      setActiveTab('students');
    } else if (activeNavView === 'exam-sessions') {
      setActiveTab('sessions');
    } else if (activeNavView === 'exam-reports') {
      setActiveTab('incidents');
    }
  }, [activeNavView]);

  useEffect(() => {
    if (user?.role === 'Student') {
      apiGetStudentPortal()
        .then(setStudentPortalData)
        .catch(() => {});
    }
  }, [user?.role]);

  // Core Data
  const [labSystems, setLabSystems] = useState<any[]>([]);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [restrictedDomains, setRestrictedDomains] = useState<string[]>([]);
  const [webEvents, setWebEvents] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [examSessions, setExamSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Filter & Search
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'normal' | 'suspicious' | 'violation' | 'locked'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [selectedSemester, setSelectedSemester] = useState('ALL');

  // Modals & Drawers
  const [inspectedSystem, setInspectedSystem] = useState<any | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<any | null>(null);
  const [showAddWorkstationModal, setShowAddWorkstationModal] = useState(false);
  const [showAddDemoPcModal, setShowAddDemoPcModal] = useState(false);
  const [showConnectionGuideModal, setShowConnectionGuideModal] = useState(false);
  const [demoPcTokenInfo, setDemoPcTokenInfo] = useState<any | null>(null);
  const [lanInfo, setLanInfo] = useState<any | null>(null);
  const [customServerUrl, setCustomServerUrl] = useState('');
  const [copiedDemoCmd, setCopiedDemoCmd] = useState(false);
  const [editingWorkstation, setEditingWorkstation] = useState<any | null>(null);
  const [showAssignSeatModal, setShowAssignSeatModal] = useState(false);
  const [seatAssignmentData, setSeatAssignmentData] = useState<{ studentId: string; systemId: string } | null>(null);
  const [showCreateExamModal, setShowCreateExamModal] = useState(false);
  const [showAssignmentHistoryModal, setShowAssignmentHistoryModal] = useState(false);
  const [assignmentHistoryList, setAssignmentHistoryList] = useState<any[]>([]);
  const [showEscalateModal, setShowEscalateModal] = useState(false);
  const [escalatingIncident, setEscalatingIncident] = useState<any | null>(null);
  const [escalationReason, setEscalationReason] = useState('Repeated unapproved academic malpractice attempt during active semester final exam.');

  // AI Domain input
  const [newDomainInput, setNewDomainInput] = useState('');

  // Simulation Engine State
  const [demoRunning, setDemoRunning] = useState(false);
  const [demoSecond, setDemoSecond] = useState(0);
  const demoTimerRef = useRef<any>(null);

  // Real-Time Notification Banner
  const [bannerAlert, setBannerAlert] = useState<{
    systemId: string;
    studentName: string;
    severity: string;
    attempt: string;
  } | null>(null);

  const showNotification = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedbackMsg({ type, text });
    setTimeout(() => setFeedbackMsg(null), 4000);
  };

  // Fetch initial lab state
  const fetchData = async () => {
    if (user?.role === 'Student') {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const [sys, inc, doms, stus, exams, webs] = await Promise.all([
        apiGetLabSystems(),
        apiGetAcademicIncidents(),
        apiGetRestrictedDomains(),
        apiGetStudents(),
        apiGetExamSessions(),
        apiGetRestrictedWebEvents()
      ]);
      setLabSystems(sys);
      setIncidents(inc);
      setRestrictedDomains(doms);
      setStudents(stus);
      setExamSessions(exams);
      setWebEvents(webs);
    } catch (err) {
      console.error('Error fetching academic data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Poll real endpoint telemetry & process events quietly every 4 seconds on seating grid
  useEffect(() => {
    if (user?.role === 'Student' || activeTab !== 'seating') return;
    const interval = setInterval(() => {
      apiGetLabSystems()
        .then((systems) => {
          setLabSystems(systems);
          setInspectedSystem((prev: any) => {
            if (!prev) return null;
            return systems.find((s: any) => s.id === prev.id || s.system_id === prev.system_id) || prev;
          });
        })
        .catch(() => {});
    }, 4000);
    return () => clearInterval(interval);
  }, [activeTab, user?.role]);

  // Listen to WebSocket realtime alert & live demo PC process events
  useEffect(() => {
    if (realtimeAlert) {
      if (realtimeAlert.type === 'DEMO_PC_EVENT') {
        apiGetLabSystems()
          .then((systems) => {
            setLabSystems(systems);
            setInspectedSystem((prev: any) => {
              if (!prev) return null;
              return systems.find((s: any) => s.id === prev.id || s.system_id === prev.system_id) || prev;
            });
          })
          .catch(() => {});
        return;
      }

      const inc = realtimeAlert.incident;
      const alt = realtimeAlert.alert;
      const sysId = alt?.system_id || inc?.system_id || inc?.lab_system?.system_id || 'PC-14';
      const stuName = alt?.student_name || inc?.student?.full_name || 'Student';
      const sev = inc?.severity || alt?.risk_level || 'HIGH';
      const att = inc?.plain_english_summary || alt?.alert_message || 'Suspicious examination activity intercepted';

      setBannerAlert({
        systemId: sysId,
        studentName: stuName,
        severity: sev.toUpperCase(),
        attempt: att
      });

      // Update the specific workstation in state
      setLabSystems(prev =>
        prev.map(s => {
          if (s.system_id === sysId) {
            return {
              ...s,
              status: sev.toLowerCase() === 'critical' || sev.toLowerCase() === 'high' ? 'violation' : 'suspicious',
              activeIncident: inc
            };
          }
          return s;
        })
      );
      // Refresh incidents
      apiGetAcademicIncidents().then(setIncidents).catch(console.error);
    }
  }, [realtimeAlert]);

  // Demo simulation milestones
  const toggleDemo = () => {
    if (demoRunning) {
      clearInterval(demoTimerRef.current);
      setDemoRunning(false);
    } else {
      setDemoRunning(true);
      demoTimerRef.current = setInterval(() => {
        setDemoSecond(prev => {
          const next = prev + 1;
          if (next === 3) {
            apiTriggerScenario('EXAM_AI_CHEATING').then(() => fetchData()).catch(console.error);
          } else if (next === 8) {
            apiTriggerScenario('EXAM_FAILED_LOGINS').then(() => fetchData()).catch(console.error);
          } else if (next === 15) {
            apiTriggerScenario('PC22_USB_STORAGE').then(() => fetchData()).catch(console.error);
          } else if (next === 22) {
            apiTriggerScenario('PC14_APK_DOWNLOAD').then(() => fetchData()).catch(console.error);
          } else if (next === 28) {
            apiTriggerScenario('PC07_ADMIN_LOGIN').then(() => fetchData()).catch(console.error);
          } else if (next >= 35) {
            clearInterval(demoTimerRef.current);
            setDemoRunning(false);
            return 35;
          }
          return next;
        });
      }, 1000);
    }
  };

  const handleTriggerScenario = async (scenarioKey: string, label: string) => {
    try {
      showNotification(`Triggering simulated scenario: ${label}...`);
      await apiTriggerScenario(scenarioKey);
      await fetchData();
      showNotification(`Scenario '${label}' successfully injected into telemetry.`);
    } catch (err: any) {
      showNotification(`Failed to trigger scenario: ${err.message}`, 'error');
    }
  };

  const handleResetLab = async () => {
    if (demoTimerRef.current) clearInterval(demoTimerRef.current);
    setDemoRunning(false);
    setDemoSecond(0);
    setBannerAlert(null);
    try {
      await apiResetSimulation();
      await fetchData();
      showNotification('Laboratory state reset. All workstations restored to Compliant.');
    } catch (err: any) {
      showNotification(`Reset error: ${err.message}`, 'error');
    }
  };

  // Domain Management
  const handleAddDomain = async () => {
    const domain = newDomainInput.trim().toLowerCase();
    if (!domain) return;
    if (restrictedDomains.includes(domain)) {
      showNotification('Domain is already restricted', 'error');
      return;
    }
    const updated = [...restrictedDomains, domain];
    try {
      await apiUpdateRestrictedDomains(updated);
      setRestrictedDomains(updated);
      setNewDomainInput('');
      showNotification(`Added '${domain}' to institutional restricted domains`);
    } catch (err: any) {
      showNotification(`Failed to update domains: ${err.message}`, 'error');
    }
  };

  const handleRemoveDomain = async (domainToRemove: string) => {
    const updated = restrictedDomains.filter(d => d !== domainToRemove);
    try {
      await apiUpdateRestrictedDomains(updated);
      setRestrictedDomains(updated);
      showNotification(`Removed '${domainToRemove}' from restrictions`);
    } catch (err: any) {
      showNotification(`Failed to remove domain: ${err.message}`, 'error');
    }
  };

  // Metrics Calculations
  const totalDesks = labSystems.length || 30;
  const violationCount = labSystems.filter((s) => s.status === 'violation').length;
  const suspiciousCount = labSystems.filter((s) => s.status === 'suspicious').length;
  const lockedCount = labSystems.filter((s) => s.status === 'locked').length;
  const normalCount = Math.max(0, totalDesks - (violationCount + suspiciousCount + lockedCount));
  const activeExam = examSessions.find(s => s.status === 'active');

  // Filtered Systems
  const filteredSystems = labSystems.filter((sys) => {
    const student = sys.assignedStudent;
    const matchesSearch =
      !searchQuery ||
      sys.system_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sys.ip_address.includes(searchQuery) ||
      (sys.hostname && sys.hostname.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (student?.name && student.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (student?.rollNumber && student.rollNumber.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    if (filterStatus === 'normal') return sys.status === 'in_exam' || sys.status === 'compliant' || sys.status === 'online';
    if (filterStatus === 'suspicious') return sys.status === 'suspicious';
    if (filterStatus === 'violation') return sys.status === 'violation';
    if (filterStatus === 'locked') return sys.status === 'locked';

    return true;
  });

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-7xl mx-auto font-sans text-content-primary">
      {/* 1. ACADEMIC DASHBOARD HEADER */}
      <div className="bg-white border border-border rounded-xl p-5 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[18px] sm:text-[22px] font-bold text-content-primary flex items-center gap-2.5">
              <span className="p-2 rounded-lg bg-brand-50 text-brand-primary border border-brand-200/70">
                <GraduationCap className="w-5 h-5" />
              </span>
              <span>Academic Guardian – Examination &amp; Lab Security</span>
            </h1>
            <span className="text-[11px] font-semibold uppercase px-2.5 py-0.5 rounded-md bg-brand-50 text-brand-primary border border-brand-200">
              Exam Sentinel
            </span>
          </div>
          <p className="text-[13px] sm:text-[14px] text-content-secondary mt-1">
            Presidency University • School of Information Science • Computer Lab 304 (MCA Wing)
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-[12px] sm:text-[13px] text-content-secondary">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-content-tertiary" />
              <span>Session:</span>
              <strong className="text-content-primary font-semibold">
                {activeExam ? `${activeExam.subject_code} - ${activeExam.title}` : 'No Active Exam Session'}
              </strong>
            </span>
            <span className="text-content-tertiary hidden sm:inline">•</span>
            <span className="flex items-center gap-1.5 text-status-success font-semibold">
              <span className="w-2 h-2 rounded-full bg-status-success" />
              <span>Invigilation Active ({labSystems.length} Terminals)</span>
            </span>
          </div>
        </div>

        {/* Action Controls & Demo Engine */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={toggleDemo}
            className={`inline-flex items-center gap-2 h-10 px-4 rounded-lg text-[13px] font-semibold transition-colors duration-150 shadow-2xs ${
              demoRunning
                ? 'bg-status-warning text-white hover:bg-status-warning/90'
                : 'bg-brand-primary text-white hover:bg-brand-primary/90'
            }`}
          >
            {demoRunning ? (
              <>
                <Pause className="w-4 h-4" />
                <span>Simulating... ({35 - demoSecond}s)</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                <span>Run Demo Script</span>
              </>
            )}
          </button>

          <button
            onClick={handleResetLab}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg bg-white hover:bg-surface-subtle border border-border text-content-secondary hover:text-content-primary text-[13px] font-semibold transition-colors duration-150"
            title="Reset laboratory systems to clean normal state"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Demo</span>
          </button>

          <button
            onClick={() => {
              if (onOpenAuditReport) onOpenAuditReport();
              else setShowReportModal(true);
            }}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg bg-white hover:bg-surface-subtle border border-border text-content-primary text-[13px] font-semibold transition-colors duration-150"
          >
            <Download className="w-4 h-4 text-brand-primary" />
            <span>Lab Violation Report</span>
          </button>
        </div>
      </div>

      {/* 2. DEMONSTRATION EVALUATION BAR (5 Sample Test Scenarios) */}
      <div className="bg-white border border-border rounded-lg p-3.5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-2">
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
            SIMULATED EVALUATION
          </span>
          <span className="font-semibold text-content-primary">Quick Demonstration Scenarios:</span>
          <span className="text-content-tertiary hidden sm:inline">(Injects realistic security telemetry with [SIMULATED] tags)</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => handleTriggerScenario('EXAM_FAILED_LOGINS', 'Repeated Failed Logins (PC-08)')}
            className="px-2.5 py-1 rounded bg-surface-subtle hover:bg-border text-content-primary text-[11px] font-medium border border-border transition"
            title="Category A: Repeated failed logins"
          >
            1. Failed Logins (PC-08)
          </button>
          <button
            onClick={() => handleTriggerScenario('PC07_ADMIN_LOGIN', 'Admin Portal Brute-Force (PC-07)')}
            className="px-2.5 py-1 rounded bg-surface-subtle hover:bg-border text-content-primary text-[11px] font-medium border border-border transition"
            title="Category D: Unauthorized admin portal access"
          >
            2. Admin Brute-Force (PC-07)
          </button>
          <button
            onClick={() => handleTriggerScenario('EXAM_AI_CHEATING', 'ChatGPT Access (PC-12)')}
            className="px-2.5 py-1 rounded bg-surface-subtle hover:bg-border text-content-primary text-[11px] font-medium border border-border transition"
            title="Category C: Restricted AI tool access"
          >
            3. AI Access (PC-12)
          </button>
          <button
            onClick={() => handleTriggerScenario('PC22_USB_STORAGE', 'Unauthorized USB (PC-22)')}
            className="px-2.5 py-1 rounded bg-surface-subtle hover:bg-border text-content-primary text-[11px] font-medium border border-border transition"
            title="Category F: Unauthorized USB mass storage"
          >
            4. USB Storage (PC-22)
          </button>
          <button
            onClick={() => handleTriggerScenario('PC14_APK_DOWNLOAD', 'Forbidden APK Download (PC-14)')}
            className="px-2.5 py-1 rounded bg-surface-subtle hover:bg-border text-content-primary text-[11px] font-medium border border-border transition"
            title="Category E: Suspicious executable download"
          >
            5. Forbidden APK (PC-14)
          </button>
          <button
            onClick={() => handleTriggerScenario('PC03_NMAP_SCAN', 'Subnet Port Scan (PC-03)')}
            className="px-2.5 py-1 rounded bg-surface-subtle hover:bg-border text-content-primary text-[11px] font-medium border border-border transition"
            title="Category G: Suspicious network scanning"
          >
            6. Nmap Scan (PC-03)
          </button>
        </div>
      </div>

      {/* Feedback Toast */}
      {feedbackMsg && (
        <div
          className={`p-3 rounded-lg text-xs font-medium border flex items-center justify-between ${
            feedbackMsg.type === 'error'
              ? 'bg-status-critical/10 text-status-critical border-status-critical/30'
              : 'bg-status-success/10 text-status-success border-status-success/30'
          }`}
        >
          <span>{feedbackMsg.text}</span>
          <button onClick={() => setFeedbackMsg(null)} className="text-content-tertiary hover:text-content-primary">
            ✕
          </button>
        </div>
      )}

      {/* 3. REAL-TIME ALERT NOTIFICATION BANNER (IF ACTIVE) */}
      {bannerAlert && (
        <div className="p-3.5 bg-status-critical/10 border border-status-critical/30 rounded-lg flex items-center justify-between text-xs animate-in fade-in duration-200">
          <div className="flex items-center space-x-3">
            <span className="p-1.5 rounded-md bg-status-critical text-white shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </span>
            <div>
              <span className="font-semibold text-status-critical mr-2">
                [{bannerAlert.severity}] Workstation {bannerAlert.systemId} Flagged:
              </span>
              <span className="text-content-primary">
                Candidate <span className="font-medium">{bannerAlert.studentName}</span>: {bannerAlert.attempt}
              </span>
            </div>
          </div>
          <button
            onClick={() => {
              const matched = labSystems.find((s) => s.system_id === bannerAlert.systemId);
              if (matched) setInspectedSystem(matched);
            }}
            className="px-2.5 py-1 bg-white hover:bg-surface-subtle text-status-critical border border-status-critical/30 rounded text-xs font-medium transition shrink-0 ml-3 shadow-xs"
          >
            Review Evidence
          </button>
        </div>
      )}

      {/* 4. CLEAN HORIZONTAL SUMMARY SECTION */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-white border border-border rounded-xl p-4 shadow-card transition-shadow duration-150 hover:shadow-card-hover">
          <p className="text-[12px] font-semibold text-content-tertiary uppercase tracking-wider">Total Registered</p>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className="text-[22px] font-bold text-content-primary">{loading ? '—' : students.length}</span>
            <span className="text-[12px] text-content-secondary font-medium">Students</span>
          </div>
          <p className="text-[12px] text-content-tertiary mt-1">Total lab roster</p>
        </div>

        <div className="bg-white border border-border rounded-xl p-4 shadow-card transition-shadow duration-150 hover:shadow-card-hover">
          <p className="text-[12px] font-semibold text-content-tertiary uppercase tracking-wider">Connected Desks</p>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className="text-[22px] font-bold text-content-primary">{loading ? '—' : labSystems.length}</span>
            <span className="text-[12px] text-status-success font-semibold">Online</span>
          </div>
          <p className="text-[12px] text-content-tertiary mt-1">Live agent connectivity</p>
        </div>

        <div className="bg-white border border-border rounded-xl p-4 shadow-card transition-shadow duration-150 hover:shadow-card-hover">
          <p className="text-[12px] font-semibold text-content-tertiary uppercase tracking-wider">Normal Systems</p>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className="text-[22px] font-bold text-status-success">{loading ? '—' : normalCount}</span>
            <span className="text-[12px] text-content-secondary font-medium">Compliant</span>
          </div>
          <p className="text-[12px] text-content-tertiary mt-1">Zero security flags</p>
        </div>

        <div className="bg-white border border-border rounded-xl p-4 shadow-card transition-shadow duration-150 hover:shadow-card-hover">
          <p className="text-[12px] font-semibold text-content-tertiary uppercase tracking-wider">Attention Needed</p>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className={`text-[22px] font-bold ${suspiciousCount > 0 ? 'text-status-warning' : 'text-content-primary'}`}>
              {loading ? '—' : suspiciousCount}
            </span>
            <span className="text-[12px] text-content-secondary font-medium">Anomalous</span>
          </div>
          <p className="text-[12px] text-content-tertiary mt-1">Invigilator review</p>
        </div>

        <div className="bg-white border border-border rounded-xl p-4 shadow-card transition-shadow duration-150 hover:shadow-card-hover">
          <p className="text-[12px] font-semibold text-content-tertiary uppercase tracking-wider">Open Incidents</p>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className={`text-[22px] font-bold ${violationCount > 0 ? 'text-status-critical' : 'text-content-primary'}`}>
              {loading ? '—' : violationCount}
            </span>
            <span className="text-[12px] text-content-secondary font-medium">Violations</span>
          </div>
          <p className="text-[12px] text-content-tertiary mt-1">Active breaches</p>
        </div>

        <div className="bg-white border border-border rounded-xl p-4 shadow-card transition-shadow duration-150 hover:shadow-card-hover">
          <p className="text-[12px] font-semibold text-content-tertiary uppercase tracking-wider">Locked Systems</p>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className={`text-[22px] font-bold ${lockedCount > 0 ? 'text-status-critical' : 'text-content-primary'}`}>
              {loading ? '—' : lockedCount}
            </span>
            <span className="text-[12px] text-content-secondary font-medium">Isolated</span>
          </div>
          <p className="text-[12px] text-content-tertiary mt-1">Restricted workstations</p>
        </div>
      </div>

      {/* 5. NAVIGATION VIEW TABS */}
      <div className="flex items-center justify-between border-b border-border pb-2 flex-wrap gap-2">
        <div className="flex items-center space-x-1 bg-surface-subtle p-0.5 rounded-lg border border-border flex-wrap">
          <button
            onClick={() => setActiveTab('live-monitoring')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
              activeTab === 'live-monitoring'
                ? 'bg-white text-brand-primary shadow-xs font-semibold'
                : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            Live Endpoint Monitoring
          </button>

          <button
            onClick={() => setActiveTab('seating')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
              activeTab === 'seating'
                ? 'bg-white text-brand-primary shadow-xs font-semibold'
                : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            Laboratory Seating Map (30 PCs)
          </button>

          <button
            onClick={() => setActiveTab('activity')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
              activeTab === 'activity'
                ? 'bg-white text-brand-primary shadow-xs font-semibold'
                : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            Examination Activity Log
          </button>

          <button
            onClick={() => setActiveTab('workstations')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
              activeTab === 'workstations'
                ? 'bg-white text-brand-primary shadow-xs font-semibold'
                : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            Lab Workstations Directory
          </button>

          <button
            onClick={() => setActiveTab('students')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
              activeTab === 'students'
                ? 'bg-white text-brand-primary shadow-xs font-semibold'
                : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            Students & Seating Roster
          </button>

          <button
            onClick={() => setActiveTab('sessions')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
              activeTab === 'sessions'
                ? 'bg-white text-brand-primary shadow-xs font-semibold'
                : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            Examination Sessions
          </button>

          <button
            onClick={() => setActiveTab('ai-monitoring')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
              activeTab === 'ai-monitoring'
                ? 'bg-white text-brand-primary shadow-xs font-semibold'
                : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            Restricted AI Monitoring
          </button>

          <button
            onClick={() => setActiveTab('incidents')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
              activeTab === 'incidents'
                ? 'bg-white text-brand-primary shadow-xs font-semibold'
                : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            Incident Investigation ({incidents.length})
          </button>
        </div>

        {/* Global Filter / Search controls for tables and maps */}
        <div className="flex items-center space-x-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-content-tertiary absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search candidate, PC ID, roll..."
              className="pl-8 pr-3 py-1 text-xs bg-white border border-border rounded-md text-content-primary placeholder-content-tertiary focus:outline-none focus:border-brand-primary w-48 sm:w-60"
            />
          </div>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            className="text-xs bg-white border border-border rounded-md px-2.5 py-1 text-content-secondary focus:outline-none focus:border-brand-primary"
          >
            <option value="ALL">All Statuses</option>
            <option value="normal">Normal</option>
            <option value="suspicious">Suspicious</option>
            <option value="violation">Incident Detected</option>
            <option value="locked">Locked</option>
          </select>
        </div>
      </div>

      {/* 6. TAB VIEW: LIVE REAL ENDPOINT MONITORING */}
      {activeTab === 'live-monitoring' && user?.role !== 'Student' && (
        <LiveMonitoringPanel onNotify={showNotification} onRefreshParent={fetchData} />
      )}

      {/* 6b. STUDENT SELF-SERVICE PORTAL NOTICE */}
      {user?.role === 'Student' && studentPortalData && (
        <div className="bg-white border border-border rounded-lg p-5 space-y-3">
          <h3 className="text-sm font-semibold text-content-primary">Student Security & Session Portal</h3>
          <p className="text-xs text-content-secondary">
            Signed in as <strong>{studentPortalData.user?.fullName}</strong> ({studentPortalData.user?.email}).
            University passwords are never stored in CyberMind. Recent authentication audit activity for your account:
          </p>
          <div className="border border-border rounded divide-y divide-border text-xs max-h-48 overflow-y-auto">
            {(studentPortalData.recentAuthAuditEvents || []).map((ev: any) => (
              <div key={ev.id} className="px-3 py-2 flex items-center justify-between">
                <span className="font-mono font-medium">{ev.action}</span>
                <span className="text-content-tertiary">{ev.ip_address} • {new Date(ev.timestamp).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. TAB VIEW: SEATING MAP */}
      {activeTab === 'seating' && user?.role !== 'Student' && (
        <div className="space-y-4">
          <div className="bg-white border border-border rounded-lg p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-border">
              <div className="flex flex-wrap items-center gap-2">
                <Laptop className="w-4 h-4 text-brand-primary" />
                <span className="font-semibold text-content-primary text-xs">
                  2D Computer Laboratory Seating Layout (Computer Lab 304 - {labSystems.length || 30} Workstations)
                </span>
                <span className="text-[10px] text-content-tertiary">
                  Click any workstation to open invigilator inspection drawer
                </span>
              </div>

              {/* Status Legend + Add Demo PC */}
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-content-secondary">
                <div className="flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-status-success" />
                  <span>Normal</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-status-warning" />
                  <span>Suspicious</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-status-critical" />
                  <span>Incident</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <Lock className="w-3 h-3 text-status-critical" />
                  <span>Locked</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      setDemoPcTokenInfo(null);
                      setCopiedDemoCmd(false);
                      setShowAddDemoPcModal(true);
                      try {
                        const info = await apiGetNetworkInfo();
                        setLanInfo(info);
                        setCustomServerUrl(info?.recommendedAgentServerUrl || '');
                      } catch {
                        setLanInfo(null);
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-brand-primary text-white hover:bg-brand-primary/90 rounded-md text-[11px] font-medium transition shadow-xs whitespace-nowrap"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Demo PC</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowConnectionGuideModal(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-white text-brand-primary border border-brand-200 hover:bg-brand-50 rounded-md text-[11px] font-medium transition shadow-xs whitespace-nowrap"
                  >
                    <BookOpen className="w-3 h-3" />
                    <span>Connection Guide</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Teacher's Podium / Invigilator Front Console */}
            <div className="mb-4 p-3.5 rounded-lg bg-surface-subtle border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px] text-content-secondary">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-sm bg-brand-primary shrink-0" />
                <span className="font-semibold text-content-primary">Examiner Station • Lab 304 Podium</span>
                <span className="text-content-tertiary hidden sm:inline">|</span>
                <span className="hidden sm:inline text-content-secondary">Invigilator: Dr. S. Mukherjee</span>
              </div>
              <div className="flex items-center gap-2.5 text-[12px]">
                <span className="inline-block w-2 h-2 rounded-full bg-status-success" />
                <span className="font-mono text-content-secondary font-medium">Gateway: 10.0.4.1</span>
                <span className="text-content-tertiary">•</span>
                <span className="text-brand-primary font-semibold">Front of Classroom</span>
              </div>
            </div>

            {/* 30-PC + Registered Demo PCs Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {[...filteredSystems]
                .sort((a, b) => {
                  const aReal = a.data_source === 'real_agent' ? 0 : 1;
                  const bReal = b.data_source === 'real_agent' ? 0 : 1;
                  if (aReal !== bReal) return aReal - bReal;
                  return String(a.system_id).localeCompare(String(b.system_id));
                })
                .map((sys) => {
                const isRealAgent = sys.data_source === 'real_agent';

                if (isRealAgent) {
                  const isOnlineReal = sys.connection_status === 'online';
                  const isRevoked = sys.approval_status === 'revoked';
                  const latestLabel = sys.latestEvent?.label;
                  const realBadge = isRevoked
                    ? 'Revoked'
                    : latestLabel
                    ? latestLabel
                    : isOnlineReal
                    ? 'Online'
                    : 'Offline';

                  return (
                    <button
                      key={sys.id || sys.system_id}
                      onClick={() => setInspectedSystem(sys)}
                      className={`p-3.5 rounded-xl border-2 text-left transition-all duration-150 bg-white shadow-card hover:shadow-card-hover flex flex-col justify-between min-h-[136px] group relative overflow-hidden ${
                        isRevoked
                          ? 'border-status-critical/50 bg-status-criticalBg/20'
                          : isOnlineReal
                          ? 'border-brand-primary/50 hover:border-brand-primary'
                          : 'border-slate-300 hover:border-brand-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between pb-1 gap-1">
                          <div className="flex items-center gap-1 min-w-0">
                            <Monitor className="w-3.5 h-3.5 text-brand-primary shrink-0" />
                            <span className="font-mono font-bold text-content-primary text-[11px] whitespace-nowrap group-hover:text-brand-primary">
                              {sys.system_id}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-[8px] font-semibold uppercase px-1 py-0.5 rounded bg-brand-50 text-brand-primary border border-brand-200 whitespace-nowrap">
                              REAL
                            </span>
                            <span
                              className={`inline-block rounded-full h-2 w-2 ${
                                isOnlineReal ? 'bg-status-success' : 'bg-slate-400'
                              }`}
                            />
                          </div>
                        </div>

                        <div className="mt-1 space-y-0.5">
                          <p className="font-semibold text-content-primary text-[11px] truncate" title={sys.hostname}>
                            {sys.hostname || 'Awaiting Agent'}
                          </p>
                          <p className="text-[10px] text-content-secondary truncate" title={sys.os_info}>
                            {sys.os_info || 'Windows Pending'}
                          </p>
                          <p className="font-mono text-[10px] text-content-tertiary truncate">
                            {sys.last_heartbeat
                              ? `HB: ${new Date(sys.last_heartbeat).toLocaleTimeString()}`
                              : 'No heartbeat yet'}
                          </p>
                        </div>
                      </div>

                      <div className="pt-1.5 mt-1.5 border-t border-border/80 space-y-1">
                        <div className="text-brand-primary font-mono text-[10px] truncate" title={sys.last_ip || sys.ip_address}>
                          {sys.last_ip || sys.ip_address || 'Pending IP'}
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[9px] text-content-tertiary uppercase">
                            {isOnlineReal ? 'Online' : 'Offline'}
                          </span>
                          <span
                            className={`font-semibold text-[9px] px-1.5 py-0.5 rounded truncate max-w-[120px] ${
                              isRevoked
                                ? 'bg-status-criticalBg text-status-critical border border-status-criticalBorder'
                                : isOnlineReal
                                ? 'bg-status-successBg text-status-success border border-status-successBorder'
                                : 'bg-slate-100 text-content-secondary border border-border'
                            }`}
                            title={realBadge}
                          >
                            {realBadge}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                }

                const student = sys.assignedStudent;
                const isViolation = sys.status === 'violation';
                const isSuspicious = sys.status === 'suspicious';
                const isLocked = sys.status === 'locked';

                let cardBorder = 'border-border hover:border-brand-300';
                let statusBadgeBg = 'bg-status-success';
                let statusText = 'Normal';

                if (isLocked) {
                  cardBorder = 'border-status-critical/60 bg-status-criticalBg/30';
                  statusBadgeBg = 'bg-status-critical';
                  statusText = 'Locked';
                } else if (isViolation) {
                  cardBorder = 'border-status-critical bg-status-criticalBg/40 ring-1 ring-status-critical/30';
                  statusBadgeBg = 'bg-status-critical';
                  statusText = 'Incident';
                } else if (isSuspicious) {
                  cardBorder = 'border-status-warning bg-status-warningBg/40 ring-1 ring-status-warning/30';
                  statusBadgeBg = 'bg-status-warning';
                  statusText = 'Review';
                }

                return (
                  <button
                    key={sys.id || sys.system_id}
                    onClick={() => setInspectedSystem(sys)}
                    className={`p-3.5 rounded-xl border text-left transition-all duration-150 bg-white shadow-card hover:shadow-card-hover ${cardBorder} flex flex-col justify-between min-h-[136px] group relative overflow-hidden`}
                  >
                    <div>
                      <div className="flex items-center justify-between pb-1">
                        <div className="flex items-center gap-1.5">
                          <Monitor className="w-4 h-4 text-brand-primary/80 group-hover:text-brand-primary transition-colors duration-150" />
                          <span className="font-mono font-bold text-content-primary text-[13px] group-hover:text-brand-primary transition-colors duration-150">
                            {sys.system_id}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {isLocked && <Lock className="w-3.5 h-3.5 text-status-critical" />}
                          <span className={`inline-block rounded-full h-2 w-2 ${statusBadgeBg}`} />
                        </div>
                      </div>

                      {/* Student Avatar + Info */}
                      <div className="mt-2 flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-brand-50 text-brand-primary font-semibold text-[11px] flex items-center justify-center shrink-0 border border-brand-200">
                          {student?.name ? student.name.charAt(0).toUpperCase() : 'V'}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-content-primary text-[13px] truncate leading-tight">
                            {student?.name || 'Vacant Desk'}
                          </p>
                          <p className="font-mono text-[11px] text-content-tertiary truncate">
                            {student?.rollNumber || 'Unassigned'}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 mt-2 border-t border-border/80 flex items-center justify-between gap-1.5">
                      <span className="text-content-secondary font-mono text-[11px] truncate min-w-0" title={sys.ip_address}>
                        {sys.ip_address}
                      </span>
                      <span
                        className={`font-semibold uppercase tracking-wide text-[10px] px-1.5 py-0.5 rounded shrink-0 whitespace-nowrap ${
                          isViolation || isLocked
                            ? 'bg-status-criticalBg text-status-critical border border-status-criticalBorder'
                            : isSuspicious
                            ? 'bg-status-warningBg text-status-warning border border-status-warningBorder'
                            : 'bg-status-successBg text-status-success border border-status-successBorder'
                        }`}
                      >
                        {statusText}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 7. TAB VIEW: EXAMINATION ACTIVITY TABLE */}
      {activeTab === 'activity' && (
        <div className="bg-white border border-border rounded-lg shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border flex items-center justify-between bg-surface-subtle">
            <span className="font-semibold text-content-primary text-xs">
              Live Examination Activity Telemetry Log
            </span>
            <span className="text-[11px] text-content-tertiary">
              Showing {filteredSystems.length} records
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-content-secondary">
              <thead className="bg-surface-subtle text-content-tertiary font-semibold uppercase text-[10px] border-b border-border">
                <tr>
                  <th className="py-2.5 px-4">Time</th>
                  <th className="py-2.5 px-4">Candidate</th>
                  <th className="py-2.5 px-4">Roll Number</th>
                  <th className="py-2.5 px-4">System ID</th>
                  <th className="py-2.5 px-4">Observed Activity</th>
                  <th className="py-2.5 px-4">Severity</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredSystems.map((sys, idx) => {
                  const student = sys.assignedStudent;
                  const isViolation = sys.status === 'violation';
                  const isSuspicious = sys.status === 'suspicious';
                  const isLocked = sys.status === 'locked';

                  let riskBadge = (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-status-success/15 text-status-success">
                      Normal
                    </span>
                  );
                  if (isLocked || isViolation) {
                    riskBadge = (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-status-critical/15 text-status-critical">
                        Critical
                      </span>
                    );
                  } else if (isSuspicious) {
                    riskBadge = (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-status-warning/15 text-status-warning">
                        Medium
                      </span>
                    );
                  }

                  return (
                    <tr key={sys.id || idx} className="hover:bg-surface-subtle transition">
                      <td className="py-2.5 px-4 font-mono text-[11px] text-content-tertiary">
                        {new Date(Date.now() - idx * 45000).toLocaleTimeString()}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-content-primary">
                        {student?.name || 'Vacant'}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px]">
                        {student?.rollNumber || 'N/A'}
                      </td>
                      <td className="py-2.5 px-4 font-mono font-semibold text-content-primary">
                        {sys.system_id}
                      </td>
                      <td className="py-2.5 px-4">
                        {sys.recent_activity || 'Standard IDE compilation'}
                      </td>
                      <td className="py-2.5 px-4">{riskBadge}</td>
                      <td className="py-2.5 px-4">
                        <span className="text-[11px] text-content-secondary">
                          {isViolation ? 'Incident Detected' : isSuspicious ? 'Flagged for Review' : isLocked ? 'Locked' : 'Normal'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          onClick={() => setInspectedSystem(sys)}
                          className="px-2.5 py-1 rounded bg-white hover:bg-surface-subtle border border-border text-brand-primary text-xs font-medium transition"
                        >
                          Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 8. TAB VIEW: LAB WORKSTATIONS DIRECTORY */}
      {activeTab === 'workstations' && (
        <div className="space-y-4">
          <div className="bg-white border border-border rounded-lg shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border flex items-center justify-between bg-surface-subtle">
              <div>
                <span className="font-semibold text-content-primary text-xs">
                  Registered Laboratory Workstations (Computer Lab 304)
                </span>
                <p className="text-[11px] text-content-tertiary">
                  Manage physical hardware, hostnames, IP allocations, and connection statuses
                </p>
              </div>
              <button
                onClick={() => setShowAddWorkstationModal(true)}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-brand-primary text-white hover:bg-brand-primary/90 rounded-md text-xs font-medium transition shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Register Workstation</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-content-secondary">
                <thead className="bg-surface-subtle text-content-tertiary font-semibold uppercase text-[10px] border-b border-border">
                  <tr>
                    <th className="py-2.5 px-4">System ID</th>
                    <th className="py-2.5 px-4">Hostname</th>
                    <th className="py-2.5 px-4">IP Address</th>
                    <th className="py-2.5 px-4">MAC Address</th>
                    <th className="py-2.5 px-4">Location</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4">Assigned Candidate</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredSystems.map((ws) => {
                    const student = ws.assignedStudent;
                    const isLocked = ws.status === 'locked';

                    return (
                      <tr key={ws.id} className="hover:bg-surface-subtle transition">
                        <td className="py-2.5 px-4 font-mono font-semibold text-content-primary">
                          {ws.system_id}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[11px] text-content-secondary">
                          {ws.hostname || `${ws.system_id}.presidency.local`}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[11px] text-brand-primary">
                          {ws.ip_address}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[11px] text-content-tertiary">
                          {ws.mac_address || '00:1A:2B:3C:4D:--'}
                        </td>
                        <td className="py-2.5 px-4 text-content-secondary">
                          {ws.lab_name || 'Lab 304'}
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                              isLocked
                                ? 'bg-status-critical/15 text-status-critical'
                                : ws.status === 'violation'
                                ? 'bg-status-critical/15 text-status-critical'
                                : ws.status === 'suspicious'
                                ? 'bg-status-warning/15 text-status-warning'
                                : 'bg-status-success/15 text-status-success'
                            }`}
                          >
                            {ws.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-content-primary">
                          {student?.name ? (
                            <span>
                              {student.name} <span className="text-content-tertiary">({student.rollNumber})</span>
                            </span>
                          ) : (
                            <span className="text-content-tertiary italic">Unassigned</span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-right space-x-1.5">
                          <button
                            onClick={async () => {
                              try {
                                await apiToggleWorkstationLock({ systemId: ws.system_id, lock: !isLocked });
                                showNotification(`${ws.system_id} ${!isLocked ? 'Locked' : 'Unlocked'}`);
                                fetchData();
                              } catch (err: any) {
                                showNotification(err.message, 'error');
                              }
                            }}
                            className={`p-1 rounded border text-xs transition ${
                              isLocked
                                ? 'border-status-success/40 text-status-success hover:bg-status-success/10'
                                : 'border-status-critical/40 text-status-critical hover:bg-status-critical/10'
                            }`}
                            title={isLocked ? 'Unlock Workstation' : 'Remote Lock Workstation'}
                          >
                            {isLocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            onClick={() => setEditingWorkstation(ws)}
                            className="p-1 rounded border border-border text-content-secondary hover:text-content-primary hover:bg-white text-xs transition"
                            title="Edit Workstation"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={async () => {
                              if (confirm(`Are you sure you want to delete workstation ${ws.system_id}?`)) {
                                try {
                                  await apiDeleteWorkstation(ws.id);
                                  showNotification(`Workstation ${ws.system_id} deleted`);
                                  fetchData();
                                } catch (err: any) {
                                  showNotification(err.message, 'error');
                                }
                              }
                            }}
                            className="p-1 rounded border border-border text-status-critical hover:bg-status-critical/10 text-xs transition"
                            title="Delete Workstation"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 9. TAB VIEW: STUDENTS & SEATING ROSTER */}
      {activeTab === 'students' && (
        <div className="space-y-4">
          <div className="bg-white border border-border rounded-lg shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border flex items-center justify-between bg-surface-subtle">
              <div>
                <span className="font-semibold text-content-primary text-xs">
                  Student Directory & Examination Seating Roster
                </span>
                <p className="text-[11px] text-content-tertiary">
                  Verified student profiles, institutional registration numbers, and workstation seating assignments
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={async () => {
                    try {
                      const hist = await apiGetAssignmentHistory();
                      setAssignmentHistoryList(hist);
                      setShowAssignmentHistoryModal(true);
                    } catch (err: any) {
                      showNotification(`Could not fetch history: ${err.message}`, 'error');
                    }
                  }}
                  className="px-3 py-1.5 bg-white border border-border hover:bg-surface-subtle text-content-secondary rounded-md text-xs font-medium transition shadow-xs"
                >
                  Assignment History
                </button>
                <button
                  onClick={() => setShowAddStudentModal(true)}
                  className="flex items-center space-x-1.5 px-3 py-1.5 bg-brand-primary text-white hover:bg-brand-primary/90 rounded-md text-xs font-medium transition shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Student</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-content-secondary">
                <thead className="bg-surface-subtle text-content-tertiary font-semibold uppercase text-[10px] border-b border-border">
                  <tr>
                    <th className="py-2.5 px-4">Candidate Name</th>
                    <th className="py-2.5 px-4">Roll Number</th>
                    <th className="py-2.5 px-4">University Reg No</th>
                    <th className="py-2.5 px-4">Department</th>
                    <th className="py-2.5 px-4">Semester</th>
                    <th className="py-2.5 px-4">Assigned Seat</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {students.map((stu) => {
                    const assignedPC = labSystems.find(s => s.assignedStudent?.rollNumber === stu.roll_number);

                    return (
                      <tr key={stu.id} className="hover:bg-surface-subtle transition">
                        <td className="py-2.5 px-4 font-medium text-content-primary">
                          {stu.full_name}
                        </td>
                        <td className="py-2.5 px-4 font-mono font-semibold text-brand-primary">
                          {stu.roll_number}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[11px] text-content-secondary">
                          {stu.university_reg_no}
                        </td>
                        <td className="py-2.5 px-4 text-content-secondary">
                          {stu.department} ({stu.course || 'MCA'})
                        </td>
                        <td className="py-2.5 px-4 text-content-secondary">
                          Sem {stu.semester}
                        </td>
                        <td className="py-2.5 px-4">
                          {assignedPC ? (
                            <span className="px-2 py-0.5 rounded bg-brand-primary/10 text-brand-primary font-mono font-semibold text-xs border border-brand-primary/20">
                              {assignedPC.system_id}
                            </span>
                          ) : (
                            <span className="text-content-tertiary italic">Unassigned</span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-right space-x-1.5">
                          <button
                            onClick={() => {
                              setSeatAssignmentData({ studentId: stu.id, systemId: assignedPC?.id || '' });
                              setShowAssignSeatModal(true);
                            }}
                            className="px-2.5 py-1 rounded bg-white hover:bg-surface-subtle border border-border text-brand-primary text-xs font-medium transition"
                          >
                            Assign Desk
                          </button>
                          <button
                            onClick={() => setEditingStudent(stu)}
                            className="p-1 rounded border border-border text-content-secondary hover:text-content-primary hover:bg-white text-xs transition"
                            title="Edit Student"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={async () => {
                              if (confirm(`Remove student ${stu.full_name} (${stu.roll_number})?`)) {
                                try {
                                  await apiDeleteStudent(stu.id);
                                  showNotification(`Student ${stu.full_name} removed`);
                                  fetchData();
                                } catch (err: any) {
                                  showNotification(err.message, 'error');
                                }
                              }
                            }}
                            className="p-1 rounded border border-border text-status-critical hover:bg-status-critical/10 text-xs transition"
                            title="Remove Student"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 10. TAB VIEW: EXAMINATION SESSIONS */}
      {activeTab === 'sessions' && (
        <div className="space-y-4">
          <div className="bg-white border border-border rounded-lg shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border flex items-center justify-between bg-surface-subtle">
              <div>
                <span className="font-semibold text-content-primary text-xs">
                  Configured Examination Sessions & Invigilation Schedules
                </span>
                <p className="text-[11px] text-content-tertiary">
                  Examination-specific policies and network boundaries apply strictly during active exam windows
                </p>
              </div>
              <button
                onClick={() => setShowCreateExamModal(true)}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-brand-primary text-white hover:bg-brand-primary/90 rounded-md text-xs font-medium transition shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Examination</span>
              </button>
            </div>

            <div className="divide-y divide-border">
              {examSessions.map((session) => {
                const isActive = session.status === 'active';

                return (
                  <div key={session.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-xs font-bold text-brand-primary">
                          {session.subject_code}
                        </span>
                        <h3 className="font-semibold text-sm text-content-primary">
                          {session.title}
                        </h3>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                            isActive
                              ? 'bg-status-success/15 text-status-success border border-status-success/30'
                              : 'bg-surface-subtle text-content-tertiary border border-border'
                          }`}
                        >
                          {session.status}
                        </span>
                      </div>
                      <p className="text-xs text-content-secondary">
                        Department: <span className="font-medium">{session.department || 'MCA'}</span> • Semester:{' '}
                        <span className="font-medium">{session.semester || 4}</span> • Lab:{' '}
                        <span className="font-medium">{session.lab_name || 'Lab 304'}</span>
                      </p>
                      <div className="flex items-center space-x-4 text-[11px] text-content-tertiary">
                        <span>Start: {new Date(session.start_time).toLocaleString()}</span>
                        <span>End: {new Date(session.end_time).toLocaleString()}</span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={async () => {
                          const newStatus = isActive ? 'completed' : 'active';
                          try {
                            await apiUpdateExamStatus(session.id, newStatus);
                            showNotification(`Exam session marked as ${newStatus}`);
                            fetchData();
                          } catch (err: any) {
                            showNotification(err.message, 'error');
                          }
                        }}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition shadow-xs ${
                          isActive
                            ? 'bg-status-critical text-white hover:bg-status-critical/90'
                            : 'bg-status-success text-white hover:bg-status-success/90'
                        }`}
                      >
                        {isActive ? 'End Examination' : 'Start Examination'}
                      </button>
                      <button
                        onClick={async () => {
                          if (confirm(`Delete exam session '${session.title}'?`)) {
                            try {
                              await apiDeleteExamSession(session.id);
                              showNotification('Examination session deleted');
                              fetchData();
                            } catch (err: any) {
                              showNotification(err.message, 'error');
                            }
                          }
                        }}
                        className="p-1.5 rounded border border-border text-status-critical hover:bg-status-critical/10 text-xs transition"
                        title="Delete Session"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 11. TAB VIEW: RESTRICTED AI WEBSITE MONITORING */}
      {activeTab === 'ai-monitoring' && (
        <div className="space-y-4">
          {/* Institutional configuration section */}
          <div className="bg-white border border-border rounded-lg p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-semibold text-content-primary flex items-center space-x-2">
                  <Globe className="w-4 h-4 text-brand-primary" />
                  <span>Institution-Configurable Restricted Domains</span>
                </h3>
                <p className="text-[11px] text-content-tertiary mt-0.5">
                  Real-time network gateway filters & telemetry hooks enforced during active examination sessions
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {restrictedDomains.map((domain) => (
                <span
                  key={domain}
                  className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded bg-surface-subtle border border-border text-xs font-mono text-content-primary"
                >
                  <span>{domain}</span>
                  <button
                    onClick={() => handleRemoveDomain(domain)}
                    className="text-content-tertiary hover:text-status-critical transition ml-1"
                    title={`Remove ${domain}`}
                  >
                    ✕
                  </button>
                </span>
              ))}

              <div className="inline-flex items-center space-x-1">
                <input
                  type="text"
                  value={newDomainInput}
                  onChange={(e) => setNewDomainInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddDomain()}
                  placeholder="e.g. copilot.microsoft.com"
                  className="px-2 py-1 text-xs border border-border rounded text-content-primary font-mono focus:outline-none focus:border-brand-primary w-48"
                />
                <button
                  onClick={handleAddDomain}
                  className="px-2.5 py-1 bg-brand-primary text-white rounded text-xs font-medium hover:bg-brand-primary/90 transition shadow-xs"
                >
                  Add Domain
                </button>
              </div>
            </div>
          </div>

          {/* Policy clarification note */}
          <div className="p-3.5 bg-surface-subtle border border-border rounded-lg text-xs text-content-secondary flex items-start space-x-3">
            <Globe className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-content-primary">Restricted Domain Telemetry Protocol:</span>
              <p className="mt-0.5 leading-relaxed">
                Network events are captured via institutional DNS, proxy, and managed-browser hooks. Outbound attempts to AI tools
                (ChatGPT, Claude, Copilot, Quillbot) are classified into distinct audit states:{' '}
                <span className="font-medium text-content-primary">Attempted</span>,{' '}
                <span className="font-medium text-content-primary">Blocked</span>,{' '}
                <span className="font-medium text-content-primary">Observed</span>, or{' '}
                <span className="font-medium text-content-primary">Confirmed Policy Violation</span>. Invigilators must corroborate
                telemetry before recording academic malpractice; visiting a domain does not alone establish intent.
              </p>
            </div>
          </div>

          <div className="bg-white border border-border rounded-lg shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border flex items-center justify-between bg-surface-subtle">
              <span className="font-semibold text-content-primary text-xs">
                Restricted AI Website Access Telemetry Log (Computer Lab 304)
              </span>
              <span className="text-[11px] text-content-tertiary">
                {webEvents.length} Captured Events
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-content-secondary">
                <thead className="bg-surface-subtle text-content-tertiary font-semibold uppercase text-[10px] border-b border-border">
                  <tr>
                    <th className="py-2.5 px-4">Candidate</th>
                    <th className="py-2.5 px-4">Roll Number</th>
                    <th className="py-2.5 px-4">System ID</th>
                    <th className="py-2.5 px-4">Restricted Domain</th>
                    <th className="py-2.5 px-4">Attempt Time</th>
                    <th className="py-2.5 px-4">Access Outcome</th>
                    <th className="py-2.5 px-4">Evidence Source</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {webEvents.map((evt) => {
                    let outcomeBadge = (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-status-warning/15 text-status-warning">
                        {evt.outcome}
                      </span>
                    );

                    if (evt.outcomeType === 'blocked') {
                      outcomeBadge = (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-brand-primary/10 text-brand-primary">
                          {evt.outcome}
                        </span>
                      );
                    } else if (evt.outcomeType === 'violation') {
                      outcomeBadge = (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-status-critical/15 text-status-critical">
                          {evt.outcome}
                        </span>
                      );
                    } else if (evt.outcomeType === 'observed') {
                      outcomeBadge = (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-surface-subtle text-content-primary border border-border">
                          {evt.outcome}
                        </span>
                      );
                    }

                    return (
                      <tr key={evt.id} className="hover:bg-surface-subtle transition">
                        <td className="py-2.5 px-4 font-medium text-content-primary">
                          {evt.studentName}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[11px]">
                          {evt.rollNumber}
                        </td>
                        <td className="py-2.5 px-4 font-mono font-semibold text-content-primary">
                          {evt.systemId}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-brand-primary">
                          {evt.domain}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[11px] text-content-tertiary">
                          {evt.attemptTime}
                        </td>
                        <td className="py-2.5 px-4">{outcomeBadge}</td>
                        <td className="py-2.5 px-4 text-content-tertiary">
                          {evt.evidenceSource}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            onClick={() => {
                              const matched = labSystems.find((s) => s.system_id === evt.systemId);
                              if (matched) setInspectedSystem(matched);
                            }}
                            className="px-2.5 py-1 rounded bg-white hover:bg-surface-subtle border border-border text-brand-primary text-xs font-medium transition"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 12. TAB VIEW: INCIDENT INVESTIGATION WORKSPACE */}
      {activeTab === 'incidents' && (
        <div className="space-y-4">
          <div className="bg-white border border-border rounded-lg shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border flex items-center justify-between bg-surface-subtle">
              <div>
                <span className="font-semibold text-content-primary text-xs">
                  Examination Incident Investigation Ledger ({incidents.length} Records)
                </span>
                <p className="text-[11px] text-content-tertiary">
                  Corroborate security telemetry with student assignments, inspect SHA-256 evidence, and record invigilator decisions
                </p>
              </div>
              <button
                onClick={() => setShowReportModal(true)}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-brand-primary text-white hover:bg-brand-primary/90 rounded-md text-xs font-medium transition shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Print Official Violation Report</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-content-secondary">
                <thead className="bg-surface-subtle text-content-tertiary font-semibold uppercase text-[10px] border-b border-border">
                  <tr>
                    <th className="py-2.5 px-4">Time</th>
                    <th className="py-2.5 px-4">Workstation</th>
                    <th className="py-2.5 px-4">Student</th>
                    <th className="py-2.5 px-4">Classification</th>
                    <th className="py-2.5 px-4">Summary</th>
                    <th className="py-2.5 px-4">Severity</th>
                    <th className="py-2.5 px-4">Investigation Status</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {incidents.map((inc) => {
                    const student = inc.student || {};
                    const isCrit = inc.severity === 'Critical' || inc.severity === 'High';

                    return (
                      <tr key={inc.id} className="hover:bg-surface-subtle transition">
                        <td className="py-2.5 px-4 font-mono text-[11px] text-content-tertiary">
                          {new Date(inc.created_at || Date.now()).toLocaleTimeString()}
                        </td>
                        <td className="py-2.5 px-4 font-mono font-semibold text-content-primary">
                          {inc.lab_system?.system_id || inc.system_id || 'PC-14'}
                        </td>
                        <td className="py-2.5 px-4 text-content-primary font-medium">
                          {student.full_name || 'Candidate'}{' '}
                          <span className="font-mono text-[10px] text-content-tertiary">({student.roll_number || 'N/A'})</span>
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[11px] text-brand-primary">
                          {inc.category}
                        </td>
                        <td className="py-2.5 px-4 max-w-xs truncate text-content-secondary">
                          {inc.plain_english_summary || inc.title}
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                              isCrit ? 'bg-status-critical/15 text-status-critical' : 'bg-status-warning/15 text-status-warning'
                            }`}
                          >
                            {inc.severity}
                          </span>
                        </td>
                        <td className="py-2.5 px-4">
                          <select
                            value={inc.status}
                            onChange={async (e) => {
                              const newStat = e.target.value;
                              try {
                                await apiUpdateAcademicIncidentStatus(inc.id, newStat);
                                showNotification(`Incident status updated to ${newStat}`);
                                fetchData();
                              } catch (err: any) {
                                showNotification(err.message, 'error');
                              }
                            }}
                            className="text-xs bg-white border border-border rounded px-2 py-1 text-content-secondary focus:outline-none focus:border-brand-primary"
                          >
                            <option value="New">New</option>
                            <option value="Under Review">Under Review</option>
                            <option value="Confirmed">Confirmed Violation</option>
                            <option value="False Positive">False Positive</option>
                            <option value="Resolved">Resolved</option>
                          </select>
                        </td>
                        <td className="py-2.5 px-4 text-right space-x-1.5">
                          <button
                            onClick={() => {
                              setEscalatingIncident(inc);
                              setShowEscalateModal(true);
                            }}
                            className="px-2.5 py-1 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-medium transition"
                          >
                            Escalate
                          </button>
                          <button
                            onClick={() => {
                              const ws = labSystems.find(s => s.system_id === (inc.lab_system?.system_id || inc.system_id));
                              if (ws) setInspectedSystem(ws);
                            }}
                            className="px-2.5 py-1 rounded bg-white hover:bg-surface-subtle border border-border text-brand-primary text-xs font-medium transition"
                          >
                            Forensics
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 13. WORKSTATION DETAILS DRAWER (Slide-over) */}
      {inspectedSystem && (
        <WorkstationDetailsDrawer
          system={inspectedSystem}
          isOpen={!!inspectedSystem}
          onClose={() => setInspectedSystem(null)}
          onRefresh={fetchData}
          onGenerateReport={() => {
            setInspectedSystem(null);
            setShowReportModal(true);
          }}
        />
      )}

      {/* 14. LAB VIOLATION REPORT MODAL */}
      {showReportModal && (
        <LabViolationReportModal onClose={() => setShowReportModal(false)} />
      )}

      {/* 14b. WINDOWS PC CONNECTION GUIDE MODAL */}
      <ConnectionGuideModal
        isOpen={showConnectionGuideModal}
        onClose={() => setShowConnectionGuideModal(false)}
        labSystems={labSystems}
        onRefreshSystems={fetchData}
        onOpenAddDemoPc={async () => {
          setDemoPcTokenInfo(null);
          setCopiedDemoCmd(false);
          setShowAddDemoPcModal(true);
          try {
            const info = await apiGetNetworkInfo();
            setLanInfo(info);
            setCustomServerUrl(info?.recommendedAgentServerUrl || '');
          } catch {
            setLanInfo(null);
          }
        }}
      />

      {/* 15b. MODAL: ADD PHYSICAL DEMO PC (DEMO-PC-01 / DEMO-PC-02) */}
      {showAddDemoPcModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-border max-w-lg w-full p-6 shadow-xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-semibold text-content-primary">
                  Add Physical Windows Demo PC
                </h3>
                <p className="text-[11px] text-content-tertiary">
                  Connect up to two authorized Windows machines (DEMO-PC-01 &amp; DEMO-PC-02) into the grid
                </p>
              </div>
              <button
                onClick={() => setShowAddDemoPcModal(false)}
                className="px-2 py-1 border border-border rounded text-content-secondary hover:bg-surface-subtle"
              >
                Close
              </button>
            </div>

            {!demoPcTokenInfo ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const f = e.target as any;
                  const slotId = f.demoSlot.value;
                  try {
                    const existingActive = labSystems.find(
                      (s) => s.system_id === slotId && s.approval_status !== 'revoked'
                    );
                    let wsId = existingActive?.id;
                    if (!wsId) {
                      const created = await apiCreateWorkstation({
                        systemId: slotId,
                        hostname: f.hostname.value.trim() || `${slotId}.local`,
                        labName: 'Computer Lab 304',
                        roomNumber: '304',
                        osInfo: 'Pending Windows Agent',
                        approvalStatus: 'approved',
                        dataSource: 'real_agent'
                      });
                      wsId = created.id;
                    }
                    const tok = await apiGenerateEnrollmentToken(wsId, 120);
                    setDemoPcTokenInfo({
                      ...tok,
                      serverUrl: customServerUrl || lanInfo?.recommendedAgentServerUrl || window.location.origin.replace(':3000', ':5000')
                    });
                    showNotification(`${slotId} registered — copy one-time token for Windows agent`);
                    fetchData();
                  } catch (err: any) {
                    showNotification(err.message, 'error');
                  }
                }}
                className="space-y-3"
              >
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-content-secondary mb-1 font-medium">Demo PC Slot</label>
                    <select
                      name="demoSlot"
                      defaultValue={
                        labSystems.some((s) => s.system_id === 'DEMO-PC-01' && s.approval_status !== 'revoked')
                          ? 'DEMO-PC-02'
                          : 'DEMO-PC-01'
                      }
                      className="w-full px-3 py-1.5 border border-border rounded bg-white font-mono"
                    >
                      <option value="DEMO-PC-01">DEMO-PC-01</option>
                      <option value="DEMO-PC-02">DEMO-PC-02</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-content-secondary mb-1 font-medium">Label / Computer Note (Optional)</label>
                    <input
                      name="hostname"
                      placeholder="Auto-detected by Windows agent"
                      className="w-full px-3 py-1.5 border border-border rounded"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-content-secondary mb-1 font-medium">
                    Backend LAN / HTTPS URL (Used by Remote Demo PC)
                  </label>
                  <input
                    value={customServerUrl}
                    onChange={(e) => setCustomServerUrl(e.target.value)}
                    placeholder="http://192.168.x.x:5000"
                    required
                    className="w-full px-3 py-1.5 border border-border rounded font-mono text-brand-primary"
                  />
                  {lanInfo?.lanUrls?.length > 0 && (
                    <p className="text-[10px] text-content-tertiary mt-1">
                      Detected server LAN address(es): <span className="font-mono">{lanInfo.lanUrls.join(', ')}</span>
                    </p>
                  )}
                </div>

                <div className="p-2.5 rounded bg-brand-50/70 border border-brand-200 text-[11px] text-content-secondary">
                  Only authorized Windows hostnames, LAN IP, OS version, heartbeats, and Chrome/Notepad start/stop events are collected.
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAddDemoPcModal(false)}
                    className="px-3 py-1.5 border border-border rounded text-content-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-brand-primary text-white rounded font-medium hover:bg-brand-primary/90"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Register &amp; Generate Token</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-3">
                <div className="p-3 bg-status-success/10 border border-status-success/30 rounded-md text-content-primary">
                  <strong>{demoPcTokenInfo.systemId}</strong> is ready in the Computer Lab grid. Run this command inside the <code className="font-mono">endpoint-agent/</code> folder on that Windows PC:
                </div>
                <div className="bg-slate-900 text-slate-100 p-3 rounded font-mono text-[11px] break-all select-all">
                  python agent.py --device-id {demoPcTokenInfo.systemId} --token &quot;{demoPcTokenInfo.enrollmentToken}&quot; --server &quot;{demoPcTokenInfo.serverUrl}&quot;
                </div>
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        `python agent.py --device-id ${demoPcTokenInfo.systemId} --token "${demoPcTokenInfo.enrollmentToken}" --server "${demoPcTokenInfo.serverUrl}"`
                      );
                      setCopiedDemoCmd(true);
                      setTimeout(() => setCopiedDemoCmd(false), 2500);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand-50 border border-brand-200 text-brand-primary rounded font-medium"
                  >
                    {copiedDemoCmd ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedDemoCmd ? 'Copied Command' : 'Copy Command'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddDemoPcModal(false)}
                    className="px-3.5 py-1.5 bg-brand-primary text-white rounded font-medium"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 15. MODAL: REGISTER NEW WORKSTATION */}
      {showAddWorkstationModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-border max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-sm font-semibold text-content-primary">Register New Laboratory Workstation</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.target as any;
                try {
                  await apiCreateWorkstation({
                    systemId: form.systemId.value,
                    hostname: form.hostname.value,
                    ipAddress: form.ipAddress.value,
                    macAddress: form.macAddress.value,
                    labName: form.labName.value
                  });
                  setShowAddWorkstationModal(false);
                  showNotification('Workstation registered successfully');
                  fetchData();
                } catch (err: any) {
                  showNotification(err.message, 'error');
                }
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-content-secondary mb-1">System ID (e.g. PC-31)</label>
                <input
                  name="systemId"
                  required
                  placeholder="PC-31"
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary font-mono focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-content-secondary mb-1">Hostname</label>
                <input
                  name="hostname"
                  placeholder="LAB304-PC31.presidency.local"
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary font-mono focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-content-secondary mb-1">IP Address</label>
                <input
                  name="ipAddress"
                  required
                  placeholder="192.168.10.131"
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary font-mono focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-content-secondary mb-1">MAC Address (Optional)</label>
                <input
                  name="macAddress"
                  placeholder="00:1A:2B:3C:4D:31"
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary font-mono focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-content-secondary mb-1">Lab Location</label>
                <input
                  name="labName"
                  defaultValue="Computer Lab 304"
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAddWorkstationModal(false)}
                  className="px-3 py-1.5 border border-border rounded text-content-secondary hover:bg-surface-subtle"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-brand-primary text-white rounded font-medium hover:bg-brand-primary/90"
                >
                  Save Workstation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 16. MODAL: EDIT WORKSTATION */}
      {editingWorkstation && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-border max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-sm font-semibold text-content-primary">Edit Workstation {editingWorkstation.system_id}</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.target as any;
                try {
                  await apiUpdateWorkstation(editingWorkstation.id, {
                    systemId: form.systemId.value,
                    hostname: form.hostname.value,
                    ipAddress: form.ipAddress.value,
                    macAddress: form.macAddress.value,
                    labName: form.labName.value
                  });
                  setEditingWorkstation(null);
                  showNotification('Workstation updated');
                  fetchData();
                } catch (err: any) {
                  showNotification(err.message, 'error');
                }
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-content-secondary mb-1">System ID</label>
                <input
                  name="systemId"
                  defaultValue={editingWorkstation.system_id}
                  required
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary font-mono focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-content-secondary mb-1">Hostname</label>
                <input
                  name="hostname"
                  defaultValue={editingWorkstation.hostname || ''}
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary font-mono focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-content-secondary mb-1">IP Address</label>
                <input
                  name="ipAddress"
                  defaultValue={editingWorkstation.ip_address}
                  required
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary font-mono focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-content-secondary mb-1">MAC Address</label>
                <input
                  name="macAddress"
                  defaultValue={editingWorkstation.mac_address || ''}
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary font-mono focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-content-secondary mb-1">Lab Location</label>
                <input
                  name="labName"
                  defaultValue={editingWorkstation.lab_name || 'Computer Lab 304'}
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setEditingWorkstation(null)}
                  className="px-3 py-1.5 border border-border rounded text-content-secondary hover:bg-surface-subtle"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-brand-primary text-white rounded font-medium hover:bg-brand-primary/90"
                >
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 17. MODAL: ADD STUDENT */}
      {showAddStudentModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-border max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-sm font-semibold text-content-primary">Enroll New Student</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.target as any;
                try {
                  await apiCreateStudent({
                    fullName: form.fullName.value,
                    rollNumber: form.rollNumber.value,
                    universityRegNo: form.regNo.value,
                    department: form.department.value,
                    semester: Number(form.semester.value),
                    course: form.course.value
                  });
                  setShowAddStudentModal(false);
                  showNotification('Student registered successfully');
                  fetchData();
                } catch (err: any) {
                  showNotification(err.message, 'error');
                }
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-content-secondary mb-1">Full Name</label>
                <input
                  name="fullName"
                  required
                  placeholder="e.g. Alok Nath"
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-content-secondary mb-1">Roll Number (Unique)</label>
                <input
                  name="rollNumber"
                  required
                  placeholder="MCA-2024-031"
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary font-mono focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-content-secondary mb-1">University Registration No (Unique)</label>
                <input
                  name="regNo"
                  required
                  placeholder="PU-MCA-2024-099"
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary font-mono focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-content-secondary mb-1">Department</label>
                  <input
                    name="department"
                    defaultValue="Computer Science"
                    className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                  />
                </div>
                <div>
                  <label className="block text-content-secondary mb-1">Course</label>
                  <input
                    name="course"
                    defaultValue="MCA"
                    className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                  />
                </div>
              </div>
              <div>
                <label className="block text-content-secondary mb-1">Semester</label>
                <select
                  name="semester"
                  defaultValue="4"
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                >
                  <option value="1">Semester 1</option>
                  <option value="2">Semester 2</option>
                  <option value="3">Semester 3</option>
                  <option value="4">Semester 4</option>
                </select>
              </div>
              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAddStudentModal(false)}
                  className="px-3 py-1.5 border border-border rounded text-content-secondary hover:bg-surface-subtle"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-brand-primary text-white rounded font-medium hover:bg-brand-primary/90"
                >
                  Enroll Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 18. MODAL: EDIT STUDENT */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-border max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-sm font-semibold text-content-primary">Edit Student Profile</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.target as any;
                try {
                  await apiUpdateStudent(editingStudent.id, {
                    fullName: form.fullName.value,
                    rollNumber: form.rollNumber.value,
                    universityRegNo: form.regNo.value,
                    department: form.department.value,
                    semester: Number(form.semester.value),
                    course: form.course.value
                  });
                  setEditingStudent(null);
                  showNotification('Student profile updated');
                  fetchData();
                } catch (err: any) {
                  showNotification(err.message, 'error');
                }
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-content-secondary mb-1">Full Name</label>
                <input
                  name="fullName"
                  defaultValue={editingStudent.full_name}
                  required
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-content-secondary mb-1">Roll Number</label>
                <input
                  name="rollNumber"
                  defaultValue={editingStudent.roll_number}
                  required
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary font-mono focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-content-secondary mb-1">University Registration No</label>
                <input
                  name="regNo"
                  defaultValue={editingStudent.university_reg_no}
                  required
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary font-mono focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-content-secondary mb-1">Department</label>
                  <input
                    name="department"
                    defaultValue={editingStudent.department}
                    className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                  />
                </div>
                <div>
                  <label className="block text-content-secondary mb-1">Course</label>
                  <input
                    name="course"
                    defaultValue={editingStudent.course || 'MCA'}
                    className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                  />
                </div>
              </div>
              <div>
                <label className="block text-content-secondary mb-1">Semester</label>
                <select
                  name="semester"
                  defaultValue={editingStudent.semester}
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                >
                  <option value="1">Semester 1</option>
                  <option value="2">Semester 2</option>
                  <option value="3">Semester 3</option>
                  <option value="4">Semester 4</option>
                </select>
              </div>
              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="px-3 py-1.5 border border-border rounded text-content-secondary hover:bg-surface-subtle"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-brand-primary text-white rounded font-medium hover:bg-brand-primary/90"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 19. MODAL: ASSIGN SEAT */}
      {showAssignSeatModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-border max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-sm font-semibold text-content-primary">Assign Candidate to Workstation</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.target as any;
                try {
                  const examId = form.examId.value;
                  const studentId = form.studentId.value;
                  const labSystemId = form.systemId.value;
                  await apiAssignStudent({ examSessionId: examId, studentId, labSystemId });
                  setShowAssignSeatModal(false);
                  showNotification('Seat assignment updated successfully');
                  fetchData();
                } catch (err: any) {
                  showNotification(err.message, 'error');
                }
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-content-secondary mb-1">Active Examination Session</label>
                <select
                  name="examId"
                  defaultValue={activeExam?.id}
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                >
                  {examSessions.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.subject_code} - {s.title} ({s.status})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-content-secondary mb-1">Student Candidate</label>
                <select
                  name="studentId"
                  defaultValue={seatAssignmentData?.studentId}
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                >
                  {students.map(st => (
                    <option key={st.id} value={st.id}>
                      {st.full_name} ({st.roll_number})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-content-secondary mb-1">Target Laboratory Workstation</label>
                <select
                  name="systemId"
                  defaultValue={seatAssignmentData?.systemId}
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary font-mono focus:outline-none focus:border-brand-primary"
                >
                  {labSystems.map(ws => (
                    <option key={ws.id} value={ws.id}>
                      {ws.system_id} ({ws.ip_address}) - {ws.status}
                    </option>
                  ))}
                </select>
              </div>
              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAssignSeatModal(false)}
                  className="px-3 py-1.5 border border-border rounded text-content-secondary hover:bg-surface-subtle"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-brand-primary text-white rounded font-medium hover:bg-brand-primary/90"
                >
                  Confirm Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 20. MODAL: CREATE EXAMINATION */}
      {showCreateExamModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-border max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-sm font-semibold text-content-primary">Schedule New Examination Session</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.target as any;
                try {
                  await apiCreateExamSession({
                    title: form.title.value,
                    subjectCode: form.subjectCode.value,
                    department: form.department.value,
                    semester: Number(form.semester.value),
                    labName: form.labName.value,
                    startTime: form.startTime.value,
                    endTime: form.endTime.value,
                    status: form.status.value
                  });
                  setShowCreateExamModal(false);
                  showNotification('Examination session created successfully');
                  fetchData();
                } catch (err: any) {
                  showNotification(err.message, 'error');
                }
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-content-secondary mb-1">Subject Title</label>
                <input
                  name="title"
                  required
                  placeholder="e.g. Distributed Database Systems Lab"
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-content-secondary mb-1">Subject Code</label>
                  <input
                    name="subjectCode"
                    required
                    placeholder="MCA-404"
                    className="w-full px-3 py-1.5 border border-border rounded text-content-primary font-mono focus:outline-none focus:border-brand-primary"
                  />
                </div>
                <div>
                  <label className="block text-content-secondary mb-1">Status</label>
                  <select
                    name="status"
                    defaultValue="scheduled"
                    className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                  >
                    <option value="scheduled">Scheduled</option>
                    <option value="active">Active Now</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-content-secondary mb-1">Department</label>
                  <input
                    name="department"
                    defaultValue="Computer Science"
                    className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                  />
                </div>
                <div>
                  <label className="block text-content-secondary mb-1">Semester</label>
                  <input
                    name="semester"
                    type="number"
                    defaultValue="4"
                    className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                  />
                </div>
              </div>
              <div>
                <label className="block text-content-secondary mb-1">Lab Location</label>
                <input
                  name="labName"
                  defaultValue="Computer Lab 304"
                  className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-content-secondary mb-1">Start Time</label>
                  <input
                    type="datetime-local"
                    name="startTime"
                    required
                    defaultValue={new Date().toISOString().slice(0, 16)}
                    className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                  />
                </div>
                <div>
                  <label className="block text-content-secondary mb-1">End Time</label>
                  <input
                    type="datetime-local"
                    name="endTime"
                    required
                    defaultValue={new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 16)}
                    className="w-full px-3 py-1.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
                  />
                </div>
              </div>
              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowCreateExamModal(false)}
                  className="px-3 py-1.5 border border-border rounded text-content-secondary hover:bg-surface-subtle"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-brand-primary text-white rounded font-medium hover:bg-brand-primary/90"
                >
                  Schedule Session
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 21. MODAL: ASSIGNMENT HISTORY */}
      {showAssignmentHistoryModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-border max-w-2xl w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <h3 className="text-sm font-semibold text-content-primary">Workstation Seating Audit History</h3>
              <button
                onClick={() => setShowAssignmentHistoryModal(false)}
                className="text-content-tertiary hover:text-content-primary"
              >
                ✕
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto">
              <table className="w-full text-left text-xs text-content-secondary">
                <thead className="bg-surface-subtle text-content-tertiary font-semibold uppercase text-[10px] border-b border-border">
                  <tr>
                    <th className="py-2 px-3">Time</th>
                    <th className="py-2 px-3">System</th>
                    <th className="py-2 px-3">Candidate</th>
                    <th className="py-2 px-3">Exam Session</th>
                    <th className="py-2 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {assignmentHistoryList.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-4 text-center text-content-tertiary">
                        No historical records recorded yet
                      </td>
                    </tr>
                  ) : (
                    assignmentHistoryList.map((h, i) => (
                      <tr key={i} className="hover:bg-surface-subtle">
                        <td className="py-2 px-3 font-mono text-content-tertiary">
                          {new Date(h.login_time || h.created_at || Date.now()).toLocaleTimeString()}
                        </td>
                        <td className="py-2 px-3 font-mono font-semibold text-content-primary">
                          {h.system_id || 'PC-01'}
                        </td>
                        <td className="py-2 px-3 text-content-primary">
                          {h.student_name} <span className="text-content-tertiary">({h.roll_number})</span>
                        </td>
                        <td className="py-2 px-3 text-content-secondary">
                          {h.exam_title || 'Cloud Security Exam'}
                        </td>
                        <td className="py-2 px-3">
                          <span className="px-2 py-0.5 rounded text-[10px] bg-status-success/10 text-status-success">
                            {h.status || 'Active'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 22. MODAL: ESCALATE INCIDENT */}
      {showEscalateModal && escalatingIncident && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-border max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center space-x-2 text-status-critical">
              <ShieldAlert className="w-5 h-5" />
              <h3 className="text-sm font-semibold text-content-primary">
                Escalate Incident to Examination Disciplinary Committee
              </h3>
            </div>
            <p className="text-xs text-content-secondary">
              You are escalating the incident on Workstation{' '}
              <strong className="text-content-primary font-mono">{escalatingIncident.lab_system?.system_id || escalatingIncident.system_id}</strong>{' '}
              assigned to candidate{' '}
              <strong className="text-content-primary">{escalatingIncident.student?.full_name || 'Student'}</strong>.
            </p>
            <div className="space-y-2 text-xs">
              <label className="block text-content-secondary">Formal Invigilator Reason / Testimony:</label>
              <textarea
                value={escalationReason}
                onChange={(e) => setEscalationReason(e.target.value)}
                rows={3}
                className="w-full p-2.5 border border-border rounded text-content-primary focus:outline-none focus:border-brand-primary"
              />
            </div>
            <div className="pt-2 flex justify-end space-x-2 text-xs">
              <button
                type="button"
                onClick={() => setShowEscalateModal(false)}
                className="px-3 py-1.5 border border-border rounded text-content-secondary hover:bg-surface-subtle"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await apiEscalateIncident({
                      incidentId: escalatingIncident.id,
                      reason: escalationReason,
                      action: 'DISCIPLINARY_COMMITTEE_ESCALATION'
                    });
                    setShowEscalateModal(false);
                    showNotification('Incident formally escalated to Chief Examination Superintendent & Dean');
                    fetchData();
                  } catch (err: any) {
                    showNotification(err.message, 'error');
                  }
                }}
                className="px-3 py-1.5 bg-status-critical text-white rounded font-medium hover:bg-status-critical/90"
              >
                Confirm Formal Escalation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
