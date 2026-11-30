import React, { useState, useEffect, useCallback } from 'react';
import { Activity, RefreshCw, Info, RotateCcw } from 'lucide-react';
import { fetchModelStatus, reloadModel } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { ModelStatusResponse } from '../types';

export const ModelHealth: React.FC = () => {
  const { hasPermission } = useAuth();
  const [data, setData] = useState<ModelStatusResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloading, setReloading] = useState(false);

  const load = useCallback(() => {
    fetchModelStatus(7)
      .then((res) => {
        setData(res);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load model status'));
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, [load]);

  const handleReload = async () => {
    setReloading(true);
    try {
      await reloadModel();
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Model reload failed');
    } finally {
      setReloading(false);
    }
  };

  const meta = data?.meta || {};
  const backtestRows = Object.entries(data?.backtest || {}).filter(
    ([k, v]) => k.startsWith('H') && v && v.MAE != null
  );
  const regimeRows = (data?.regime_metrics || []).filter((r) => r.horizon === 'H60');
  const liveHorizons = Object.entries(data?.live_accuracy?.horizons || {});

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 pointer-events-none">
      {/* Header */}
      <div className="bg-slate-950/75 backdrop-blur-md border border-white/15 rounded-lg p-5 text-white shadow-lg flex flex-col sm:flex-row justify-between sm:items-center gap-3 pointer-events-auto">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5 text-institutional-300" />
            <span>Model Registry & Drift Diagnostics</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight mt-0.5">Model Health & Live Scoring</h1>
          <p className="text-xs text-slate-300 mt-0.5">
            Training provenance, per-zone count sources, prediction drift checks, and holdout test benchmarks.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {hasPermission('manage_model') && (
            <button
              type="button"
              disabled={reloading}
              onClick={handleReload}
              className="bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-md text-xs font-mono border border-white/15 flex items-center gap-1.5"
            >
              <RotateCcw className={`h-3.5 w-3.5 ${reloading ? 'animate-spin' : ''}`} />
              <span>Reload Artifacts</span>
            </button>
          )}
          <button
            type="button"
            onClick={load}
            className="bg-institutional-700 hover:bg-institutional-600 text-white px-3.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50/95 border border-rose-200 text-rose-800 rounded-md px-4 py-2.5 text-xs pointer-events-auto">
          {error}
        </div>
      )}

      {meta.data_source === 'synthetic' && (
        <div className="bg-amber-50/95 backdrop-blur-md border border-amber-200 text-amber-900 rounded-md px-4 py-3 text-xs flex items-start gap-2.5 pointer-events-auto shadow-sm">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
          <p>
            <strong>Trained on synthetic timeseries data:</strong> Baseline metrics below verify pipeline execution on simulated history. Real-world scoring appears under Live Accuracy once camera observations are ingested.
          </p>
        </div>
      )}

      {/* Version Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pointer-events-auto">
        <div className="bg-white/95 backdrop-blur-md p-4 rounded-lg border border-surface-border shadow-sm">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slateText-muted block">
            Model Version
          </span>
          <div className="text-base font-mono font-bold text-slateText-primary mt-1 truncate">
            {meta.version || '—'}
          </div>
          <span className="text-[11px] font-mono text-slateText-muted">
            {meta.trained_at ? new Date(meta.trained_at).toLocaleDateString() : '—'}
          </span>
        </div>

        <div className="bg-white/95 backdrop-blur-md p-4 rounded-lg border border-surface-border shadow-sm">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slateText-muted block">
            Training Corpus
          </span>
          <div className="text-base font-mono font-bold text-slateText-primary mt-1 uppercase">
            {meta.data_source || '—'}
          </div>
          <span className="text-[11px] font-mono text-slateText-muted tabular-nums">
            {(meta.rows || 0).toLocaleString()} rows · {meta.zones || 12} grounds
          </span>
        </div>

        <div className="bg-white/95 backdrop-blur-md p-4 rounded-lg border border-surface-border shadow-sm">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slateText-muted block">
            Date Coverage
          </span>
          <div className="text-sm font-mono font-bold text-slateText-primary mt-1.5">
            {String(meta.data_from || '—').slice(0, 10)} &rarr; {String(meta.data_to || '—').slice(0, 10)}
          </div>
          <span className="text-[11px] font-mono text-slateText-muted">{meta.features || 41} engineered features</span>
        </div>

        <div className="bg-white/95 backdrop-blur-md p-4 rounded-lg border border-surface-border shadow-sm">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slateText-muted block">
            Interval Method
          </span>
          <div className="text-base font-mono font-bold text-slateText-primary mt-1">
            {meta.intervals === 'cqr' ? 'CQR Quantiles' : 'Calibrated Residuals'}
          </div>
          <span className="text-[11px] font-mono text-slateText-muted">80% prediction bands</span>
        </div>
      </div>

      {/* Data Sources Table */}
      <div className="bg-white/95 backdrop-blur-md rounded-lg border border-surface-border shadow-sm overflow-hidden pointer-events-auto">
        <div className="px-5 py-4 border-b border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slateText-primary">Count Ingestion Sources per Ground</h2>
            <p className="text-xs text-slateText-muted">
              Tracks whether active zone inputs derive from live cameras, benchmark demo, or historical profile estimates.
            </p>
          </div>
          <span className="text-xs font-mono font-medium px-2.5 py-1 rounded bg-surface-muted border border-surface-border uppercase">
            Mode: {data?.data_mode?.mode || '—'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-subtle border-b border-surface-border font-mono uppercase text-[11px] text-slateText-secondary">
              <tr>
                <th className="px-4 py-3 font-semibold">Ground</th>
                <th className="px-4 py-3 font-semibold">Source</th>
                <th className="px-4 py-3 font-semibold">Camera Status</th>
                <th className="px-4 py-3 font-semibold">Age</th>
                <th className="px-4 py-3 font-semibold">Count Now</th>
                <th className="px-4 py-3 font-semibold">Forecast Confidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border font-mono">
              {(data?.zones || []).map((z) => (
                <tr key={z.zone_id} className="hover:bg-surface-subtle/60">
                  <td className="px-4 py-2.5 font-sans font-medium text-slateText-primary">{z.name}</td>
                  <td className="px-4 py-2.5 uppercase text-[11px]">{z.count_source}</td>
                  <td className="px-4 py-2.5">
                    {z.camera_status}
                    {z.frozen && <span className="ml-1 text-amber-700 font-semibold">(frozen)</span>}
                  </td>
                  <td className="px-4 py-2.5 tabular-nums">
                    {z.count_source === 'camera' ? `${Math.round(z.age_seconds / 60)} min` : '—'}
                  </td>
                  <td className="px-4 py-2.5 font-bold tabular-nums">{z.current_count}</td>
                  <td className="px-4 py-2.5 uppercase text-[11px]">{z.confidence}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Accuracy vs Training Drift */}
      <div className="bg-white/95 backdrop-blur-md p-5 rounded-lg border border-surface-border shadow-sm space-y-3 pointer-events-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-surface-border pb-3">
          <div>
            <h2 className="text-sm font-semibold text-slateText-primary">Live Forecast Accuracy & Drift Monitoring</h2>
            <p className="text-xs font-mono text-slateText-muted">
              Last {data?.live_accuracy?.window_days || 7} days · {data?.live_accuracy?.scored_forecasts || 0} scored forecasts
            </p>
          </div>
          <span
            className={`text-xs font-mono font-medium px-2.5 py-1 rounded border uppercase ${
              data?.live_accuracy?.drift?.status === 'ok'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : data?.live_accuracy?.drift?.status === 'drift'
                ? 'bg-rose-50 text-rose-800 border-rose-200'
                : 'bg-surface-muted text-slateText-secondary border-surface-border'
            }`}
          >
            {data?.live_accuracy?.drift?.status || 'no_data'}
          </span>
        </div>
        <p className="text-xs text-slateText-secondary">{data?.live_accuracy?.drift?.detail}</p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-subtle border-b border-surface-border font-mono uppercase text-[11px] text-slateText-secondary">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Horizon</th>
                <th className="px-4 py-2.5 font-semibold">Scored N</th>
                <th className="px-4 py-2.5 font-semibold">Live MAE</th>
                <th className="px-4 py-2.5 font-semibold">Train MAE</th>
                <th className="px-4 py-2.5 font-semibold">Ratio</th>
                <th className="px-4 py-2.5 font-semibold">Bias</th>
                <th className="px-4 py-2.5 font-semibold">80% Coverage</th>
                <th className="px-4 py-2.5 font-semibold">Free-Slot Brier</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border font-mono">
              {liveHorizons.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-slateText-muted">
                    No camera-backed forecasts scored yet. Live scoring runs automatically when observation counts arrive.
                  </td>
                </tr>
              ) : (
                liveHorizons.map(([k, r]) => (
                  <tr key={k}>
                    <td className="px-4 py-2.5 font-semibold">+{k.slice(1)}m</td>
                    <td className="px-4 py-2.5 tabular-nums">{r.n}</td>
                    <td className="px-4 py-2.5 tabular-nums">{r.MAE.toFixed(2)}</td>
                    <td className="px-4 py-2.5 tabular-nums text-slateText-muted">
                      {r.training_MAE != null ? r.training_MAE.toFixed(2) : '—'}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums font-semibold">
                      {r.mae_vs_training != null ? `${r.mae_vs_training}x` : '—'}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums">{r.bias > 0 ? `+${r.bias.toFixed(2)}` : r.bias.toFixed(2)}</td>
                    <td className="px-4 py-2.5 tabular-nums">{Math.round(r.interval_coverage * 100)}%</td>
                    <td className="px-4 py-2.5 tabular-nums">{r.free_slot_brier.toFixed(4)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Holdout & Weakest Regimes */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 pointer-events-auto">
        <div className="bg-white/95 backdrop-blur-md rounded-lg border border-surface-border shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-surface-border">
            <h2 className="text-sm font-semibold text-slateText-primary">Holdout Accuracy by Horizon</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-surface-subtle border-b border-surface-border uppercase text-[11px] text-slateText-secondary">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Horizon</th>
                  <th className="px-4 py-2.5 font-semibold">MAE</th>
                  <th className="px-4 py-2.5 font-semibold">Persistence</th>
                  <th className="px-4 py-2.5 font-semibold">Skill</th>
                  <th className="px-4 py-2.5 font-semibold">Coverage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {backtestRows.map(([k, r]) => (
                  <tr key={k}>
                    <td className="px-4 py-2.5 font-semibold">+{k.slice(1)}m</td>
                    <td className="px-4 py-2.5 font-bold text-institutional-900 tabular-nums">{r.MAE?.toFixed(2)}</td>
                    <td className="px-4 py-2.5 tabular-nums text-slateText-muted">{r.persistence_MAE?.toFixed(2)}</td>
                    <td className="px-4 py-2.5 font-semibold text-emerald-700 tabular-nums">
                      {r.skill_vs_persistence_pct}%
                    </td>
                    <td className="px-4 py-2.5 tabular-nums">
                      {r.interval_coverage != null ? `${Math.round(r.interval_coverage * 100)}%` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white/95 backdrop-blur-md rounded-lg border border-surface-border shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-surface-border">
            <h2 className="text-sm font-semibold text-slateText-primary">Error by Regime (+60 min)</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-surface-subtle border-b border-surface-border uppercase text-[11px] text-slateText-secondary">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Regime</th>
                  <th className="px-4 py-2.5 font-semibold">Rows</th>
                  <th className="px-4 py-2.5 font-semibold">MAE</th>
                  <th className="px-4 py-2.5 font-semibold">Persistence</th>
                  <th className="px-4 py-2.5 font-semibold">Skill</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {regimeRows.map((r) => (
                  <tr key={r.regime}>
                    <td className="px-4 py-2.5 font-sans font-medium capitalize text-slateText-primary">{r.regime}</td>
                    <td className="px-4 py-2.5 tabular-nums">{r.rows.toLocaleString()}</td>
                    <td className="px-4 py-2.5 font-bold text-institutional-900 tabular-nums">{r.MAE.toFixed(2)}</td>
                    <td className="px-4 py-2.5 tabular-nums text-slateText-muted">{r.persistence_MAE.toFixed(2)}</td>
                    <td className="px-4 py-2.5 font-semibold text-emerald-700 tabular-nums">
                      {r.skill_vs_persistence_pct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
