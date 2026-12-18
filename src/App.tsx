import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { ApplicationForm } from './components/ApplicationForm';
import { Footer } from './components/Footer';
import { NoticeModal } from './components/NoticeModal';
import { SuccessReceiptModal } from './components/SuccessReceiptModal';
import { FormPrintReplica } from './components/FormPrintReplica';
import { AdminLoginModal } from './components/AdminLoginModal';
import { AdminDashboard } from './components/AdminDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ApplicationFormData, AdminUser } from './types/index';

export default function App() {
  const [currentView, setCurrentView] = useState<'form' | 'admin'>('form');
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [showAdminLoginModal, setShowAdminLoginModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const [submittedApps, setSubmittedApps] = useState<ApplicationFormData[]>([]);
  const [viewingReplicaApp, setViewingReplicaApp] = useState<ApplicationFormData | null>(null);

  const [adminUser, setAdminUser] = useState<AdminUser | null>(() => {
    try {
      const saved = sessionStorage.getItem('mss_admin_session');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [currentView]);

  const handleFormSubmitSuccess = (applications: ApplicationFormData[]) => {
    setSubmittedApps(applications);
    setShowSuccessModal(true);
  };

  const handleLoginSuccess = (user: AdminUser) => {
    setAdminUser(user);
    try {
      sessionStorage.setItem('mss_admin_session', JSON.stringify(user));
    } catch (e) {
      console.error(e);
    }
    setCurrentView('admin');
  };

  const handleAdminLogout = () => {
    setAdminUser(null);
    try {
      sessionStorage.removeItem('mss_admin_session');
    } catch (e) {
      console.error(e);
    }
    setCurrentView('form');
  };

  const handleAdminButtonClick = () => {
    if (adminUser) {
      setCurrentView('admin');
    } else {
      setShowAdminLoginModal(true);
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bhagwa-canvas text-[#29150b] font-noto">
        <div className={viewingReplicaApp ? 'no-print flex-1 flex flex-col' : 'flex-1 flex flex-col'}>
          {currentView === 'admin' && adminUser ? (
            <AdminDashboard
              user={adminUser}
              onLogout={handleAdminLogout}
              onBackToForm={() => setCurrentView('form')}
            />
          ) : (
            <>
              <Header onOpenNoticeModal={() => setShowNoticeModal(true)} />

              <main className="flex-1">
                <ApplicationForm onSubmitSuccess={handleFormSubmitSuccess} />
              </main>

              <Footer
                onAdminClick={handleAdminButtonClick}
                isAdminLoggedIn={!!adminUser}
                onGoToDashboard={() => setCurrentView('admin')}
              />
            </>
          )}
        </div>

        <NoticeModal
          isOpen={showNoticeModal}
          onClose={() => setShowNoticeModal(false)}
        />

        <AdminLoginModal
          isOpen={showAdminLoginModal}
          onClose={() => setShowAdminLoginModal(false)}
          onLoginSuccess={handleLoginSuccess}
        />

        {showSuccessModal && submittedApps.length > 0 && (
          <SuccessReceiptModal
            applications={submittedApps}
            onClose={() => setShowSuccessModal(false)}
            onViewReplica={(selectedApp) => {
              setShowSuccessModal(false);
              setViewingReplicaApp(selectedApp);
            }}
            onNewApplication={() => {
              setShowSuccessModal(false);
              setSubmittedApps([]);
            }}
          />
        )}

        {viewingReplicaApp && (
          <FormPrintReplica
            application={viewingReplicaApp}
            onClose={() => setViewingReplicaApp(null)}
          />
        )}
      </div>
    </ErrorBoundary>
  );
}
