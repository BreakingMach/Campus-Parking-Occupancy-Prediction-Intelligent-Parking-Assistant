import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  RefreshCw,
  Bell,
  Ban,
  ClipboardList,
  Check,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchSnapshot,
  fetchOverrides,
  setZoneOverride,
  clearZoneOverride,
  fetchReports,
  fetchReportCategories,
  createReport,
  resolveReport,
} from '../api/client';
import type {
  SnapshotResponse,
  OverrideItem,
  ViolationReport,
  ReportCategory,
} from '../types';

const STATUS_BADGE: Record<string, { label: string; cls: string; dot: string }> = {
  AVAILABLE: { label: 'Available', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200', dot: 'bg-emerald-500' },
  FILLING_FAST: { label: 'Filling Fast', cls: 'bg-amber-50 text-amber-800 border-amber-200', dot: 'bg-amber-500' },
  SATURATED: { label: 'Saturated', cls: 'bg-rose-50 text-rose-800 border-rose-200', dot: 'bg-rose-500' },
  CLOSED: { label: 'Closed', cls: 'bg-slate-200 text-slate-700 border-slate-300', dot: 'bg-slate-500' },
  FULL: { label: 'Full (Override)', cls: 'bg-rose-50 text-rose-800 border-rose-200', dot: 'bg-rose-500' },
};

export const EstateConsole: React.FC = () => {
  const { hasPermission } = useAuth();
  const [snapshot, setSnapshot] = useState<SnapshotResponse | null>(null);
  const [overrides, setOverrides] = useState<OverrideItem[]>([]);
  const [reports, setReports] = useState<ViolationReport[]>([]);
  const [categories, setCategories] = useState<ReportCategory[]>([]);
  const [reportFilter, setReportFilter] = useState<'open' | 'resolved' | ''>('open');
  const [error, setError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Override Form State
  const [ovZone, setOvZone] = useState<string>('');
  const [ovStatus, setOvStatus] = useState<'FULL' | 'CLOSED'>('FULL');
  const [ovMinutes, setOvMinutes] = useState<string>('60');
  const [ovReason, setOvReason] = useState<string>('');

  // Report Form State
  const [rpZone, setRpZone] = useState<string>('');
  const [rpCat, setRpCat] = useState<string>('');
  const [rpPlate, setRpPlate] = useState<string>('');
  const [rpDesc, setRpDesc] = useState<string>('');
  const [resolvingId, setResolvingId] = useState<number | null>(null);
  const [resolveNote, setResolveNote] = useState<string>('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const canOverride = hasPermission('override_zone');
  const canReport = hasPermission('report_violation');
  const canViewReports = hasPermission('view_reports');
  const canResolveReports = hasPermission('resolve_reports');

  const loadSnapshot = useCallback(async () => {
    try {
      const snap = await fetchSnapshot();
      setSnapshot(snap);
      setError(null);
      if (snap.zones.length > 0) {
        setOvZone((prev) => prev || snap.zones[0].zone_id);
        setRpZone((prev) => prev || snap.zones[0].zone_id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load telemetry snapshot.');
    }
  }, []);

  const loadOverridesList = useCallback(async () => {
    try {
      const res = await fetchOverrides();
      setOverrides(res.overrides);
    } catch {
      // handled gracefully
    }
  }, []);

  const loadReportsList = useCallback(async () => {
    if (!canViewReports) return;
    try {
      const res = await fetchReports(reportFilter || undefined);
      setReports(res.reports);
    } catch {
      // handled gracefully
    }
  }, [canViewReports, reportFilter]);

  useEffect(() => {
    loadSnapshot();
    loadOverridesList();
    if (canReport) {
      fetchReportCategories()
        .then((cats) => {
          setCategories(cats);
          if (cats.length > 0) setRpCat(cats[0].id);
        })
        .catch(() => {});
    }
    const t = setInterval(loadSnapshot, 10000);
    return () => clearInterval(t);
  }, [loadSnapshot, loadOverridesList, canReport]);

  useEffect(() => {
    loadReportsList();
    if (!canViewReports) return;
    const t = setInterval(loadReportsList, 30000);
    return () => clearInterval(t);
  }, [loadReportsList, canViewReports]);

  const handleApplyOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ovZone) return;
    try {
      await setZoneOverride(ovZone, {
        status: ovStatus,
        reason: ovReason.trim(),
        minutes: ovMinutes ? parseInt(ovMinutes, 10) : null,
      });
      setOvReason('');
      showToast('Ground override applied.');
      loadOverridesList();
      loadSnapshot();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not set override.');
    }
  };

  const handleClearOverride = async (zoneId: string) => {
    try {
      await clearZoneOverride(zoneId);
      showToast('Ground reopened.');
      loadOverridesList();
      loadSnapshot();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reopen ground.');
    }
  };

  const handleCreateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rpZone || !rpCat) return;
    try {
      await createReport({
        zone_id: rpZone,
        category: rpCat,
        vehicle_number: rpPlate.trim() || null,
        description: rpDesc.trim(),
      });
      setRpPlate('');
      setRpDesc('');
      showToast('Violation report filed.');
      loadReportsList();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not file report.');
    }
  };

  const handleResolveReport = async (reportId: number) => {
    try {
      await resolveReport(reportId, resolveNote.trim());
      setResolvingId(null);
      setResolveNote('');
      showToast('Report marked resolved.');
      loadReportsList();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to resolve report.');
    }
  };

  const zones = snapshot?.zones || [];
  const occPct = snapshot ? Math.round(snapshot.campus_occupancy_rate * 100) : 0;
  const maxCap = zones.reduce((m, z) => Math.max(m, z.operational_capacity), 350);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 pointer-events-none">
      {/* Header Bar */}
      <div className="bg-slate-950/75 backdrop-blur-md border border-white/15 rounded-lg p-5 text-white shadow-lg flex flex-col sm:flex-row justify-between sm:items-center gap-3 pointer-events-auto">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Shield className="h-3.5 w-3.5 text-institutional-300" />
            <span>Estate Control & Sensor Telemetry</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight mt-0.5">Campus Operations Console</h1>
          <p className="text-xs text-slate-300 mt-0.5">
            Live occupancy aggregation, saturation alerts, ground overrides, and field enforcement across 12 zones.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="text-xs font-mono text-slate-200 bg-black/40 px-3 py-1.5 rounded-md border border-white/15">
            {snapshot?.timestamp ? `Updated: ${new Date(snapshot.timestamp).toLocaleTimeString()}` : 'Syncing...'}
          </span>
          <button
            type="button"
            onClick={() => {
              loadSnapshot();
              loadOverridesList();
              loadReportsList();
            }}
            className="bg-institutional-700 hover:bg-institutional-600 text-white px-3.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {toastMsg && (
        <div className="bg-emerald-50/95 backdrop-blur-md border border-emerald-200 text-emerald-800 rounded-md px-4 py-2.5 text-xs font-medium pointer-events-auto shadow-sm">
          {toastMsg}
        </div>
      )}

      {error && (
        <div className="bg-rose-50/95 backdrop-blur-md border border-rose-200 text-rose-800 rounded-md px-4 py-2.5 text-xs pointer-events-auto shadow-sm">
          {error}
        </div>
      )}

      {snapshot?.data_mode && snapshot.data_mode !== 'live' && (
        <div className="bg-amber-50/95 backdrop-blur-md border border-amber-200 text-amber-900 rounded-md px-4 py-3 text-xs flex items-start gap-2.5 pointer-events-auto shadow-sm">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
          <p>
            {snapshot.data_mode === 'demo'
              ? 'Demo data active: no camera has reported yet. Counts are simulated. Ingest live camera observations via Cameras & ROI or POST /api/ingest.'
              : 'Estimated mode: cameras have not reported recently. Displaying normal-day profile.'}
          </p>
        </div>
      )}

      {/* KPI Ribbon */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pointer-events-auto">
        <div className="bg-white/95 backdrop-blur-md p-4 rounded-lg border border-surface-border shadow-sm">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slateText-muted block">
            Monitored Capacity
          </span>
          <div className="text-2xl font-mono font-bold text-slateText-primary mt-1 tabular-nums">
            {snapshot ? snapshot.total_capacity.toLocaleString() : '—'}
            <span className="text-xs font-sans font-normal text-slateText-muted ml-1">bays</span>
          </div>
          <span className="text-[11px] font-mono text-emerald-700">12 Instrumented Grounds</span>
        </div>

        <div className="bg-white/95 backdrop-blur-md p-4 rounded-lg border border-surface-border shadow-sm">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slateText-muted block">
            Campus Occupancy Rate
          </span>
          <div className="text-2xl font-mono font-bold text-slateText-primary mt-1 tabular-nums">
            {snapshot ? `${occPct}%` : '—%'}
          </div>
          <span
            className={`text-[11px] font-mono font-medium ${
              snapshot?.is_peak_hour ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {snapshot?.is_peak_hour ? 'Peak Window Active' : 'Steady Campus Flow'}
          </span>
        </div>

        <div className="bg-white/95 backdrop-blur-md p-4 rounded-lg border border-surface-border shadow-sm">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slateText-muted block">
            Currently Occupied
          </span>
          <div className="text-2xl font-mono font-bold text-slateText-primary mt-1 tabular-nums">
            {snapshot ? snapshot.total_occupied.toLocaleString() : '—'}
            <span className="text-xs font-sans font-normal text-slateText-muted ml-1">vehicles</span>
          </div>
          <span className="text-[11px] font-mono text-slateText-secondary">
            {snapshot ? `${snapshot.total_available.toLocaleString()} spaces free` : '—'}
          </span>
        </div>

        <div className="bg-white/95 backdrop-blur-md p-4 rounded-lg border border-surface-border shadow-sm">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slateText-muted block">
            Forecast Engine
          </span>
          <div className="text-lg font-mono font-bold text-institutional-900 mt-1.5 truncate">
            {snapshot?.model?.version || 'XGBoost Active'}
          </div>
          <span className="text-[11px] font-mono text-slateText-muted">
            Source: {snapshot?.model?.trained_on || 'calendar + lags'}
          </span>
        </div>
      </div>

      {/* Operational Alerts */}
      <div className="bg-white/95 backdrop-blur-md p-5 rounded-lg border border-surface-border shadow-sm space-y-3 pointer-events-auto">
        <div className="flex justify-between items-center border-b border-surface-border pb-3">
          <div>
            <h2 className="text-sm font-semibold text-slateText-primary flex items-center gap-2">
              <Bell className="h-4 w-4 text-institutional-800" />
              <span>Operational Alerts</span>
            </h2>
            <p className="text-xs text-slateText-muted">
              Zones forecast at or above 90%, elevated saturation probability, overrides, or stale camera feeds.
            </p>
          </div>
          <span className="text-xs font-mono font-medium px-2.5 py-1 rounded bg-surface-muted border border-surface-border text-slateText-secondary">
            {snapshot?.alerts?.length || 0} active
          </span>
        </div>
        {!snapshot?.alerts?.length ? (
          <p className="text-xs font-mono text-emerald-700 font-medium">
            No active alerts: all monitored grounds operating within normal range.
          </p>
        ) : (
          <ul className="space-y-2 text-xs">
            {snapshot.alerts.map((a, idx) => (
              <li
                key={`${a.zone_id}-${idx}`}
                className={`flex items-start gap-2.5 p-2.5 rounded-md border ${
                  a.severity === 'critical'
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : 'bg-amber-50 border-amber-200 text-amber-800'
                }`}
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <div>
                  <span className="font-mono font-semibold uppercase text-[10px] tracking-wider mr-2">
                    {a.type.replace(/_/g, ' ')}
                  </span>
                  <span>{a.message}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Operations Grid: Ground Overrides & Violation Reports */}
      {(canOverride || canReport || canViewReports) && (
        <div className={`grid grid-cols-1 ${canOverride ? 'xl:grid-cols-2' : ''} gap-6 pointer-events-auto`}>
          {canOverride && (
            <div className="bg-white/95 backdrop-blur-md p-5 rounded-lg border border-surface-border shadow-sm space-y-4">
              <div className="border-b border-surface-border pb-3">
                <h3 className="text-sm font-semibold text-slateText-primary flex items-center gap-2">
                  <Ban className="h-4 w-4 text-institutional-800" />
                  <span>Ground Overrides</span>
                </h3>
                <p className="text-xs text-slateText-muted mt-0.5">
                  Close a ground or mark it full. Driver recommendations stop routing vehicles there immediately.
                </p>
              </div>

              <form onSubmit={handleApplyOverride} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <select
                  value={ovZone}
                  onChange={(e) => setOvZone(e.target.value)}
                  className="sm:col-span-2 bg-surface-subtle border border-surface-border rounded-md px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-institutional-700"
                >
                  {zones.map((z) => (
                    <option key={z.zone_id} value={z.zone_id}>
                      {z.name}
                    </option>
                  ))}
                </select>
                <select
                  value={ovStatus}
                  onChange={(e) => setOvStatus(e.target.value as 'FULL' | 'CLOSED')}
                  className="bg-surface-subtle border border-surface-border rounded-md px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-institutional-700"
                >
                  <option value="FULL">Mark Full</option>
                  <option value="CLOSED">Close Ground</option>
                </select>
                <select
                  value={ovMinutes}
                  onChange={(e) => setOvMinutes(e.target.value)}
                  className="bg-surface-subtle border border-surface-border rounded-md px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-institutional-700"
                >
                  <option value="30">For 30 minutes</option>
                  <option value="60">For 1 hour</option>
                  <option value="120">For 2 hours</option>
                  <option value="240">For 4 hours</option>
                  <option value="">Until manually cleared</option>
                </select>
                <input
                  value={ovReason}
                  onChange={(e) => setOvReason(e.target.value)}
                  maxLength={200}
                  placeholder="Reason shown to drivers (e.g. Convocation barrier closure)"
                  className="sm:col-span-2 bg-surface-subtle border border-surface-border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-institutional-700"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 bg-institutional-900 hover:bg-institutional-800 text-white font-medium py-2 rounded-md transition-colors"
                >
                  Apply Override
                </button>
              </form>

              <ul className="space-y-2 text-xs">
                {overrides.length === 0 ? (
                  <li className="text-slateText-muted font-mono">No active overrides.</li>
                ) : (
                  overrides.map((o) => (
                    <li
                      key={o.zone_id}
                      className="flex items-start justify-between gap-3 p-2.5 rounded-md border border-rose-200 bg-rose-50"
                    >
                      <div>
                        <div className="font-semibold text-slateText-primary">
                          {o.zone_name || o.zone_id}{' '}
                          <span className="ml-1 text-[10px] font-mono uppercase text-rose-700">
                            {o.status}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-slateText-secondary">
                          {o.reason ? `${o.reason} · ` : ''}by {o.set_by}
                          {o.expires_at ? ` · until ${new Date(o.expires_at).toLocaleString()}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleClearOverride(o.zone_id)}
                        className="shrink-0 px-2.5 py-1 bg-white border border-surface-border hover:bg-emerald-50 hover:text-emerald-800 rounded text-xs font-medium"
                      >
                        Reopen
                      </button>
                    </li>
                  ))
                )}
              </ul>
            </div>
          )}

          {(canReport || canViewReports) && (
            <div className="bg-white/95 backdrop-blur-md p-5 rounded-lg border border-surface-border shadow-sm space-y-4">
              <div className="flex justify-between items-start border-b border-surface-border pb-3 gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slateText-primary flex items-center gap-2">
                    <ClipboardList className="h-4 w-4 text-institutional-800" />
                    <span>Violation Reports</span>
                  </h3>
                  <p className="text-xs text-slateText-muted mt-0.5">
                    Blocked lanes, unauthorized parking, and field guard logs.
                  </p>
                </div>
                <select
                  value={reportFilter}
                  onChange={(e) => setReportFilter(e.target.value as 'open' | 'resolved' | '')}
                  className="bg-surface-subtle border border-surface-border rounded-md px-2.5 py-1 text-xs font-medium"
                >
                  <option value="open">Open</option>
                  <option value="resolved">Resolved</option>
                  <option value="">All</option>
                </select>
              </div>

              {canReport && (
                <form onSubmit={handleCreateReport} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <select
                    value={rpZone}
                    onChange={(e) => setRpZone(e.target.value)}
                    className="bg-surface-subtle border border-surface-border rounded-md px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-institutional-700"
                  >
                    {zones.map((z) => (
                      <option key={z.zone_id} value={z.zone_id}>
                        {z.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={rpCat}
                    onChange={(e) => setRpCat(e.target.value)}
                    className="bg-surface-subtle border border-surface-border rounded-md px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-institutional-700"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <input
                    value={rpPlate}
                    onChange={(e) => setRpPlate(e.target.value)}
                    maxLength={20}
                    placeholder="Vehicle plate (optional)"
                    className="bg-surface-subtle border border-surface-border rounded-md px-3 py-2 font-mono uppercase focus:outline-none focus:ring-2 focus:ring-institutional-700"
                  />
                  <input
                    value={rpDesc}
                    onChange={(e) => setRpDesc(e.target.value)}
                    maxLength={500}
                    placeholder="Incident details (optional)"
                    className="bg-surface-subtle border border-surface-border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-institutional-700"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 bg-institutional-900 hover:bg-institutional-800 text-white font-medium py-2 rounded-md transition-colors"
                  >
                    File Report
                  </button>
                </form>
              )}

              <ul className="space-y-2 text-xs max-h-80 overflow-y-auto">
                {reports.length === 0 ? (
                  <li className="text-slateText-muted font-mono">No reports matching filter.</li>
                ) : (
                  reports.map((r) => (
                    <li
                      key={r.id}
                      className={`p-3 rounded-md border ${
                        r.status === 'open' ? 'bg-amber-50 border-amber-200' : 'bg-surface-subtle border-surface-border'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-semibold text-slateText-primary">
                            {r.category_label}
                            {r.vehicle_number && (
                              <span className="ml-2 font-mono text-institutional-900">{r.vehicle_number}</span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-slateText-muted mt-0.5">
                            {r.zone_name} · {new Date(r.created_at).toLocaleString()} · {r.reporter_username}
                          </div>
                          {r.description && <p className="text-slateText-secondary mt-1">{r.description}</p>}
                          {r.status === 'resolved' && (
                            <div className="text-emerald-700 font-mono text-[11px] mt-1 flex items-center gap-1">
                              <Check className="h-3 w-3" />
                              <span>
                                Resolved by {r.resolved_by}
                                {r.resolution_note ? `: ${r.resolution_note}` : ''}
                              </span>
                            </div>
                          )}
                        </div>
                        {r.status === 'open' && canResolveReports && (
                          <button
                            type="button"
                            onClick={() => setResolvingId(resolvingId === r.id ? null : r.id)}
                            className="shrink-0 px-2.5 py-1 bg-white border border-surface-border hover:bg-emerald-50 hover:text-emerald-800 rounded text-xs font-medium"
                          >
                            Resolve
                          </button>
                        )}
                      </div>
                      {resolvingId === r.id && (
                        <div className="mt-2 pt-2 border-t border-amber-200 flex gap-2">
                          <input
                            type="text"
                            value={resolveNote}
                            onChange={(e) => setResolveNote(e.target.value)}
                            placeholder="Resolution note (optional)"
                            className="flex-1 bg-white border border-surface-border rounded px-2.5 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleResolveReport(r.id)}
                            className="px-3 py-1 bg-emerald-700 text-white rounded text-xs font-medium"
                          >
                            Confirm
                          </button>
                        </div>
                      )}
                    </li>
                  ))
                )}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Occupancy vs Capacity Bar Chart */}
      <div className="bg-white/95 backdrop-blur-md p-5 rounded-lg border border-surface-border shadow-sm space-y-4 pointer-events-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-surface-border pb-3">
          <div>
            <h2 className="text-sm font-semibold text-slateText-primary">
              Zone Occupancy vs Operational Capacity (+15 min Forecast Marker)
            </h2>
            <p className="text-xs text-slateText-muted">
              Current parked count against configured ground capacity, with +15 minute point forecast overlay.
            </p>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-mono text-slateText-secondary">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" /> &lt;75%
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" /> 75–89%
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" /> &ge;90%
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-0.5 bg-slate-900" /> +15m Forecast
            </span>
          </div>
        </div>

        <div className="space-y-3">
          {zones.map((z) => {
            const capWidth = (z.operational_capacity / maxCap) * 100;
            const curPct = Math.min(100, (z.current_count / z.operational_capacity) * 100);
            const fcPct = Math.min(100, (z.predicted_vehicle_count / z.operational_capacity) * 100);
            const rate = z.current_count / Math.max(1, z.operational_capacity);
            const barTone =
              rate >= 0.9 ? 'bg-rose-500' : rate >= 0.75 ? 'bg-amber-500' : 'bg-emerald-500';

            return (
              <div key={z.zone_id} className="grid grid-cols-12 gap-3 items-center text-xs">
                <div className="col-span-4 sm:col-span-3 truncate font-medium text-slateText-primary">
                  {z.name.replace(' Parking', '')}
                </div>
                <div className="col-span-5 sm:col-span-7">
                  <div
                    className="relative h-3.5 bg-surface-muted rounded overflow-hidden border border-surface-border"
                    style={{ width: `${capWidth}%` }}
                  >
                    <div className={`h-full ${barTone} transition-all duration-300`} style={{ width: `${curPct}%` }} />
                    <div
                      title={`+15m forecast: ${z.predicted_vehicle_count}`}
                      className="absolute top-0 bottom-0 w-0.5 bg-slate-950"
                      style={{ left: `calc(${fcPct}% - 1px)` }}
                    />
                  </div>
                </div>
                <div className="col-span-3 sm:col-span-2 text-right font-mono text-[11px] tabular-nums text-slateText-secondary">
                  <strong className="text-slateText-primary">{z.current_count}</strong> / {z.operational_capacity}
                  <span className="text-slateText-muted ml-1">(+{z.predicted_vehicle_count})</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* CCTV Camera & Sensor Telemetry Table */}
      <div className="bg-white/95 backdrop-blur-md rounded-lg border border-surface-border shadow-sm overflow-hidden pointer-events-auto">
        <div className="px-5 py-4 border-b border-surface-border flex flex-col sm:flex-row justify-between sm:items-center gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slateText-primary">
              CCTV Camera Feeds & Ground Telemetry
            </h2>
            <p className="text-xs text-slateText-muted">
              Latest vehicle counts, 80% forecast ranges, and sensor latency across all 12 grounds.
            </p>
          </div>
          <span className="text-xs font-mono font-medium px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 self-start">
            Auto-Refresh 10s
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-subtle border-b border-surface-border font-mono uppercase text-[11px] text-slateText-secondary">
              <tr>
                <th className="px-4 py-3 font-semibold">Zone ID</th>
                <th className="px-4 py-3 font-semibold">Ground</th>
                <th className="px-4 py-3 font-semibold">Camera</th>
                <th className="px-4 py-3 font-semibold">Capacity</th>
                <th className="px-4 py-3 font-semibold">Parked Now</th>
                <th className="px-4 py-3 font-semibold">Forecast +15m</th>
                <th className="px-4 py-3 font-semibold">80% Range</th>
                <th className="px-4 py-3 font-semibold">P(Free Slot)</th>
                <th className="px-4 py-3 font-semibold">Count Source</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {zones.map((z) => {
                const badge = STATUS_BADGE[z.status] || STATUS_BADGE.AVAILABLE;
                const pFree = z.p_free == null ? null : Math.round(z.p_free * 100);
                const ageMin = Math.round((z.camera_age_seconds || 0) / 60);

                return (
                  <tr key={z.zone_id} className="hover:bg-surface-subtle/60 transition-colors">
                    <td className="px-4 py-3 font-mono font-semibold text-slateText-primary whitespace-nowrap">
                      {z.zone_id}
                    </td>
                    <td className="px-4 py-3 font-medium text-slateText-primary">{z.name}</td>
                    <td className="px-4 py-3 font-mono text-slateText-muted">{z.camera_id}</td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slateText-secondary">
                      {z.operational_capacity}
                    </td>
                    <td
                      className={`px-4 py-3 font-mono tabular-nums font-semibold ${
                        z.current_count > z.operational_capacity * 0.9 ? 'text-rose-700' : 'text-slateText-primary'
                      }`}
                    >
                      {z.current_count}
                    </td>
                    <td
                      className={`px-4 py-3 font-mono tabular-nums font-semibold ${
                        z.predicted_vehicle_count > z.operational_capacity * 0.9
                          ? 'text-rose-700'
                          : 'text-slateText-primary'
                      }`}
                    >
                      {z.predicted_vehicle_count}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slateText-muted">
                      {z.predicted_low != null ? `${z.predicted_low}–${z.predicted_high}` : '—'}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums font-semibold">
                      {pFree == null ? (
                        <span className="text-slateText-muted">—</span>
                      ) : (
                        <span
                          className={
                            pFree >= 70 ? 'text-emerald-700' : pFree >= 35 ? 'text-amber-700' : 'text-rose-700'
                          }
                        >
                          {pFree}%
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px]">
                      <span
                        className={`px-2 py-0.5 rounded border uppercase ${
                          z.count_source === 'camera'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : z.count_source === 'simulated'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-surface-muted text-slateText-secondary border-surface-border'
                        }`}
                      >
                        {z.count_source === 'camera' ? 'Camera' : z.count_source === 'simulated' ? 'Demo' : 'Estimate'}
                      </span>
                      {z.count_source === 'camera' && (
                        <span className="text-slateText-muted ml-1.5">{ageMin}m</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-medium px-2 py-0.5 rounded border ${badge.cls}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                        {badge.label}
                      </span>
                      {z.stream_frozen && (
                        <span className="ml-1.5 text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                          Frozen Feed
                        </span>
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
  );
};
