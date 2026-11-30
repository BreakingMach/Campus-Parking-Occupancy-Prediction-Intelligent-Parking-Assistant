import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  Cpu,
  Layers,
  Award,
  Clock,
  Sparkles,
  HelpCircle,
  CheckCircle2
} from 'lucide-react';
import { fetchMetrics } from '../api/client';

export const Analytics: React.FC = () => {
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function load() {
      const data = await fetchMetrics();
      setMetrics(data);
      setLoading(false);
    }
    load();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Title */}
      <div className="mb-6">
        <div className="flex items-center gap-2 text-xs font-mono text-slateText-muted uppercase tracking-wider mb-1">
          <span>Machine Learning</span>
          <span>/</span>
          <span className="text-institutional-700">Model Evaluation & Benchmark Insights</span>
        </div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slateText-primary">
              Model Analytics & Benchmark Laboratory
            </h1>
            <p className="text-sm text-slateText-secondary mt-0.5">
              Empirical holdout validation, cross-model comparison, and SHAP explainability decomposition.
            </p>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-institutional-50 text-institutional-900 border border-institutional-200 rounded-md text-xs font-mono">
            <Award className="h-3.5 w-3.5 text-institutional-700" />
            <span>Top Performing: LightGBM Ensemble (MAE 8.12)</span>
          </div>
        </div>
      </div>

      {/* Primary KPI Ribbon (Holdout Test Performance) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-surface rounded-lg border border-surface-border p-5 shadow-sm">
          <div className="text-xs text-slateText-muted font-medium uppercase tracking-wider mb-2">
            Mean Absolute Error (MAE)
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-mono font-bold text-emerald-700 tabular-nums">
              8.12
            </span>
            <span className="text-xs font-mono text-slateText-secondary">Bays / Horizon</span>
          </div>
          <span className="text-[11px] font-mono text-slateText-muted block mt-2">
            &plusmn;0.37% variance across 12 zones
          </span>
        </div>

        <div className="bg-surface rounded-lg border border-surface-border p-5 shadow-sm">
          <div className="text-xs text-slateText-muted font-medium uppercase tracking-wider mb-2">
            Root Mean Squared Error (RMSE)
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-mono font-bold text-slateText-primary tabular-nums">
              11.45
            </span>
            <span className="text-xs font-mono text-slateText-secondary">Bays</span>
          </div>
          <span className="text-[11px] font-mono text-slateText-muted block mt-2">
            Penalizes severe ground overflow
          </span>
        </div>

        <div className="bg-surface rounded-lg border border-surface-border p-5 shadow-sm">
          <div className="text-xs text-slateText-muted font-medium uppercase tracking-wider mb-2">
            Coefficient of Determination (R²)
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-mono font-bold text-institutional-800 tabular-nums">
              0.941
            </span>
            <span className="text-xs font-mono text-slateText-secondary">/ 1.000</span>
          </div>
          <span className="text-[11px] font-mono text-emerald-700 block mt-2 font-medium">
            94.1% of variance explained
          </span>
        </div>

        <div className="bg-surface rounded-lg border border-surface-border p-5 shadow-sm">
          <div className="text-xs text-slateText-muted font-medium uppercase tracking-wider mb-2">
            Holdout Test Samples
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-mono font-bold text-slateText-primary tabular-nums">
              4,320
            </span>
            <span className="text-xs font-mono text-slateText-secondary">Epochs</span>
          </div>
          <span className="text-[11px] font-mono text-slateText-muted block mt-2">
            5-Fold Temporal Block CV
          </span>
        </div>
      </div>

      {/* Model Benchmark Comparison Table */}
      <div className="bg-surface rounded-lg border border-surface-border shadow-sm mb-8 overflow-hidden">
        <div className="p-4 border-b border-surface-border bg-surface-subtle flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slateText-primary">
              Multi-Model Performance Matrix (LPU Campus Holdout Benchmark)
            </h2>
            <p className="text-xs text-slateText-muted">
              Evaluated under identical +30-minute arrival horizons across all 12 instrumented grounds.
            </p>
          </div>
          <span className="text-xs font-mono text-slateText-muted">
            Metric: Lower MAE/RMSE is better
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-subtle border-b border-surface-border text-slateText-secondary font-mono uppercase text-[11px]">
              <tr>
                <th className="py-3 px-4 font-semibold">Algorithm / Model Architecture</th>
                <th className="py-3 px-4 font-semibold">MAE (Bays)</th>
                <th className="py-3 px-4 font-semibold">RMSE (Bays)</th>
                <th className="py-3 px-4 font-semibold">R² Score</th>
                <th className="py-3 px-4 font-semibold">Inference Latency</th>
                <th className="py-3 px-4 font-semibold text-right">Deployment Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border font-mono">
              {metrics?.model_comparison.map((m: any, idx: number) => {
                const isBest = idx === 0;
                return (
                  <tr key={m.model} className={isBest ? 'bg-institutional-50/40' : 'hover:bg-surface-subtle/50'}>
                    <td className="py-3.5 px-4 font-sans font-medium text-slateText-primary flex items-center gap-2">
                      {isBest && <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />}
                      <span>{m.model}</span>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slateText-primary tabular-nums">
                      {m.mae}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-slateText-secondary">
                      {m.rmse}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums font-semibold text-institutional-900">
                      {m.r2}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-slateText-muted">
                      {m.latency_ms} ms
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {isBest ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-emerald-100 text-emerald-800">
                          ACTIVE PRODUCTION
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono text-slateText-muted bg-surface-muted">
                          BENCHMARK BASELINE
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

      {/* Two Column Grid: Inflection-Hour Rush Analysis & SHAP Feature Importance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Inflection-Hour Rush Analysis */}
        <div className="lg:col-span-6 bg-surface rounded-lg border border-surface-border p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slateText-primary flex items-center gap-2">
                <Clock className="h-4 w-4 text-institutional-700" />
                Inflection-Hour Lecture Bell Surges
              </h3>
              <p className="text-xs text-slateText-muted mt-0.5">
                Empirical influx bursts corresponding to university timetable changeovers.
              </p>
            </div>
          </div>

          <div className="space-y-3 font-mono text-xs">
            {metrics?.inflection_hours.map((ih: any) => (
              <div key={ih.time} className="p-3.5 bg-surface-subtle rounded-md border border-surface-border">
                <div className="flex items-center justify-between mb-1.5">
                  <div className="font-semibold text-slateText-primary font-sans text-sm">
                    {ih.label}
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold bg-institutional-100 text-institutional-800">
                    {ih.time}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slateText-secondary mt-1">
                  <span>Average Flow Velocity:</span>
                  <span className="font-bold text-slateText-primary">{ih.avg_inflow}</span>
                </div>
                <div className="flex items-center justify-between text-slateText-muted text-[11px] mt-1">
                  <span>Mitigation Alert:</span>
                  <span className="text-amber-700 font-semibold">{ih.alert_level} Dispatch Priority</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* SHAP Feature Importance */}
        <div className="lg:col-span-6 bg-surface rounded-lg border border-surface-border p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slateText-primary flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-institutional-700" />
                SHAP Feature Importance Decomposition
              </h3>
              <p className="text-xs text-slateText-muted mt-0.5">
                Relative contribution of temporal lags, academic calendar, and weather features.
              </p>
            </div>
          </div>

          <div className="space-y-3 font-mono text-xs">
            {metrics?.shap_features.map((feat: any) => {
              const pct = Math.round(feat.importance * 100);
              return (
                <div key={feat.feature} className="p-2.5 rounded bg-surface-subtle border border-surface-border">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-semibold text-slateText-primary">{feat.feature}</span>
                    <span className="font-bold text-institutional-900">{pct}% weight</span>
                  </div>
                  <div className="w-full h-1.5 bg-surface-muted rounded-full overflow-hidden mb-1.5">
                    <div
                      className="h-full bg-institutional-700 rounded-full"
                      style={{ width: `${pct * 2.5}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-sans text-slateText-muted block">
                    {feat.description}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
