import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchHealth, getApiBase, setApiBase, apiUrl } from '../api/client';
import type { SystemHealth } from '../types';
import {
  Car,
  Shield,
  Video,
  LineChart,
  MapPin,
  CalendarDays,
  Activity,
  Users,
  LogOut,
  Menu,
  X,
  Server,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, logout, hasPermission } = useAuth();
  const navigate = useNavigate();
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [healthError, setHealthError] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [apiInput, setApiInput] = useState(() => getApiBase());
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetchHealth()
      .then((d) => {
        if (active) {
          setHealth(d);
          setHealthError(false);
        }
      })
      .catch(() => {
        if (active) setHealthError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const navItems = [
    { label: 'Find Parking', path: '/', perm: 'recommend', icon: Car },
    { label: 'Estate Console', path: '/admin', perm: 'view_ops', icon: Shield },
    { label: 'Cameras & ROI', path: '/vision', perm: 'camera_control', icon: Video },
    { label: 'Benchmarks', path: '/analytics', perm: 'view_analytics', icon: LineChart },
    { label: 'Campus Grounds', path: '/zones', perm: 'view_occupancy', icon: MapPin },
    { label: 'Calendar', path: '/calendar', perm: 'manage_calendar', icon: CalendarDays },
    { label: 'Model Health', path: '/model', perm: 'view_model', icon: Activity },
    { label: 'Users', path: '/users', perm: 'manage_users', icon: Users },
  ].filter((item) => !user || hasPermission(item.perm));

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleTestEndpoint = async () => {
    const cleaned = apiInput.trim().replace(/\/+$/, '');
    const target = (cleaned || window.location.origin) + '/api/health';
    const t0 = performance.now();
    try {
      const res = await fetch(target, { cache: 'no-store' });
      const latency = Math.round(performance.now() - t0);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d: SystemHealth = await res.json();
      setTestResult({
        ok: true,
        msg: `Connected (${latency} ms) — XGBoost: ${d.ml_model?.xgboost_loaded ? 'Loaded' : 'Fallback'} · Zones: ${d.total_monitored_zones}`,
      });
    } catch (err) {
      setTestResult({
        ok: false,
        msg: `Connection failed: ${err instanceof Error ? err.message : 'Unreachable'}`,
      });
    }
  };

  const handleSaveApiBase = () => {
    setApiBase(apiInput);
    setApiModalOpen(false);
    window.location.reload();
  };

  const mlReady = Boolean(health?.ml_model?.xgboost_loaded);
  const yoloReady = Boolean(health?.yolo_model?.loaded);
  const statusLabel = healthError
    ? 'API Offline'
    : !health
    ? 'Connecting...'
    : mlReady && yoloReady
    ? 'XGBoost + YOLO Online'
    : mlReady
    ? 'XGBoost Ready'
    : 'API Connected';

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-surface-border bg-white/95 backdrop-blur-md shadow-xs pointer-events-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <NavLink to="/" className="flex items-center gap-3 shrink-0">
            <img
              src={apiUrl('/static/lpu_logo.png')}
              alt="LPU"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
              className="h-9 w-9 rounded-md border border-surface-border bg-white object-contain p-1"
            />
            <div className="hidden sm:block leading-tight">
              <div className="text-sm font-semibold text-slateText-primary tracking-tight">
                LPU Smart Parking
              </div>
              <div className="text-[11px] text-slateText-secondary font-mono">
                Lovely Professional University
              </div>
            </div>
          </NavLink>

          {/* Desktop Nav */}
          <nav className="hidden xl:flex items-center gap-1 bg-surface-muted p-1 rounded-md border border-surface-border overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/'}
                  className={({ isActive }) =>
                    `px-2.5 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                      isActive
                        ? 'bg-white text-institutional-900 border border-surface-border shadow-xs font-semibold'
                        : 'text-slateText-secondary hover:text-slateText-primary'
                    }`
                  }
                >
                  <Icon className="h-3.5 w-3.5 stroke-[1.75]" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setTestResult(null);
                setApiModalOpen(true);
              }}
              title="Configure backend API endpoint"
              className="hidden 2xl:flex items-center gap-2 px-3 py-1.5 rounded-md border border-surface-border bg-surface-subtle text-[11px] font-mono text-slateText-secondary hover:bg-surface-muted transition-colors"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  healthError ? 'bg-rose-500' : mlReady ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              <span>{statusLabel}</span>
            </button>

            {user && (
              <>
                <NavLink
                  to="/account"
                  className={({ isActive }) =>
                    `flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-md border transition-colors ${
                      isActive
                        ? 'border-institutional-600 bg-institutional-50'
                        : 'border-surface-border bg-white hover:bg-surface-subtle'
                    }`
                  }
                >
                  <span className="h-7 w-7 rounded bg-institutional-900 text-white text-xs font-mono font-semibold flex items-center justify-center">
                    {(user.full_name || user.username).slice(0, 1).toUpperCase()}
                  </span>
                  <span className="hidden sm:flex flex-col leading-tight">
                    <span className="text-xs font-semibold text-slateText-primary max-w-[9rem] truncate">
                      {user.full_name || user.username}
                    </span>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-institutional-800">
                      {user.role_label}
                    </span>
                  </span>
                </NavLink>

                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign out"
                  className="p-2 rounded-md border border-surface-border text-slateText-secondary hover:text-rose-700 hover:bg-rose-50 hover:border-rose-200 transition-colors"
                >
                  <LogOut className="h-4 w-4 stroke-[1.75]" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="xl:hidden p-2 rounded-md border border-surface-border text-slateText-secondary hover:bg-surface-muted"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="xl:hidden border-t border-surface-border bg-white px-4 py-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium ${
                      isActive
                        ? 'bg-institutional-50 text-institutional-900 font-semibold border border-institutional-200'
                        : 'text-slateText-secondary hover:bg-surface-subtle'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 stroke-[1.75]" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
            {user && (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium text-rose-700 hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4 stroke-[1.75]" />
                <span>Sign out</span>
              </button>
            )}
          </div>
        )}
      </header>

      {/* API Endpoint Modal */}
      {apiModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 pointer-events-auto">
          <div className="bg-white rounded-lg border border-surface-border max-w-md w-full shadow-xl overflow-hidden">
            <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Server className="h-4 w-4 text-institutional-400" />
                <span>Backend API Endpoint</span>
              </div>
              <button
                type="button"
                onClick={() => setApiModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <p className="text-slateText-secondary">
                Leave empty for same-origin or Vite proxy routing, or specify a remote FastAPI URL.
              </p>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slateText-secondary mb-1.5">
                  Backend Service URL
                </label>
                <input
                  type="text"
                  value={apiInput}
                  onChange={(e) => setApiInput(e.target.value)}
                  placeholder="http://127.0.0.1:8000"
                  className="w-full bg-surface-subtle border border-surface-border rounded-md px-3 py-2 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-institutional-600"
                />
              </div>
              {testResult && (
                <div
                  className={`p-2.5 rounded-md border font-mono text-[11px] ${
                    testResult.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {testResult.msg}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2 border-t border-surface-border">
                <button
                  type="button"
                  onClick={handleTestEndpoint}
                  className="px-3.5 py-2 rounded-md bg-surface-muted hover:bg-surface-border text-slateText-primary font-medium"
                >
                  Test Connection
                </button>
                <button
                  type="button"
                  onClick={handleSaveApiBase}
                  className="px-4 py-2 rounded-md bg-institutional-900 hover:bg-institutional-800 text-white font-medium"
                >
                  Save & Reload
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
