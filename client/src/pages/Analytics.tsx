import React, { useState, useEffect, useCallback } from 'react';
import { LineChart, Table2, CalendarRange } from 'lucide-react';
import {
  fetchMetrics,
  fetchHeatmap,
  fetchDemandForecast,
  fetchZones,
  apiUrl,
} from '../api/client';
import type {
  MetricsResponse,
  HeatmapResponse,
  DemandForecastResponse,
  ZoneCatalogItem,
} from '../types';

function heatColor(v: number): string {
  const stops: Array<[number, [number, number, number]]> = [
    [0, [248, 250, 252]],
    [0.4, [147, 197, 253]],
    [0.75, [30, 58, 138]],
    [1.05, [185, 28, 28]],
  ];
  const x = Math.min(Math.max(v, 0), 1.05);
  for (let i = 1; i < stops.length; i++) {
    if (x <= stops[i][0]) {
      const [x0, c0] = stops[i - 1];
      const [x1, c1] = stops[i];
      const t = (x - x0) / (x1 - x0);
      return `rgb(${c0.map((c, k) => Math.round(c + (c1[k] - c) * t)).join(',')})`;
    }
  }
  return 'rgb(185, 28, 28)';
}

export const Analytics: React.FC = () => {
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null);
  const [heatmap, setHeatmap] = useState<HeatmapResponse | null>(null);
  const [hmMode, setHmMode] = useState<{ kind: string; day_type: string }>({
    kind: 'zone_hour',
    day_type: 'weekday',
  });
  const [zones, setZones] = useState<ZoneCatalogItem[]>([]);
  const [outlookZone, setOutlookZone] = useState<string>('');
  const [examWeek, setExamWeek] = useState<boolean>(false);
  const [eventDate, setEventDate] = useState<string>('');
  const [outlook, setOutlook] = useState<DemandForecastResponse | null>(null);
  const [shapTab, setShapTab] = useState<
    'shap_summary_beeswarm.png' | 'shap_feature_importance_bar.png' | 'shap_waterfall_rush_hour.png' | 'shap_waterfall_steady_state.png'
  >('shap_summary_beeswarm.png');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchMetrics()
      .then(setMetrics)
      .catch((err) => setError(err instanceof Error ? err.message : 'Metrics unavailable.'));

    fetchZones()
      .then((list) => {
        setZones(list);
        const preferred = list.find((z) => z.zone_id === 'ZONE_MAINPARK_NORTH') || list[0];
        if (preferred) setOutlookZone(preferred.zone_id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchHeatmap(hmMode)
      .then(setHeatmap)
      .catch((err) => setError(err instanceof Error ? err.message : 'Heatmap unavailable.'));
  }, [hmMode]);

  const loadOutlook = useCallback(() => {
    if (!outlookZone) return;
    const start = new Date();
    const iso = (d: Date) => d.toISOString().slice(0, 10);
    const examDates: string[] = [];
    if (examWeek) {
      for (let i = 0; i < 7; i++) {
        const d = new Date(start);
        d.setDate(d.getDate() + i);
        if (d.getDay() !== 0 && d.getDay() !== 6) examDates.push(iso(d));
      }
    }
    fetchDemandForecast({
      days: 7,
      zone_id: outlookZone,
      start: iso(start),
      exam_dates: examDates.join(',') || undefined,
      event_dates: eventDate || undefined,
    })
      .then(setOutlook)
      .catch(() => {});
  }, [outlookZone, examWeek, eventDate]);

  useEffect(() => {
    loadOutlook();
  }, [loadOutlook]);

  const models = metrics?.models || [];
  const regModels = models.filter((m) => m.MAE != null);
  const maxMae = regModels.reduce((mx, m) => Math.max(mx, m.Inflection_MAE || 0, m.MAE || 0), 10);
  const xgb = metrics?.xgboost_h15;
  const pers = models.find((m) => m.Model === 'Persistence Baseline');
  const sat = metrics?.saturation_classifier;

  const inflectionImprovement =
    xgb?.inflection_mae && pers?.Inflection_MAE
      ? (((pers.Inflection_MAE - xgb.inflection_mae) / pers.Inflection_MAE) * 100).toFixed(1)
      : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 pointer-events-none">
      {/* Header */}
      <div className="bg-slate-950/75 backdrop-blur-md border border-white/15 rounded-lg p-5 text-white shadow-lg flex flex-col sm:flex-row justify-between sm:items-center gap-3 pointer-events-auto">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <LineChart className="h-3.5 w-3.5 text-institutional-300" />
            <span>Model Evaluation & Demand Analysis</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight mt-0.5">
            Supervised Learning Benchmarks & Forecast Attribution
          </h1>
          <p className="text-xs text-slate-300 mt-0.5">
            Empirical comparison across regression models, baselines, demand heatmaps, and SHAP feature attributions.
          </p>
        </div>
        <span className="text-xs font-mono px-3 py-1.5 rounded bg-black/40 border border-white/15 text-slate-200 self-start">
          Chronological Holdout Split (15%)
        </span>
      </div>

      {error && (
        <div className="bg-rose-50/95 backdrop-blur-md border border-rose-200 text-rose-800 rounded-md px-4 py-2.5 text-xs pointer-events-auto shadow-sm">
          {error}
        </div>
      )}

      {/* Benchmark KPI Ribbon */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pointer-events-auto">
        <div className="bg-white/95 backdrop-blur-md p-4 rounded-lg border border-surface-border shadow-sm">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slateText-muted block">
            XGBoost H15 Overall MAE
          </span>
          <div className="text-2xl font-mono font-bold text-emerald-700 mt-1 tabular-nums">
            {xgb?.mae != null ? xgb.mae.toFixed(3) : '—'}
            <span className="text-xs font-sans font-normal text-slateText-muted ml-1">vehicles</span>
          </div>
          <span className="text-[11px] font-mono text-slateText-secondary">
            {xgb?.r2 != null ? `R² = ${xgb.r2} on holdout split` : 'Evaluating holdout split...'}
          </span>
        </div>

        <div className="bg-white/95 backdrop-blur-md p-4 rounded-lg border border-surface-border shadow-sm">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slateText-muted block">
            Class Transition Inflection MAE
          </span>
          <div className="text-2xl font-mono font-bold text-institutional-900 mt-1 tabular-nums">
            {xgb?.inflection_mae != null ? xgb.inflection_mae.toFixed(3) : '—'}
            <span className="text-xs font-sans font-normal text-slateText-muted ml-1">vehicles</span>
          </div>
          <span className="text-[11px] font-mono text-emerald-700">
            {inflectionImprovement
              ? `${inflectionImprovement}% lower error vs Persistence (${pers?.Inflection_MAE})`
              : 'Transition surge evaluation'}
          </span>
        </div>

        <div className="bg-white/95 backdrop-blur-md p-4 rounded-lg border border-surface-border shadow-sm">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slateText-muted block">
            Saturation Classifier PR-AUC
          </span>
          <div className="text-2xl font-mono font-bold text-slateText-primary mt-1 tabular-nums">
            {sat?.pr_auc != null ? sat.pr_auc.toFixed(4) : '—'}
            <span className="text-xs font-sans font-normal text-slateText-muted ml-1">PR-AUC</span>
          </div>
          <span className="text-[11px] font-mono text-emerald-700">
            P(Occ &ge; 90%) Recall: {sat?.recall != null ? `${(sat.recall * 100).toFixed(1)}%` : '—'}
          </span>
        </div>
      </div>

      {/* Model Comparison Bar Chart */}
      <div className="bg-white/95 backdrop-blur-md p-5 rounded-lg border border-surface-border shadow-sm space-y-4 pointer-events-auto">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b border-surface-border pb-3">
          <div>
            <h2 className="text-sm font-semibold text-slateText-primary">
              Model Error Comparison: Overall MAE vs Lecture Bell Inflection Error
            </h2>
            <p className="text-xs text-slateText-muted">
              Evaluated on identical chronological splits across trained horizons.
            </p>
          </div>
          <span className="text-[11px] font-mono text-slateText-muted">artifacts/model_comparison.csv</span>
        </div>

        <div className="space-y-2.5">
          {regModels.map((m, idx) => {
            const maeW = ((m.MAE || 0) / maxMae) * 100;
            const infW = ((m.Inflection_MAE || 0) / maxMae) * 100;
            const isXgb = m.Model.includes('XGBoost');
            return (
              <div key={`${m.Model}-${m.Horizon}-${idx}`} className="grid grid-cols-12 gap-3 items-center text-xs">
                <div className="col-span-5 sm:col-span-4 truncate font-mono text-[11px]">
                  <span className={isXgb ? 'font-bold text-institutional-900' : 'text-slateText-primary'}>
                    {m.Model}
                  </span>{' '}
                  <span className="text-slateText-muted">({m.Horizon})</span>
                </div>
                <div className="col-span-5 sm:col-span-6 space-y-1">
                  <div className="h-2.5 bg-surface-muted rounded overflow-hidden">
                    <div
                      className={`h-full ${isXgb ? 'bg-institutional-800' : 'bg-slate-400'}`}
                      style={{ width: `${Math.min(100, maeW)}%` }}
                    />
                  </div>
                  {m.Inflection_MAE != null && (
                    <div className="h-1.5 bg-surface-muted rounded overflow-hidden">
                      <div className="h-full bg-rose-500" style={{ width: `${Math.min(100, infW)}%` }} />
                    </div>
                  )}
                </div>
                <div className="col-span-2 text-right font-mono text-[11px] tabular-nums">
                  <strong className="text-slateText-primary">{m.MAE?.toFixed(2)}</strong>
                  {m.Inflection_MAE != null && (
                    <span className="text-rose-700 ml-1">/ {m.Inflection_MAE.toFixed(2)}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Demand Heatmap */}
      <div className="bg-white/95 backdrop-blur-md p-5 rounded-lg border border-surface-border shadow-sm space-y-3 pointer-events-auto">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b border-surface-border pb-3">
          <div>
            <h2 className="text-sm font-semibold text-slateText-primary flex items-center gap-2">
              <Table2 className="h-4 w-4 text-institutional-800" />
              <span>Parking Demand Heatmap</span>
            </h2>
            <p className="text-xs text-slateText-muted">
              {heatmap?.kind === 'forecast'
                ? `Model forecast occupancy for ${heatmap.date}`
                : `Historical mean occupancy by zone and hour (${hmMode.day_type}s, ${heatmap?.data_source || 'simulated'} data)`}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 font-mono text-xs">
            {[
              { label: 'Weekdays', kind: 'zone_hour', day_type: 'weekday' },
              { label: 'Weekends', kind: 'zone_hour', day_type: 'weekend' },
              { label: 'Tomorrow Forecast', kind: 'forecast', day_type: 'weekday' },
            ].map((tab) => {
              const active =
                hmMode.kind === tab.kind && (tab.kind === 'forecast' || hmMode.day_type === tab.day_type);
              return (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => setHmMode({ kind: tab.kind, day_type: tab.day_type })}
                  className={`px-3 py-1.5 rounded border font-medium transition-colors ${
                    active
                      ? 'bg-institutional-900 text-white border-institutional-900'
                      : 'bg-white text-slateText-secondary border-surface-border hover:border-institutional-400'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {heatmap && (
          <>
            <div className="overflow-x-auto">
              <table className="text-[10px] font-mono border-separate border-spacing-0.5">
                <thead>
                  <tr>
                    <th />
                    {heatmap.cols.map((h) => (
                      <th key={h} className="text-slateText-muted font-normal w-7 text-center">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {heatmap.rows.map((name, rowIdx) => (
                    <tr key={name}>
                      <th className="text-right pr-2 font-sans font-medium text-slateText-primary whitespace-nowrap">
                        {name}
                      </th>
                      {(heatmap.values[rowIdx] || []).map((v, hr) => (
                        <td
                          key={hr}
                          title={`${name} · ${String(hr).padStart(2, '0')}:00 · ${Math.round(v * 100)}%`}
                          style={{ background: heatColor(v) }}
                          className="w-7 h-6 rounded-xs"
                        />
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-mono text-slateText-muted">
              <span>0%</span>
              <span
                className="inline-block h-2.5 w-44 rounded"
                style={{ background: 'linear-gradient(90deg,#f8fafc,#93c5fd,#1e3a8a,#b91c1c)' }}
              />
              <span>100%+ of capacity</span>
            </div>
          </>
        )}
      </div>

      {/* 7-Day Demand Outlook */}
      <div className="bg-white/95 backdrop-blur-md p-5 rounded-lg border border-surface-border shadow-sm space-y-3 pointer-events-auto">
        <div className="flex flex-col lg:flex-row justify-between lg:items-center gap-3 border-b border-surface-border pb-3">
          <div>
            <h2 className="text-sm font-semibold text-slateText-primary flex items-center gap-2">
              <CalendarRange className="h-4 w-4 text-institutional-800" />
              <span>7-Day Demand Outlook</span>
            </h2>
            <p className="text-xs text-slateText-muted">
              Calendar-based daily peak demand forecast with interactive exam week and event scenario controls.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <select
              value={outlookZone}
              onChange={(e) => setOutlookZone(e.target.value)}
              className="border border-surface-border rounded-md px-2.5 py-1.5 bg-white font-medium"
            >
              {zones.map((z) => (
                <option key={z.zone_id} value={z.zone_id}>
                  {z.name}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-1.5 font-medium text-slateText-secondary">
              <input
                type="checkbox"
                checked={examWeek}
                onChange={(e) => setExamWeek(e.target.checked)}
                className="accent-institutional-800"
              />
              <span>Exam Week Scenario</span>
            </label>
            <label className="flex items-center gap-1.5 font-medium text-slateText-secondary">
              <span>Event Date:</span>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="border border-surface-border rounded-md px-2 py-1 font-mono bg-white"
              />
            </label>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-subtle border-b border-surface-border font-mono uppercase text-[11px] text-slateText-secondary">
              <tr>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Busy From (&ge;75%)</th>
                <th className="px-4 py-3 font-semibold">Peak Time</th>
                <th className="px-4 py-3 font-semibold">Peak Level</th>
                <th className="px-4 py-3 font-semibold">Hours &ge;90%</th>
                <th className="px-4 py-3 font-semibold">24-Hour Curve</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border font-mono">
              {!outlook?.forecast?.length ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slateText-muted">
                    Loading demand forecast...
                  </td>
                </tr>
              ) : (
                outlook.forecast.map((r) => {
                  const hot = r.peak_occupancy >= 0.9;
                  const pts = r.hourly
                    .map((v, i) => `${((i / 23) * 120).toFixed(1)},${(24 - (Math.min(v, 1.1) / 1.1) * 24).toFixed(1)}`)
                    .join(' ');
                  return (
                    <tr key={r.date} className="hover:bg-surface-subtle/60">
                      <td className="px-4 py-3 font-sans font-semibold text-slateText-primary">
                        {r.weekday.slice(0, 3)} {r.date.slice(5)}
                      </td>
                      <td className="px-4 py-3 text-slateText-secondary">{r.first_time_above_75 || '—'}</td>
                      <td className="px-4 py-3 text-slateText-primary font-semibold">{r.peak_time}</td>
                      <td className={`px-4 py-3 font-bold tabular-nums ${hot ? 'text-rose-700' : 'text-slateText-primary'}`}>
                        {Math.round(r.peak_occupancy * 100)}%{' '}
                        <span className="font-normal text-slateText-muted">({r.peak_vehicles} vehicles)</span>
                      </td>
                      <td className={`px-4 py-3 tabular-nums ${r.hours_above_90 > 0 ? 'text-rose-700 font-bold' : 'text-slateText-muted'}`}>
                        {r.hours_above_90}
                      </td>
                      <td className="px-4 py-3">
                        <svg width="120" height="24" viewBox="0 0 120 24" className="inline-block">
                          <polyline fill="none" stroke="#1e3a8a" strokeWidth="1.75" points={pts} />
                        </svg>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Model Comparison Evaluation Matrix */}
      <div className="bg-white/95 backdrop-blur-md rounded-lg border border-surface-border shadow-sm overflow-hidden pointer-events-auto">
        <div className="px-5 py-4 border-b border-surface-border">
          <h2 className="text-sm font-semibold text-slateText-primary">Model Evaluation Matrix</h2>
          <p className="text-xs text-slateText-muted">
            Holdout validation metrics across +15, +30, and +60 minute horizons.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-subtle border-b border-surface-border font-mono uppercase text-[11px] text-slateText-secondary">
              <tr>
                <th className="px-4 py-3 font-semibold">Model Architecture</th>
                <th className="px-4 py-3 font-semibold">Horizon</th>
                <th className="px-4 py-3 font-semibold">Split</th>
                <th className="px-4 py-3 font-semibold">MAE</th>
                <th className="px-4 py-3 font-semibold">RMSE</th>
                <th className="px-4 py-3 font-semibold">R²</th>
                <th className="px-4 py-3 font-semibold">Inflection MAE</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border font-mono">
              {models.map((m, idx) => {
                const isXgb = m.Model.includes('XGBoost');
                return (
                  <tr key={`${m.Model}-${m.Horizon}-${idx}`} className={isXgb ? 'bg-institutional-50/40' : ''}>
                    <td className={`px-4 py-3 font-sans font-semibold ${isXgb ? 'text-institutional-900' : 'text-slateText-primary'}`}>
                      {m.Model}
                    </td>
                    <td className="px-4 py-3">{m.Horizon}</td>
                    <td className="px-4 py-3 text-slateText-secondary">{m.Split || 'Holdout Test'}</td>
                    <td className="px-4 py-3 font-bold tabular-nums">{m.MAE ?? '—'}</td>
                    <td className="px-4 py-3 tabular-nums text-slateText-secondary">{m.RMSE ?? '—'}</td>
                    <td className="px-4 py-3 tabular-nums font-semibold">{m.R2 ?? '—'}</td>
                    <td className="px-4 py-3 tabular-nums text-rose-700">{m.Inflection_MAE ?? '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Model Feature Attribution (SHAP) & Residual Diagnostics */}
      <div className="bg-white/95 backdrop-blur-md rounded-lg border border-surface-border shadow-sm overflow-hidden pointer-events-auto">
        <div className="px-5 py-4 border-b border-surface-border flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slateText-primary">Model Feature Attribution (TreeSHAP)</h2>
            <p className="text-xs text-slateText-muted">
              Global feature impact distributions and single-prediction waterfall traces (XGBoost H15).
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 font-mono text-xs">
            {[
              { id: 'shap_summary_beeswarm.png' as const, label: 'Global Beeswarm' },
              { id: 'shap_feature_importance_bar.png' as const, label: 'Feature Importance' },
              { id: 'shap_waterfall_rush_hour.png' as const, label: 'Rush Hour Trace' },
              { id: 'shap_waterfall_steady_state.png' as const, label: 'Steady State Trace' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setShapTab(t.id)}
                className={`px-3 py-1.5 rounded border font-medium transition-colors ${
                  shapTab === t.id
                    ? 'bg-institutional-900 text-white border-institutional-900'
                    : 'bg-white text-slateText-secondary border-surface-border hover:bg-surface-muted'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <div className="p-6 text-center">
          <img
            src={apiUrl(`/api/shap-figure/${shapTab}`)}
            alt={shapTab}
            className="mx-auto rounded-md border border-surface-border max-h-[480px] object-contain"
          />
        </div>
      </div>

      <div className="bg-white/95 backdrop-blur-md rounded-lg border border-surface-border shadow-sm overflow-hidden pointer-events-auto">
        <div className="px-5 py-4 border-b border-surface-border">
          <h2 className="text-sm font-semibold text-slateText-primary">Residual Diagnostics</h2>
          <p className="text-xs text-slateText-muted">Error distribution, Q-Q normality check, and per-zone residuals.</p>
        </div>
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <img
            src={apiUrl('/api/shap-figure/residuals_vs_fitted.png')}
            alt="Residuals vs Fitted"
            className="w-full rounded-md border border-surface-border object-contain"
          />
          <img
            src={apiUrl('/api/shap-figure/error_distribution_qq.png')}
            alt="Error Q-Q Plot"
            className="w-full rounded-md border border-surface-border object-contain"
          />
          <img
            src={apiUrl('/api/shap-figure/error_by_zone_boxplot.png')}
            alt="Error by Zone Boxplot"
            className="w-full rounded-md border border-surface-border md:col-span-2 object-contain"
          />
        </div>
      </div>
    </div>
  );
};
