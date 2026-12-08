import React, { useState } from 'react';
import { useAuth } from './context/AuthContext';
import { LoginPage } from './pages/auth/LoginPage';
import { LandingPage } from './pages/public/LandingPage';
import { Header } from './components/common/Header';
import { Sidebar } from './components/common/Sidebar';
import { AcademicGuardianPage } from './pages/academic/AcademicGuardianPage';
import { BusinessGuardianPage } from './pages/business/BusinessGuardianPage';
import { ITConsolePage } from './pages/it-console/ITConsolePage';
import { PTDLPage } from './pages/ptdl/PTDLPage';
import { LabViolationReportModal } from './components/academic/LabViolationReportModal';
import { EvidenceModal } from './components/common/EvidenceModal';
import { AlertCircle, X, ShieldAlert } from 'lucide-react';

export const AppContent: React.FC = () => {
  const { user, loading, activeEnv, setActiveEnv, realtimeAlert, clearRealtimeAlert } = useAuth();
  const [guestView, setGuestView] = useState<'landing' | 'login'>('landing');
  const [modalIncidentId, setModalIncidentId] = useState<string | null>(null);
  const [showGlobalReport, setShowGlobalReport] = useState(false);
  const [activeNavView, setActiveNavView] = useState<string>('exam-sentinel');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-bg flex items-center justify-center font-sans">
        <div className="text-center space-y-3 bg-white p-8 rounded-xl border border-border shadow-xs">
          <div className="w-8 h-8 border-2 border-brand-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-content-secondary">Initializing CyberMind Enterprise Security Platform...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    if (guestView === 'landing') {
      return (
        <LandingPage
          onGoToLogin={() => setGuestView('login')}
          onSelectRoleDemo={(env) => {
            setActiveEnv(env);
          }}
        />
      );
    }
    return <LoginPage onBackToLanding={() => setGuestView('landing')} />;
  }

  return (
    <div className="h-screen bg-surface-bg text-content-primary flex flex-col font-sans antialiased overflow-hidden">
      {/* Top Application Bar */}
      <Header
        onOpenNotifications={() => {}}
        onOpenAuditReport={() => setShowGlobalReport(true)}
        onOpenPlatformGuide={() => setActiveNavView('platform-guide')}
        onToggleMobileMenu={() => setMobileSidebarOpen(prev => !prev)}
        onTriggerDemo={() => {
          setActiveEnv('academic');
          setActiveNavView('exam-sentinel');
        }}
      />

      {/* Main Workspace with Left Sidebar & Central Viewport */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Role-Based Task Navigation Sidebar */}
        <Sidebar
          activeView={activeNavView}
          isOpenMobile={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          onSelectView={(view) => {
            setActiveNavView(view);
            if (
              view === 'exam-sentinel' ||
              view === 'exam-monitoring' ||
              view === 'live-monitoring' ||
              view === 'lab-workstations' ||
              view === 'students' ||
              view === 'exam-sessions' ||
              view === 'exam-reports'
            ) {
              setActiveEnv('academic');
            } else if (
              view === 'business-overview' ||
              view === 'business-activity' ||
              view === 'business-reports' ||
              view === 'executive-reports'
            ) {
              setActiveEnv('business');
            } else if (view.startsWith('ptdl-')) {
              setActiveEnv('network_protection');
            } else {
              setActiveEnv('it_operations');
            }
          }}
          onOpenReport={() => setShowGlobalReport(true)}
        />

        {/* Central Viewport */}
        <main className="flex-1 overflow-y-auto bg-surface-bg">
          {activeNavView === 'platform-guide' ? (
            <LandingPage
              isLoggedIn={true}
              onReturnToConsole={() => setActiveNavView('exam-sentinel')}
            />
          ) : (
            <>
              {activeEnv === 'academic' && (
                <AcademicGuardianPage
                  key={`academic-${refreshTrigger}`}
                  activeNavView={activeNavView}
                  onOpenAuditReport={() => setShowGlobalReport(true)}
                />
              )}
              {activeEnv === 'business' && (
                <BusinessGuardianPage
                  key={`business-${refreshTrigger}`}
                  activeNavView={activeNavView}
                />
              )}
              {activeEnv === 'it_operations' && (
                <ITConsolePage
                  key={`it-${refreshTrigger}`}
                  activeNavView={activeNavView}
                />
              )}
              {activeEnv === 'network_protection' && (
                <PTDLPage
                  key={`ptdl-${refreshTrigger}`}
                  activeNavView={activeNavView}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Real-time Enterprise Security Notification Toast */}
      {realtimeAlert && (
        <div className="fixed bottom-5 right-5 z-50 max-w-md w-full bg-white border border-border border-l-4 border-l-status-critical rounded-lg p-4 shadow-lg animate-in slide-in-from-bottom-2 duration-200">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start space-x-3">
              <div className="p-2 rounded-md bg-status-critical/10 text-status-critical shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] font-semibold uppercase bg-status-critical/10 text-status-critical px-1.5 py-0.5 rounded">
                    Security Incident
                  </span>
                  <span className="text-[10px] text-content-tertiary">
                    {new Date(realtimeAlert.timestamp || Date.now()).toLocaleTimeString()}
                  </span>
                </div>
                <h4 className="text-xs font-semibold text-content-primary">
                  {realtimeAlert.incident?.title || realtimeAlert.alert?.alert_title || 'Policy Anomaly Detected'}
                </h4>
                <p className="text-[11px] text-content-secondary leading-relaxed">
                  {realtimeAlert.alert?.alert_message || realtimeAlert.incident?.plain_english_summary}
                </p>
                <div className="pt-2 flex items-center space-x-2">
                  {realtimeAlert.incident?.id && (
                    <button
                      onClick={() => {
                        setModalIncidentId(realtimeAlert.incident.id);
                        clearRealtimeAlert();
                      }}
                      className="px-2.5 py-1 bg-brand-primary hover:bg-brand-primary/90 text-white rounded text-xs font-medium transition"
                    >
                      Investigate Evidence
                    </button>
                  )}
                  <button
                    onClick={clearRealtimeAlert}
                    className="px-2.5 py-1 bg-surface-subtle hover:bg-surface-subtle/80 text-content-secondary rounded text-xs font-medium border border-border transition"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
            <button
              onClick={clearRealtimeAlert}
              className="text-content-tertiary hover:text-content-primary p-1 rounded transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Incident Forensic Evidence Modal */}
      {modalIncidentId && (
        <EvidenceModal
          incidentId={modalIncidentId}
          onClose={() => setModalIncidentId(null)}
          onStatusChanged={() => setRefreshTrigger(prev => prev + 1)}
        />
      )}

      {/* Global Lab Violation / Executive Report Modal */}
      {showGlobalReport && (
        <LabViolationReportModal onClose={() => setShowGlobalReport(false)} />
      )}
    </div>
  );
};

export default function App() {
  return <AppContent />;
}
