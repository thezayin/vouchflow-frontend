import { lazy, Suspense, useEffect, useState } from 'react';
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from 'react-router-dom';
import { subscribeUnauthorized } from '@vouchflow/core-data';
import { AuthSession } from '@vouchflow/core-domain';
import { LandingPage } from '@vouchflow/feature-marketing';
import { DocsPage } from '@vouchflow/feature-docs';
import { AuthPage } from '@vouchflow/feature-auth';
import { OwnerDashboardPage } from '@vouchflow/feature-dashboard';
const SuperAdminConsolePage = lazy(() => import('@vouchflow/feature-admin').then((m) => ({ default: m.SuperAdminConsolePage })));
import {
  authRepository,
  authUseCases,
  adminRepository,
  dashboardRepository,
  docsUseCases,
  tokenStorage,
} from './di/container';

function AppRoutes() {
  const handleAuthModeChange = (mode: 'login' | 'signup' | 'forgot' | 'verify') => {
    if (mode === 'login') navigate('/login');
    else if (mode === 'signup') navigate('/signup');
    else if (mode === 'forgot') navigate('/forgot-password');
  };
  const navigate = useNavigate();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState<string | null>(
    null
  );

  useEffect(() => {
    let active = true;
    authRepository
      .restoreSession()
      .then((restored) => {
        if (active) {
          setSession(restored);
        }
      })
      .catch(() => {
        if (active) {
          setSession(null);
        }
      })
      .finally(() => {
        if (active) {
          setIsRestoring(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return subscribeUnauthorized(() => {
      tokenStorage.clearToken();
      setSession(null);
      setSessionExpiredNotice(
        'Your session expired — please sign in again.'
      );
      navigate('/login', { replace: true });
    });
  }, [navigate]);

  const handleAuthenticated = (nextSession: AuthSession) => {
    setSessionExpiredNotice(null);
    setSession(nextSession);
    navigate('/dashboard', { replace: true });
  };

  const handleSignOut = () => {
    tokenStorage.clearToken();
    setSessionExpiredNotice(null);
    setSession(null);
    navigate('/login', { replace: true });
  };

  const [maintenanceBanner, setMaintenanceBanner] = useState('');

  useEffect(() => {
    const baseUrl = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
    fetch(`${baseUrl}/health`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const banner = data?.platform?.maintenanceBanner;
        if (typeof banner === 'string') setMaintenanceBanner(banner.trim());
      })
      .catch(() => {});
  }, []);

  if (isRestoring) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          fontSize: '13px',
          color: 'var(--vf-text-muted-canvas)',
        }}
      >
        Restoring session...
      </div>
    );
  }

  return (
    <>
      {maintenanceBanner ? (
        <div
          role="status"
          style={{
            background: 'var(--vf-warn-bg, #fef3c7)',
            color: 'var(--vf-warn-text, #92400e)',
            borderBottom: '1px solid var(--vf-warn-border, #f59e0b)',
            padding: '8px 16px',
            fontSize: '13px',
            fontWeight: 600,
            textAlign: 'center',
          }}
        >
          {maintenanceBanner}
        </div>
      ) : null}
      <Routes>
      <Route path="/" element={<LandingPage session={session} />} />
      <Route
        path="/admin/*"
        element={
          session ? (
            session.user.role === 'SUPER_ADMIN' ? (
              <Suspense fallback={<div style={{ padding: '32px', fontSize: '14px' }}>Loading Super-Admin Console...</div>}>
                <SuperAdminConsolePage
                  session={session}
                  repository={adminRepository}
                  onSignOut={handleSignOut}
                />
              </Suspense>
            ) : (
              <Navigate to="/dashboard" replace />
            )
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/dashboard"
        element={
          session ? (
            <OwnerDashboardPage
              session={session}
              repository={dashboardRepository}
              onSignOut={handleSignOut}
            />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/docs"
        element={
          <DocsPage
            useCases={docsUseCases}
            headerActions={
              session ? (
                <Link to="/dashboard" className="vf-btn-primary">
                  Open Dashboard
                </Link>
              ) : (
                <Link to="/login" className="vf-btn-outline">
                  Owner Sign in
                </Link>
              )
            }
            sidebarFooter={
              session ? (
                <Link to="/dashboard" className="vf-btn-primary">
                  Back to Dashboard
                </Link>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div
                    style={{
                      fontSize: '12px',
                      color: 'var(--vf-text-muted-canvas)',
                    }}
                  >
                    Ready to dispatch reviews?
                  </div>
                  <Link to="/signup" className="vf-btn-primary">
                    Create Owner Account
                  </Link>
                </div>
              )
            }
          />
        }
      />
      <Route
        path="/login"
        element={
          session ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <AuthPage
              initialMode="login"
              initialInfoMessage={sessionExpiredNotice}
              useCases={authUseCases}
              onAuthenticated={handleAuthenticated}
              onModeChange={handleAuthModeChange}
            />
          )
        }
      />
      <Route
        path="/signup"
        element={
          session ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <AuthPage
              initialMode="signup"
              useCases={authUseCases}
              onAuthenticated={handleAuthenticated}
              onModeChange={handleAuthModeChange}
            />
          )
        }
      />
      <Route
        path="/forgot-password"
        element={
          session ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <AuthPage
              initialMode="forgot"
              useCases={authUseCases}
              onAuthenticated={handleAuthenticated}
              onModeChange={handleAuthModeChange}
            />
          )
        }
      />
      <Route
        path="*"
        element={<Navigate to={session ? '/dashboard' : '/docs'} replace />}
      />
      </Routes>
    </>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
