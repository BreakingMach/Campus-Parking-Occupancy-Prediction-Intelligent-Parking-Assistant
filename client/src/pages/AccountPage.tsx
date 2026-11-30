import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Lock, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchBlocks, updateHomeBlock, changePassword } from '../api/client';
import type { CampusBlock } from '../types';

export const AccountPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [blocks, setBlocks] = useState<CampusBlock[]>([]);
  const [homeBlock, setHomeBlock] = useState<string>(user?.home_block || '');
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    fetchBlocks()
      .then(setBlocks)
      .catch(() => {});
  }, []);

  useEffect(() => {
    setHomeBlock(user?.home_block || '');
  }, [user?.home_block]);

  const handleSaveBlock = async () => {
    setStatusMsg(null);
    try {
      await updateHomeBlock(homeBlock || null);
      await refreshUser();
      setStatusMsg({ tone: 'ok', text: homeBlock ? 'Home block updated.' : 'Home block cleared.' });
    } catch (err) {
      setStatusMsg({ tone: 'err', text: err instanceof Error ? err.message : 'Update failed' });
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    if (newPw !== confirmPw) {
      setStatusMsg({ tone: 'err', text: 'New passwords do not match.' });
      return;
    }
    try {
      const res = await changePassword(curPw, newPw);
      setCurPw('');
      setNewPw('');
      setConfirmPw('');
      await refreshUser();
      setStatusMsg({ tone: 'ok', text: 'Password updated successfully.' });
      if (user?.must_change_password) {
        setTimeout(() => navigate(res.redirect || '/'), 700);
      }
    } catch (err) {
      setStatusMsg({ tone: 'err', text: err instanceof Error ? err.message : 'Password change failed' });
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 pointer-events-none">
      {user.must_change_password && (
        <div className="bg-amber-50/95 backdrop-blur-md border border-amber-300 text-amber-900 rounded-lg p-4 flex items-start gap-3 text-xs pointer-events-auto shadow-sm">
          <KeyRound className="h-4 w-4 text-amber-700 mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Set your permanent password to unlock access</p>
            <p className="mt-0.5">You signed in with a one-time password. Update it below to proceed.</p>
          </div>
        </div>
      )}

      {/* User Header Card */}
      <div className="bg-white/95 backdrop-blur-md p-5 rounded-lg border border-surface-border shadow-sm flex flex-col sm:flex-row sm:items-center gap-4 pointer-events-auto">
        <div className="h-12 w-12 rounded-md bg-institutional-900 text-white font-mono text-lg font-bold flex items-center justify-center shrink-0">
          {(user.full_name || user.username).slice(0, 1).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-bold text-slateText-primary truncate">{user.full_name || user.username}</h1>
          <p className="text-xs font-mono text-slateText-secondary">
            ID: <strong>{user.username}</strong>
            {user.department ? ` · ${user.department}` : ''}
          </p>
        </div>
        <span className="text-xs font-mono font-semibold uppercase px-3 py-1 rounded bg-institutional-50 text-institutional-900 border border-institutional-200 self-start sm:self-auto">
          {user.role_label}
        </span>
      </div>

      {statusMsg && (
        <div
          className={`rounded-md px-4 py-2.5 text-xs font-medium border pointer-events-auto ${
            statusMsg.tone === 'ok'
              ? 'bg-emerald-50/95 border-emerald-200 text-emerald-800'
              : 'bg-rose-50/95 border-rose-200 text-rose-800'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pointer-events-auto">
        <div className="bg-white/95 backdrop-blur-md p-5 rounded-lg border border-surface-border shadow-sm space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-slateText-primary flex items-center gap-2">
              <Building2 className="h-4 w-4 text-institutional-800" />
              <span>Default Home Block</span>
            </h2>
            <p className="text-xs text-slateText-muted mt-1">
              Parking recommendations originate from your home block unless another block is selected.
            </p>
          </div>
          <select
            value={homeBlock}
            onChange={(e) => setHomeBlock(e.target.value)}
            className="w-full bg-surface-subtle border border-surface-border rounded-md px-3 py-2 text-xs font-medium"
          >
            <option value="">None (choose manually each visit)</option>
            {blocks.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleSaveBlock}
            className="w-full py-2 px-4 rounded-md bg-slate-900 hover:bg-institutional-900 text-white text-xs font-medium transition-colors"
          >
            Save Home Block
          </button>
        </div>

        <form
          onSubmit={handlePasswordChange}
          className="bg-white/95 backdrop-blur-md p-5 rounded-lg border border-surface-border shadow-sm space-y-3.5"
        >
          <div>
            <h2 className="text-sm font-semibold text-slateText-primary flex items-center gap-2">
              <Lock className="h-4 w-4 text-institutional-800" />
              <span>Change Password</span>
            </h2>
            <p className="text-xs text-slateText-muted mt-1">
              Minimum {user.role === 'admin' ? 12 : 8} characters including letters and numbers.
            </p>
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase text-slateText-secondary mb-1">
              Current Password
            </label>
            <input
              type="password"
              required
              value={curPw}
              onChange={(e) => setCurPw(e.target.value)}
              className="w-full bg-surface-subtle border border-surface-border rounded-md px-3 py-2 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase text-slateText-secondary mb-1">
              New Password
            </label>
            <input
              type="password"
              required
              minLength={user.role === 'admin' ? 12 : 8}
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              className="w-full bg-surface-subtle border border-surface-border rounded-md px-3 py-2 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase text-slateText-secondary mb-1">
              Confirm Password
            </label>
            <input
              type="password"
              required
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              className="w-full bg-surface-subtle border border-surface-border rounded-md px-3 py-2 text-xs font-mono"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2 px-4 rounded-md bg-institutional-900 hover:bg-institutional-800 text-white text-xs font-medium transition-colors"
          >
            Update Password
          </button>
        </form>
      </div>
    </div>
  );
};
