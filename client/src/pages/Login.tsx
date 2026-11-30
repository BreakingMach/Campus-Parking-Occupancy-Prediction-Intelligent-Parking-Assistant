import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PredictiveArcCanvas } from "@designcodeio/threeui";
import "@designcodeio/threeui/style.css";
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, Lock, User as UserIcon, ArrowRight, Building2, KeyRound, AlertCircle } from 'lucide-react';
import { DEMO_ACCOUNTS } from '../api/mockData';

export function Scene() {
  return (
    <div className="shader-frame">
      <PredictiveArcCanvas
        variant="ribbon-field"
        speed={1.00}
        pointerAmount={1.00}
        smoothing={0.035}
        hue={0}
        saturation={1.00}
        brightness={1.00}
        opacity={1.00}
      />
    </div>
  );
}

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('DemoPassword123!');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const ok = await login(username, password);
      if (ok) {
        if (username.startsWith('admin') || username.startsWith('warden')) {
          navigate('/admin');
        } else {
          navigate('/');
        }
      } else {
        setError('Invalid university credentials. Please check your username or select a demo account.');
      }
    } catch (err: any) {
      setError(err?.message || 'Authentication error. Please retry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSelectDemo = (demo: typeof DEMO_ACCOUNTS[0]) => {
    setUsername(demo.username);
    setPassword(demo.password || 'DemoPassword123!');
    setError(null);
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 bg-slate-950 overflow-hidden">
      {/* 3D Shader Background */}
      <Scene />

      {/* Subtle overlay gradient to ensure high readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-slate-900/60 to-slate-950/80 pointer-events-none z-[1]" />

      {/* Floating Institutional Auth Card */}
      <div className="relative z-10 w-full max-w-lg bg-surface/95 backdrop-blur-md rounded-lg border border-surface-border shadow-2xl overflow-hidden">
        {/* Header Ribbon */}
        <div className="border-b border-surface-border bg-surface-subtle px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-md bg-institutional-900 flex items-center justify-center text-white font-bold tracking-tight">
                <Building2 className="h-5 w-5 stroke-[1.5]" />
              </div>
              <div>
                <h1 className="text-base font-semibold tracking-tight text-slateText-primary leading-tight">
                  Lovely Professional University
                </h1>
                <p className="text-xs font-mono text-slateText-secondary tracking-wide uppercase">
                  Campus Parking Intelligence & Prediction System
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-institutional-50 text-institutional-800 text-xs font-mono font-medium rounded border border-institutional-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>TLS 1.3 SECURE</span>
            </div>
          </div>
        </div>

        {/* Card Body */}
        <div className="p-8">
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-slateText-primary tracking-tight">
              Institutional Single Sign-On
            </h2>
            <p className="text-xs text-slateText-secondary mt-1">
              Authenticate using your university portal credentials or select an operational demo role below.
            </p>
          </div>

          {error && (
            <div className="mb-5 flex items-start gap-2.5 p-3 rounded-md bg-red-50 border border-red-200 text-red-800 text-xs">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
              <div>{error}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-slateText-secondary mb-1.5">
                University ID / Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slateText-muted">
                  <UserIcon className="h-4 w-4 stroke-[1.5]" />
                </div>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. admin or 12104592"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-surface rounded-md border border-surface-border text-slateText-primary placeholder-slateText-muted focus:outline-none focus:ring-2 focus:ring-institutional-600 focus:border-institutional-600 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-slateText-secondary mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slateText-muted">
                  <Lock className="h-4 w-4 stroke-[1.5]" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter security password"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-surface rounded-md border border-surface-border text-slateText-primary placeholder-slateText-muted focus:outline-none focus:ring-2 focus:ring-institutional-600 focus:border-institutional-600 font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-2 flex items-center justify-center gap-2 py-2.5 px-4 bg-institutional-900 hover:bg-institutional-800 text-white font-medium text-sm rounded-md transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-institutional-600 focus:ring-offset-2 disabled:opacity-75"
            >
              <span>{isSubmitting ? 'Authenticating...' : 'Sign In to Campus Console'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Quick Demo Access Switcher */}
          <div className="mt-8 pt-6 border-t border-surface-border">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slateText-secondary flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5 text-institutional-700" />
                Quick Demo Role Switcher
              </span>
              <span className="text-[11px] font-mono text-slateText-muted">Instant Pre-fill</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((demo) => {
                const isSelected = username === demo.username;
                return (
                  <button
                    key={demo.username}
                    type="button"
                    onClick={() => handleSelectDemo(demo)}
                    className={`flex flex-col text-left p-2.5 rounded-md border text-xs transition-all ${
                      isSelected
                        ? 'border-institutional-600 bg-institutional-50/70 text-institutional-950 font-medium'
                        : 'border-surface-border bg-surface-subtle/80 hover:bg-surface text-slateText-secondary'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="font-semibold text-slateText-primary">{demo.role_label}</span>
                      <span className="font-mono text-[10px] uppercase text-slateText-muted">{demo.role}</span>
                    </div>
                    <span className="text-[11px] text-slateText-muted truncate mt-0.5">{demo.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Card Footer */}
        <div className="bg-surface-subtle px-8 py-3.5 border-t border-surface-border flex items-center justify-between text-[11px] text-slateText-muted">
          <span>Campus Estate & Facility Division</span>
          <span className="font-mono">Release 2.4.1 (IST)</span>
        </div>
      </div>
    </div>
  );
};
