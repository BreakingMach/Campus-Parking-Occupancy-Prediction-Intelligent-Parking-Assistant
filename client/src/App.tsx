import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Scene } from './components/Scene';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LoginPage } from './pages/Login';
import { DriverAssistant } from './pages/DriverAssistant';
import { EstateConsole } from './pages/EstateConsole';
import { VisionLab } from './pages/VisionLab';
import { Analytics } from './pages/Analytics';
import { CampusTopology } from './pages/CampusTopology';
import { CalendarPage } from './pages/CalendarPage';
import { ModelHealth } from './pages/ModelHealth';
import { UsersPage } from './pages/UsersPage';
import { AccountPage } from './pages/AccountPage';
import { ForbiddenPage } from './pages/ForbiddenPage';

const ProtectedLayout: React.FC<{ children: React.ReactNode; perm?: string }> = ({
  children,
  perm,
}) => {
  const { user, loading, hasPermission } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="relative z-10 min-h-screen flex items-center justify-center font-mono text-xs text-slate-300">
        Loading campus telemetry session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.must_change_password && !location.pathname.startsWith('/account')) {
    return <Navigate to="/account" replace />;
  }

  return (
    <div className="relative z-10 min-h-screen flex flex-col pointer-events-none">
      <Navbar />
      <main className="flex-1 pb-10">
        {perm && !hasPermission(perm) ? <ForbiddenPage /> : children}
      </main>
      <Footer />
    </div>
  );
};

const LoginRoute: React.FC = () => {
  const { user, loading } = useAuth();
  if (!loading && user) {
    const target = user.must_change_password ? '/account' : user.landing_page || '/';
    return <Navigate to={target} replace />;
  }
  return <LoginPage />;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        {/* Full-Viewport Ambient Background Layer */}
        <Scene />

        <Routes>
          <Route path="/login" element={<LoginRoute />} />

          <Route
            path="/"
            element={
              <ProtectedLayout perm="recommend">
                <DriverAssistant />
              </ProtectedLayout>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedLayout perm="view_ops">
                <EstateConsole />
              </ProtectedLayout>
            }
          />
          <Route
            path="/vision"
            element={
              <ProtectedLayout perm="camera_control">
                <VisionLab />
              </ProtectedLayout>
            }
          />
          <Route
            path="/analytics"
            element={
              <ProtectedLayout perm="view_analytics">
                <Analytics />
              </ProtectedLayout>
            }
          />
          <Route
            path="/zones"
            element={
              <ProtectedLayout perm="view_occupancy">
                <CampusTopology />
              </ProtectedLayout>
            }
          />
          <Route
            path="/calendar"
            element={
              <ProtectedLayout perm="manage_calendar">
                <CalendarPage />
              </ProtectedLayout>
            }
          />
          <Route
            path="/model"
            element={
              <ProtectedLayout perm="view_model">
                <ModelHealth />
              </ProtectedLayout>
            }
          />
          <Route
            path="/users"
            element={
              <ProtectedLayout perm="manage_users">
                <UsersPage />
              </ProtectedLayout>
            }
          />
          <Route
            path="/account"
            element={
              <ProtectedLayout>
                <AccountPage />
              </ProtectedLayout>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
