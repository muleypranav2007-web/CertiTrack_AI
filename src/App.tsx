import { useEffect, useState } from 'react';
import { AccountView } from './components/AccountView';
import { AppShell } from './components/AppShell';
import { AuthScreen } from './components/AuthScreen';
import { CertificateDetailModal } from './components/CertificateDetailModal';
import { DashboardView } from './components/DashboardView';
import { ExportsView } from './components/ExportsView';
import { LibraryView } from './components/LibraryView';
import { PlatformsView } from './components/PlatformsView';
import { RankingsView } from './components/RankingsView';
import { UploadView } from './components/UploadView';
import { authApi } from './lib/api';
import type { AppSection, AuthUser, CertificateRecord } from './types';

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [activeSection, setActiveSection] = useState<AppSection>('dashboard');
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [inspectedCert, setInspectedCert] = useState<{
    cert: CertificateRecord;
    editMode: boolean;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    authApi
      .restoreSession()
      .then((res) => {
        if (!cancelled && res.authenticated && res.user) {
          setUser(res.user);
        }
      })
      .catch(() => {
        // Unauthenticated fallback
      })
      .finally(() => {
        if (!cancelled) setCheckingSession(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const triggerRefresh = () => {
    setRefreshSignal((n) => n + 1);
  };

  const handleLogout = async () => {
    await authApi.logout().catch(() => {});
    setUser(null);
    setActiveSection('dashboard');
    setInspectedCert(null);
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#071426] flex items-center justify-center text-[#94A3B8] text-sm">
        Initializing CertiTrack AI...
      </div>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        onAuthenticated={(loggedInUser) => {
          setUser(loggedInUser);
          setActiveSection('dashboard');
          triggerRefresh();
        }}
      />
    );
  }

  return (
    <AppShell
      user={user}
      activeSection={activeSection}
      onNavigate={setActiveSection}
      onLogout={() => void handleLogout()}
    >
      {activeSection === 'dashboard' && (
        <DashboardView
          onNavigate={setActiveSection}
          onInspectCertificate={(cert) => setInspectedCert({ cert, editMode: false })}
          refreshSignal={refreshSignal}
          onDataChanged={triggerRefresh}
        />
      )}

      {activeSection === 'upload' && (
        <UploadView onSaved={triggerRefresh} onNavigate={setActiveSection} />
      )}

      {activeSection === 'library' && (
        <LibraryView
          refreshSignal={refreshSignal}
          onInspect={(cert, editMode = false) => setInspectedCert({ cert, editMode })}
          onDataChanged={triggerRefresh}
          onNavigate={setActiveSection}
        />
      )}

      {activeSection === 'rankings' && (
        <RankingsView
          refreshSignal={refreshSignal}
          onInspect={(cert) => setInspectedCert({ cert, editMode: false })}
        />
      )}

      {activeSection === 'platforms' && (
        <PlatformsView
          refreshSignal={refreshSignal}
          onInspect={(cert) => setInspectedCert({ cert, editMode: false })}
        />
      )}

      {activeSection === 'exports' && <ExportsView />}

      {activeSection === 'account' && (
        <AccountView
          user={user}
          onDataChanged={triggerRefresh}
          onLogout={() => void handleLogout()}
        />
      )}

      {inspectedCert && (
        <CertificateDetailModal
          certificate={inspectedCert.cert}
          initialEditMode={inspectedCert.editMode}
          onClose={() => setInspectedCert(null)}
          onUpdated={(updated) => {
            setInspectedCert({ cert: updated, editMode: false });
            triggerRefresh();
          }}
        />
      )}
    </AppShell>
  );
}
