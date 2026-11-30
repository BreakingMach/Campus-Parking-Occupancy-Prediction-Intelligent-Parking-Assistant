import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiUrl } from '../api/client';
import {
  ShieldCheck,
  Lock,
  User as UserIcon,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  KeyRound,
} from 'lucide-react';

interface PersonaOption {
  username: string;
  password: string;
  role: string;
  role_label: string;
  name: string;
  subtitle: string;
}

const DEMO_PERSONAS: PersonaOption[] = [
  {
    username: '12301234',
    password: 'CampusPass@2026',
    role: 'student',
    role_label: 'Student',
    name: 'Aarav Sharma',
    subtitle: 'Block 26 (School of CSE)',
  },
  {
    username: '26541',
    password: 'CampusPass@2026',
    role: 'faculty',
    role_label: 'Faculty',
    name: 'Dr. Meera Kapoor',
    subtitle: 'Block 1 (Administration)',
  },
  {
    username: 'W-BH2-01',
    password: 'CampusPass@2026',
    role: 'warden',
    role_label: 'Hostel Warden',
    name: 'Rajinder Singh',
    subtitle: 'BH2 Hostel Grounds',
  },
  {
    username: 'G-GATE-03',
    password: 'CampusPass@2026',
    role: 'guard',
    role_label: 'Security Guard',
    name: 'Harpreet Kaur',
    subtitle: 'Main Gate Operations',
  },
  {
    username: 'admin',
    password: 'CampusPass@2026',
    role: 'admin',
    role_label: 'Administrator',
    name: 'Chief Parking Admin',
    subtitle: 'Campus Directorate',
  },
  {
    username: 'V-CANTEEN-07',
    password: 'CampusPass@2026',
    role: 'vendor',
    role_label: 'Vendor',
    name: 'Punjab Caterers',
    subtitle: 'MB Food Square',
  },
];

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const performLogin = async (u: string, p: string) => {
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await login(u.trim(), p);
      const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
      const target =
        res.redirect && res.redirect.startsWith('/account')
          ? res.redirect
          : from && from !== '/login'
          ? from
          : res.redirect || '/';
      navigate(target, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed. Check your User ID and password.');
      setPassword('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Enter your user ID and password.');
      return;
    }
    performLogin(username, password);
  };

  const handleOneClickPersona = (p: PersonaOption) => {
    setUsername(p.username);
    setPassword(p.password);
    performLogin(p.username, p.password);
  };

  return (
    <div className="relative z-10 min-h-screen w-full flex items-center justify-center p-4 sm:p-6 overflow-y-auto pointer-events-none">
      <div className="w-full max-w-xl bg-white/95 backdrop-blur-md rounded-lg border border-surface-border shadow-2xl overflow-hidden pointer-events-auto my-auto">
        {/* Institutional Header */}
        <div className="border-b border-surface-border bg-surface-subtle px-6 py-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={apiUrl('/static/lpu_logo.png')}
              alt="LPU"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
              className="h-10 w-10 rounded-md border border-surface-border bg-white object-contain p-1"
            />
            <div>
              <h1 className="text-base font-semibold tracking-tight text-slateText-primary leading-tight">
                Lovely Professional University
              </h1>
              <p className="text-[11px] font-mono text-slateText-secondary uppercase tracking-wider">
                Campus Parking Occupancy & Dispatch Console
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 bg-institutional-50 text-institutional-900 text-[11px] font-mono font-medium rounded border border-institutional-200">
            <ShieldCheck className="h-3.5 w-3.5 text-institutional-800" />
            <span>AUTHORIZED PORTAL</span>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-slateText-primary tracking-tight">Sign In</h2>
            <p className="text-xs text-slateText-secondary mt-1">
              Use your university registration number, employee ID, or vendor ID.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-md bg-rose-50 border border-rose-200 text-rose-800 text-xs"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-slateText-secondary mb-1.5"
                >
                  User ID
                </label>
                <div className="relative">
                  <UserIcon className="h-4 w-4 stroke-[1.5] text-slateText-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-username"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. 12301234 or admin"
                    className="w-full pl-9 pr-3 py-2 text-xs bg-white rounded-md border border-surface-border text-slateText-primary placeholder-slateText-muted focus:outline-none focus:ring-2 focus:ring-institutional-700 focus:border-institutional-700 font-mono"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-slateText-secondary mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 stroke-[1.5] text-slateText-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPw ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full pl-9 pr-9 py-2 text-xs bg-white rounded-md border border-surface-border text-slateText-primary placeholder-slateText-muted focus:outline-none focus:ring-2 focus:ring-institutional-700 focus:border-institutional-700 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slateText-muted hover:text-slateText-primary"
                  >
                    {showPw ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-institutional-900 hover:bg-institutional-800 text-white font-medium text-xs rounded-md transition-colors shadow-xs disabled:opacity-60"
            >
              <span>{isSubmitting ? 'Signing in...' : 'Sign In to Campus System'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </form>

          {/* 1-Click Presentation Personas */}
          <div className="pt-5 border-t border-surface-border space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slateText-secondary flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5 text-institutional-800" />
                One-Click Role Access
              </span>
              <span className="text-[11px] font-mono text-slateText-muted">
                Default: CampusPass@2026
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DEMO_PERSONAS.map((p) => {
                const selected = username === p.username;
                return (
                  <button
                    key={p.username}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleOneClickPersona(p)}
                    className={`text-left p-2.5 rounded-md border text-xs transition-colors focus:outline-none focus:ring-2 focus:ring-institutional-700 ${
                      selected
                        ? 'border-institutional-800 bg-institutional-50'
                        : 'border-surface-border bg-surface-subtle hover:bg-white hover:border-institutional-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slateText-primary truncate">{p.name}</span>
                      <span className="font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-white border border-surface-border text-institutional-900 shrink-0">
                        {p.role_label}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slateText-muted mt-1 font-mono">
                      <span className="truncate font-sans">{p.subtitle}</span>
                      <span>{p.username}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-surface-subtle px-6 py-3 border-t border-surface-border flex items-center justify-between text-[11px] font-mono text-slateText-muted">
          <span>Division of Transportation & Estate Operations</span>
          <span>12 Monitored Grounds</span>
        </div>
      </div>
    </div>
  );
};
