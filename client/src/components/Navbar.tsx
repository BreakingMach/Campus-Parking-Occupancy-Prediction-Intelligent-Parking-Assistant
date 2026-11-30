import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Compass,
  LayoutDashboard,
  Eye,
  BarChart3,
  MapPin,
  LogOut,
  Building2,
  Cpu,
  UserCheck
} from 'lucide-react';
import { UserRole } from '../types';

export const Navbar: React.FC = () => {
  const { user, logout, switchRole, availableDemoAccounts } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Driver Assistant', path: '/', icon: Compass },
    { name: 'Operations Console', path: '/admin', icon: LayoutDashboard },
    { name: 'Vision AI Lab', path: '/vision', icon: Eye },
    { name: 'Model Analytics', path: '/analytics', icon: BarChart3 },
    { name: 'Campus Grounds', path: '/zones', icon: MapPin },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-surface-border bg-surface/95 backdrop-blur">
      {/* Top Utility Ribbon */}
      <div className="bg-surface-subtle border-b border-surface-border px-4 sm:px-6 py-1.5 flex items-center justify-between text-xs">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-slateText-primary tracking-tight">
            Lovely Professional University
          </span>
          <span className="text-slateText-muted hidden md:inline">|</span>
          <span className="text-slateText-secondary hidden md:inline font-mono">
            Campus Parking Intelligence & Assistant System
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 font-mono text-[11px] text-slateText-secondary">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>2,185 BAYS MONITORED</span>
          </div>

          <div className="hidden lg:flex items-center gap-1 font-mono text-[11px] text-slateText-muted">
            <Cpu className="h-3 w-3 text-institutional-700" />
            <span>ML ENSEMBLE ACTIVE (MAE 8.12)</span>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Brand & Logo */}
        <div className="flex items-center gap-6">
          <NavLink to="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-md bg-institutional-900 flex items-center justify-center text-white font-bold shadow-sm">
              <Building2 className="h-5 w-5 stroke-[1.5]" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold tracking-tight text-slateText-primary">
                LPU Parking Intelligence
              </span>
              <span className="text-[11px] font-mono text-slateText-muted">
                Phagwara, Punjab
              </span>
            </div>
          </NavLink>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-institutional-50 text-institutional-800 border border-institutional-200'
                        : 'text-slateText-secondary hover:text-slateText-primary hover:bg-surface-muted'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 stroke-[1.5]" />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Right Section: User & Role Switcher */}
        <div className="flex items-center gap-3">
          {/* Quick Role Switcher */}
          <div className="hidden sm:flex items-center gap-1 bg-surface-muted p-1 rounded-md border border-surface-border">
            <span className="text-[11px] font-mono text-slateText-muted px-2 flex items-center gap-1">
              <UserCheck className="h-3 w-3" />
              Role:
            </span>
            <select
              value={user?.role || 'admin'}
              onChange={(e) => switchRole(e.target.value as UserRole)}
              className="text-xs font-mono font-medium bg-surface text-slateText-primary border border-surface-border rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-institutional-600 cursor-pointer"
            >
              {availableDemoAccounts.map((a) => (
                <option key={a.role} value={a.role}>
                  {a.role_label} ({a.username})
                </option>
              ))}
            </select>
          </div>

          {/* User Profile / Logout */}
          <div className="flex items-center gap-2 pl-2 border-l border-surface-border">
            <div className="hidden xl:flex flex-col text-right">
              <span className="text-xs font-medium text-slateText-primary">
                {user?.full_name || 'Administrator'}
              </span>
              <span className="text-[10px] font-mono text-slateText-muted uppercase">
                {user?.role_label || 'Admin'}
              </span>
            </div>

            <button
              onClick={handleLogout}
              title="Sign Out"
              className="p-2 rounded-md text-slateText-secondary hover:text-red-700 hover:bg-red-50 border border-transparent hover:border-red-200 transition-colors"
            >
              <LogOut className="h-4 w-4 stroke-[1.5]" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation bar */}
      <div className="md:hidden border-t border-surface-border bg-surface px-4 py-2 flex items-center justify-between overflow-x-auto gap-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs whitespace-nowrap font-medium transition-colors ${
                  isActive
                    ? 'bg-institutional-50 text-institutional-800 border border-institutional-200'
                    : 'text-slateText-secondary hover:text-slateText-primary'
                }`
              }
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </div>
    </header>
  );
};
