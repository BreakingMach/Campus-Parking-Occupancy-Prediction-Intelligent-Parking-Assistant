import React, { useState, useEffect, useCallback } from 'react';
import {
  Users as UsersIcon,
  UserPlus,
  Search,
  Pencil,
  Key,
  Unlock,
  Trash2,
  Download,
  FileUp,
  X,
  Copy,
} from 'lucide-react';
import {
  fetchUsers,
  fetchRoles,
  fetchBlocks,
  createUserAccount,
  updateUserAccount,
  resetUserPassword,
  unlockUserAccount,
  deleteUserAccount,
  importUsersCsv,
  fetchAuditLog,
} from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { User, RoleMeta, CampusBlock, AuditEntry } from '../types';

export const UsersPage: React.FC = () => {
  const { user: me } = useAuth();
  const [tab, setTab] = useState<'users' | 'import' | 'audit'>('users');
  const [roles, setRoles] = useState<RoleMeta[]>([]);
  const [blocks, setBlocks] = useState<CampusBlock[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [fUsername, setFUsername] = useState('');
  const [fRole, setFRole] = useState('student');
  const [fName, setFName] = useState('');
  const [fBlock, setFBlock] = useState('');
  const [fDept, setFDept] = useState('');
  const [fExpires, setFExpires] = useState('');
  const [fActive, setFActive] = useState(true);
  const [formErr, setFormErr] = useState<string | null>(null);

  // One-time password modal
  const [credModal, setCredModal] = useState<{ title: string; username: string; pw: string } | null>(null);

  // CSV Import state
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [importRes, setImportRes] = useState<{
    created: Array<{ username: string; full_name: string; role: string; home_block?: string; temporary_password: string }>;
    errors: Array<{ line: number; username?: string; error: string }>;
    created_count: number;
    error_count: number;
  } | null>(null);

  // Audit Log state
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([]);
  const [auditActor, setAuditActor] = useState('');
  const [auditAction, setAuditAction] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const loadRef = useCallback(async () => {
    try {
      const [r, b] = await Promise.all([fetchRoles(), fetchBlocks()]);
      setRoles(r);
      setBlocks(b);
    } catch {
      // handled
    }
  }, []);

  const loadUsers = useCallback(async () => {
    try {
      const res = await fetchUsers({ role: roleFilter || undefined, q: search.trim() || undefined });
      setUsers(res.users);
      setCounts(res.counts);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to load users');
    }
  }, [roleFilter, search]);

  const loadAudit = useCallback(async () => {
    try {
      const res = await fetchAuditLog({
        limit: 100,
        offset: 0,
        actor: auditActor.trim() || undefined,
        action: auditAction || undefined,
      });
      setAuditEntries(res.entries);
    } catch {
      // ignore
    }
  }, [auditActor, auditAction]);

  useEffect(() => {
    loadRef();
  }, [loadRef]);

  useEffect(() => {
    const t = setTimeout(loadUsers, 200);
    return () => clearTimeout(t);
  }, [loadUsers]);

  useEffect(() => {
    if (tab === 'audit') loadAudit();
  }, [tab, loadAudit]);

  const openModal = (target?: User) => {
    setEditing(target || null);
    setFUsername(target ? target.username : '');
    setFRole(target ? target.role : 'student');
    setFName(target ? target.full_name || '' : '');
    setFBlock(target ? target.home_block || '' : '');
    setFDept(target ? target.department || '' : '');
    setFExpires(target?.expires_at ? target.expires_at.slice(0, 10) : '');
    setFActive(target ? target.is_active !== false : true);
    setFormErr(null);
    setModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr(null);
    try {
      if (editing) {
        const body: Record<string, unknown> = {
          full_name: fName.trim(),
          home_block: fBlock || null,
          department: fDept.trim() || null,
        };
        if (editing.id !== me?.id) {
          body.role = fRole;
          body.is_active = fActive;
        }
        body.expires_at = fExpires || null;
        await updateUserAccount(editing.id, body);
        setModalOpen(false);
        setNotice(`Saved user ${editing.username}.`);
      } else {
        const res = await createUserAccount({
          username: fUsername.trim(),
          role: fRole,
          full_name: fName.trim(),
          home_block: fBlock || null,
          department: fDept.trim() || null,
          expires_at: fExpires || null,
        });
        setModalOpen(false);
        setCredModal({
          title: 'Account Created',
          username: res.user.username,
          pw: res.temporary_password,
        });
      }
      loadUsers();
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Operation failed');
    }
  };

  const handleResetPw = async (u: User) => {
    if (!confirm(`Reset password for ${u.username}? Active sessions will be signed out.`)) return;
    try {
      const res = await resetUserPassword(u.id);
      setCredModal({ title: 'Password Reset', username: u.username, pw: res.temporary_password });
      loadUsers();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Reset failed');
    }
  };

  const handleUnlock = async (u: User) => {
    try {
      await unlockUserAccount(u.id);
      setNotice(`Unlocked ${u.username}.`);
      loadUsers();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unlock failed');
    }
  };

  const handleDelete = async (u: User) => {
    if (!confirm(`Delete ${u.username} permanently?`)) return;
    try {
      await deleteUserAccount(u.id);
      setNotice(`Deleted ${u.username}.`);
      loadUsers();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const downloadCsv = (filename: string, content: string) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type: 'text/csv' }));
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const handleImport = async () => {
    if (!csvFile) return;
    const fd = new FormData();
    fd.append('file', csvFile);
    try {
      const res = await importUsersCsv(fd);
      setImportRes(res);
      setCsvFile(null);
      loadUsers();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Import failed');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 pointer-events-none">
      {/* Header */}
      <div className="bg-slate-950/75 backdrop-blur-md border border-white/15 rounded-lg p-5 text-white shadow-lg flex flex-col sm:flex-row justify-between sm:items-center gap-3 pointer-events-auto">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <UsersIcon className="h-3.5 w-3.5 text-institutional-300" />
            <span>Identity & Role Administration</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight mt-0.5">Users & Access Control</h1>
          <p className="text-xs text-slate-300 mt-0.5">
            Issue accounts, assign home blocks, manage CSV imports, reset passwords, and review system audit logs.
          </p>
        </div>

        <div className="flex bg-black/40 p-1 rounded-md border border-white/15 text-xs font-mono self-start sm:self-auto">
          {(['users', 'import', 'audit'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3.5 py-1.5 rounded capitalize transition-colors ${
                tab === t ? 'bg-white text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
              }`}
            >
              {t === 'audit' ? 'Audit Log' : t === 'import' ? 'Bulk Import' : 'Users'}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className="bg-institutional-50/95 border border-institutional-200 text-institutional-900 rounded-md px-4 py-2.5 text-xs font-medium pointer-events-auto">
          {notice}
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-4 pointer-events-auto">
          {/* Role Counters */}
          <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
            {roles.map((r) => (
              <button
                key={r.role}
                type="button"
                onClick={() => setRoleFilter((prev) => (prev === r.role ? '' : r.role))}
                className={`text-left bg-white/95 backdrop-blur-md p-3 rounded-lg border shadow-sm transition-colors ${
                  roleFilter === r.role
                    ? 'border-institutional-800 ring-1 ring-institutional-600/20'
                    : 'border-surface-border hover:border-institutional-400'
                }`}
              >
                <span className="text-[10px] font-mono uppercase tracking-wider text-slateText-muted block">
                  {r.label}
                </span>
                <span className="text-xl font-mono font-bold text-slateText-primary tabular-nums">
                  {counts[r.role] || 0}
                </span>
              </button>
            ))}
          </div>

          <div className="bg-white/95 backdrop-blur-md rounded-lg border border-surface-border shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-surface-border flex flex-col md:flex-row gap-3">
              <div className="flex-1 flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="h-3.5 w-3.5 text-slateText-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search ID, name, department, block..."
                    className="w-full bg-surface-subtle border border-surface-border rounded-md pl-8 pr-3 py-2 text-xs"
                  />
                </div>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="bg-surface-subtle border border-surface-border rounded-md px-3 py-2 text-xs font-medium"
                >
                  <option value="">All roles</option>
                  {roles.map((r) => (
                    <option key={r.role} value={r.role}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => openModal()}
                className="bg-institutional-900 hover:bg-institutional-800 text-white px-4 py-2 rounded-md text-xs font-medium flex items-center justify-center gap-1.5"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Add User</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-subtle border-b border-surface-border font-mono uppercase text-[11px] text-slateText-secondary">
                  <tr>
                    <th className="px-4 py-3 font-semibold">User ID</th>
                    <th className="px-4 py-3 font-semibold">Name</th>
                    <th className="px-4 py-3 font-semibold">Role</th>
                    <th className="px-4 py-3 font-semibold">Home Block</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Last Sign-In</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {users.map((u) => {
                    const isSelf = u.id === me?.id;
                    return (
                      <tr key={u.id} className="hover:bg-surface-subtle/60">
                        <td className="px-4 py-3 font-mono font-semibold text-slateText-primary">
                          {u.username}
                          {isSelf && <span className="ml-1 text-[10px] font-sans text-institutional-800">(you)</span>}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slateText-primary">{u.full_name || '—'}</div>
                          {u.department && <div className="text-[11px] text-slateText-muted">{u.department}</div>}
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] uppercase">{u.role_label}</td>
                        <td className="px-4 py-3 text-slateText-secondary">
                          {blocks.find((b) => b.id === u.home_block)?.name || u.home_block || '—'}
                        </td>
                        <td className="px-4 py-3 font-mono text-[10px] uppercase">
                          <span
                            className={`px-2 py-0.5 rounded border ${
                              !u.is_active
                                ? 'bg-surface-muted text-slateText-muted border-surface-border'
                                : u.is_locked || u.is_expired
                                ? 'bg-rose-50 text-rose-800 border-rose-200'
                                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            }`}
                          >
                            {!u.is_active ? 'Disabled' : u.is_expired ? 'Expired' : u.is_locked ? 'Locked' : 'Active'}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-slateText-muted">
                          {u.last_login_at ? new Date(u.last_login_at).toLocaleString() : 'Never'}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                          <button
                            type="button"
                            onClick={() => openModal(u)}
                            title="Edit user"
                            className="p-1.5 rounded hover:bg-surface-muted text-slateText-secondary"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResetPw(u)}
                            title="Reset password"
                            className="p-1.5 rounded hover:bg-amber-50 text-amber-700"
                          >
                            <Key className="h-3.5 w-3.5" />
                          </button>
                          {u.is_locked && (
                            <button
                              type="button"
                              onClick={() => handleUnlock(u)}
                              title="Unlock"
                              className="p-1.5 rounded hover:bg-emerald-50 text-emerald-700"
                            >
                              <Unlock className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => handleDelete(u)}
                              title="Delete"
                              className="p-1.5 rounded hover:bg-rose-50 text-rose-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'import' && (
        <div className="bg-white/95 backdrop-blur-md p-6 rounded-lg border border-surface-border shadow-sm space-y-4 pointer-events-auto">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex-1 space-y-2">
              <h2 className="text-sm font-semibold text-slateText-primary">Bulk Import Users via CSV</h2>
              <p className="text-xs text-slateText-secondary">
                Required header columns: <code className="font-mono bg-surface-muted px-1 rounded">username</code>,{' '}
                <code className="font-mono bg-surface-muted px-1 rounded">role</code>. Optional:{' '}
                <code className="font-mono bg-surface-muted px-1 rounded">full_name</code>,{' '}
                <code className="font-mono bg-surface-muted px-1 rounded">home_block</code>,{' '}
                <code className="font-mono bg-surface-muted px-1 rounded">department</code>,{' '}
                <code className="font-mono bg-surface-muted px-1 rounded">expires_at</code>.
              </p>
              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    'users_template.csv',
                    'username,full_name,role,home_block,department,expires_at\n12301234,Aarav Sharma,student,Block_26_CSE,School of CSE,\n'
                  )
                }
                className="text-xs font-mono font-medium text-institutional-800 hover:underline flex items-center gap-1"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download CSV Template</span>
              </button>
            </div>
            <div className="md:w-80 space-y-2 text-xs">
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-slateText-secondary"
              />
              <button
                type="button"
                disabled={!csvFile}
                onClick={handleImport}
                className="w-full py-2 px-4 rounded-md bg-institutional-900 hover:bg-institutional-800 disabled:opacity-50 text-white font-medium flex items-center justify-center gap-1.5"
              >
                <FileUp className="h-3.5 w-3.5" />
                <span>Import Accounts</span>
              </button>
            </div>
          </div>

          {importRes && (
            <div className="pt-4 border-t border-surface-border space-y-3 text-xs font-mono">
              <div className="flex gap-2">
                <span className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                  {importRes.created_count} Created
                </span>
                <span className="px-2.5 py-1 rounded bg-surface-muted text-slateText-secondary border border-surface-border">
                  {importRes.error_count} Skipped
                </span>
              </div>
              {importRes.created_count > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      'one_time_passwords.csv',
                      'username,full_name,role,home_block,one_time_password\n' +
                        importRes.created
                          .map((r) => `${r.username},${r.full_name},${r.role},${r.home_block || ''},${r.temporary_password}`)
                          .join('\n')
                    )
                  }
                  className="px-3 py-1.5 rounded bg-slate-900 text-white font-medium"
                >
                  Download Issued One-Time Passwords
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'audit' && (
        <div className="bg-white/95 backdrop-blur-md rounded-lg border border-surface-border shadow-sm overflow-hidden pointer-events-auto">
          <div className="px-5 py-4 border-b border-surface-border flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="flex-1">
              <h2 className="text-sm font-semibold text-slateText-primary">System Audit Log</h2>
              <p className="text-xs text-slateText-muted">Authentication, role mutations, overrides, and ROI updates.</p>
            </div>
            <input
              type="search"
              value={auditActor}
              onChange={(e) => setAuditActor(e.target.value)}
              placeholder="Filter actor ID"
              className="bg-surface-subtle border border-surface-border rounded-md px-3 py-1.5 text-xs font-mono"
            />
            <input
              type="text"
              value={auditAction}
              onChange={(e) => setAuditAction(e.target.value)}
              placeholder="Action key (optional)"
              className="bg-surface-subtle border border-surface-border rounded-md px-3 py-1.5 text-xs font-mono"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-surface-subtle border-b border-surface-border uppercase text-[11px] text-slateText-secondary">
                <tr>
                  <th className="px-4 py-2.5">Timestamp</th>
                  <th className="px-4 py-2.5">Actor</th>
                  <th className="px-4 py-2.5">Action</th>
                  <th className="px-4 py-2.5">Target</th>
                  <th className="px-4 py-2.5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {auditEntries.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-2.5 whitespace-nowrap text-slateText-muted">
                      {new Date(a.ts).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-slateText-primary">{a.actor_username || '—'}</td>
                    <td className="px-4 py-2.5">{a.action}</td>
                    <td className="px-4 py-2.5 text-slateText-secondary">{a.target || '—'}</td>
                    <td className="px-4 py-2.5 text-[11px] text-slateText-muted max-w-md truncate">
                      {a.detail ? JSON.stringify(a.detail) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 pointer-events-auto">
          <form
            onSubmit={handleSaveUser}
            className="bg-white rounded-lg border border-surface-border max-w-lg w-full shadow-2xl overflow-hidden"
          >
            <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="text-sm font-semibold">{editing ? `Edit ${editing.username}` : 'Add User Account'}</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-[11px] font-semibold uppercase text-slateText-secondary mb-1">User ID</label>
                <input
                  required
                  disabled={!!editing}
                  value={fUsername}
                  onChange={(e) => setFUsername(e.target.value)}
                  className="w-full bg-surface-subtle border border-surface-border rounded-md px-3 py-2 font-mono disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-slateText-secondary mb-1">Role</label>
                <select
                  value={fRole}
                  disabled={editing?.id === me?.id}
                  onChange={(e) => setFRole(e.target.value)}
                  className="w-full bg-surface-subtle border border-surface-border rounded-md px-3 py-2"
                >
                  {roles.map((r) => (
                    <option key={r.role} value={r.role}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold uppercase text-slateText-secondary mb-1">Full Name</label>
                <input
                  value={fName}
                  onChange={(e) => setFName(e.target.value)}
                  className="w-full bg-surface-subtle border border-surface-border rounded-md px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-slateText-secondary mb-1">Home Block</label>
                <select
                  value={fBlock}
                  onChange={(e) => setFBlock(e.target.value)}
                  className="w-full bg-surface-subtle border border-surface-border rounded-md px-3 py-2"
                >
                  <option value="">None</option>
                  {blocks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-slateText-secondary mb-1">Department</label>
                <input
                  value={fDept}
                  onChange={(e) => setFDept(e.target.value)}
                  className="w-full bg-surface-subtle border border-surface-border rounded-md px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-slateText-secondary mb-1">Expires</label>
                <input
                  type="date"
                  value={fExpires}
                  onChange={(e) => setFExpires(e.target.value)}
                  className="w-full bg-surface-subtle border border-surface-border rounded-md px-3 py-2 font-mono"
                />
              </div>
              <label className="flex items-center gap-2 self-end pb-2 font-medium">
                <input
                  type="checkbox"
                  checked={fActive}
                  disabled={editing?.id === me?.id}
                  onChange={(e) => setFActive(e.target.checked)}
                  className="accent-institutional-800"
                />
                <span>Account Active</span>
              </label>
              {formErr && (
                <div className="sm:col-span-2 bg-rose-50 border border-rose-200 text-rose-800 rounded p-2">{formErr}</div>
              )}
            </div>
            <div className="px-5 py-3.5 bg-surface-subtle border-t border-surface-border flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-3.5 py-2 rounded-md border border-surface-border bg-white font-medium"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-md bg-institutional-900 text-white font-medium">
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Temporary Password Modal */}
      {credModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 pointer-events-auto">
          <div className="bg-white rounded-lg border border-surface-border max-w-md w-full shadow-2xl overflow-hidden">
            <div className="bg-emerald-700 text-white px-5 py-3.5 text-sm font-semibold">{credModal.title}</div>
            <div className="p-5 space-y-4 text-xs">
              <p className="text-slateText-secondary">
                Temporary one-time password for <strong className="font-mono text-slateText-primary">{credModal.username}</strong>:
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-base font-mono font-bold bg-surface-muted border border-surface-border rounded px-3 py-2.5 text-center select-all">
                  {credModal.pw}
                </code>
                <button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(credModal.pw)}
                  className="p-3 bg-slate-900 text-white rounded hover:bg-slate-800"
                  title="Copy password"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="px-5 py-3 bg-surface-subtle border-t border-surface-border flex justify-end">
              <button
                type="button"
                onClick={() => setCredModal(null)}
                className="px-4 py-1.5 bg-slate-900 text-white rounded text-xs font-medium"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
