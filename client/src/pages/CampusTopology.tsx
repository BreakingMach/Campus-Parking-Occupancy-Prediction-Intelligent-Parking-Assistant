import React, { useState, useEffect } from 'react';
import { MapPin, Camera, Search } from 'lucide-react';
import { fetchZones, fetchSnapshot, fetchZoneAnalysis } from '../api/client';
import type { ZoneCatalogItem, SnapshotResponse, ZoneAnalysisResponse } from '../types';

export const CampusTopology: React.FC = () => {
  const [zones, setZones] = useState<ZoneCatalogItem[]>([]);
  const [snapshot, setSnapshot] = useState<SnapshotResponse | null>(null);
  const [analyses, setAnalyses] = useState<Record<string, ZoneAnalysisResponse>>({});
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetchZones(), fetchSnapshot()])
      .then(async ([zoneList, snap]) => {
        setZones(zoneList);
        setSnapshot(snap);
        const entries = await Promise.all(
          zoneList.map(async (z) => {
            try {
              const a = await fetchZoneAnalysis(z.zone_id);
              return [z.zone_id, a] as const;
            } catch {
              return null;
            }
          })
        );
        const map: Record<string, ZoneAnalysisResponse> = {};
        entries.forEach((e) => {
          if (e) map[e[0]] = e[1];
        });
        setAnalyses(map);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load zones directory.'));
  }, []);

  const filteredZones = zones.filter(
    (z) =>
      z.name.toLowerCase().includes(search.toLowerCase()) ||
      z.zone_id.toLowerCase().includes(search.toLowerCase()) ||
      z.nearby_landmarks.some((l) => l.toLowerCase().includes(search.toLowerCase()))
  );

  const hh = (h: number) => `${String(h).padStart(2, '0')}:00`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 pointer-events-none">
      {/* Header */}
      <div className="bg-slate-950/75 backdrop-blur-md border border-white/15 rounded-lg p-5 text-white shadow-lg flex flex-col sm:flex-row justify-between sm:items-center gap-3 pointer-events-auto">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-institutional-300" />
            <span>Campus Topology · 600-Acre Survey</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight mt-0.5">
            Monitored Campus Parking Grounds & Usage Profiles
          </h1>
          <p className="text-xs text-slateText-muted text-slate-300 mt-0.5">
            Live snapshot congestion grid, operational capacities, and weekday vs weekend hourly telemetry.
          </p>
        </div>
        <span className="text-xs font-mono px-3 py-1.5 rounded bg-black/40 border border-white/15 text-slate-200 self-start">
          12 Instrumented Grounds
        </span>
      </div>

      {error && (
        <div className="bg-rose-50/95 border border-rose-200 text-rose-800 rounded-md px-4 py-2.5 text-xs pointer-events-auto">
          {error}
        </div>
      )}

      {/* Real-Time Congestion Snapshot Grid */}
      <div className="bg-white/95 backdrop-blur-md p-5 rounded-lg border border-surface-border shadow-sm space-y-3 pointer-events-auto">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b border-surface-border pb-3 gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slateText-primary">
              Campus Congestion Snapshot (12 Grounds)
            </h2>
            <p className="text-xs text-slateText-muted">
              Live occupancy ratio, operational capacity, and camera feed status.
            </p>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-mono text-slateText-secondary">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> &lt;65% Free
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-500" /> 65–84% Moderate
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-500" /> &ge;85% Saturated
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {(snapshot?.zones || []).map((z) => {
            const occRate = z.current_occupancy_rate ?? z.current_count / Math.max(1, z.operational_capacity);
            const pct = Math.round(occRate * 100);
            const tone =
              z.camera_status === 'offline'
                ? 'border-slate-300 bg-surface-muted text-slateText-secondary'
                : occRate >= 0.85
                ? 'border-rose-300 bg-rose-50/70 text-rose-900'
                : occRate >= 0.65
                ? 'border-amber-300 bg-amber-50/70 text-amber-900'
                : 'border-emerald-300 bg-emerald-50/70 text-emerald-900';
            const bar =
              occRate >= 0.85 ? 'bg-rose-500' : occRate >= 0.65 ? 'bg-amber-500' : 'bg-emerald-500';
            const label =
              z.camera_status === 'offline'
                ? 'Estimate'
                : occRate >= 0.85
                ? 'Congested'
                : occRate >= 0.65
                ? 'Moderate'
                : 'Free';

            return (
              <div key={z.zone_id} className={`rounded-md border p-3 flex flex-col justify-between ${tone}`}>
                <div className="flex items-start justify-between gap-1">
                  <span className="text-[10px] font-mono font-semibold truncate">
                    {z.zone_id.replace('ZONE_', '')}
                  </span>
                  <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-white/80 border border-current/20">
                    {label}
                  </span>
                </div>
                <div className="my-2">
                  <div className="flex items-baseline justify-between font-mono">
                    <span className="text-lg font-bold tabular-nums">{pct}%</span>
                    <span className="text-[10px] tabular-nums">
                      {z.current_count}/{z.operational_capacity}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-white/70 rounded-full mt-1 overflow-hidden">
                    <div className={`h-full ${bar}`} style={{ width: `${Math.min(100, pct)}%` }} />
                  </div>
                </div>
                <div className="text-[10px] font-medium truncate">{z.name}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white/95 backdrop-blur-md rounded-lg border border-surface-border p-3.5 shadow-sm flex items-center justify-between gap-4 pointer-events-auto">
        <div className="relative w-full sm:w-80">
          <Search className="h-4 w-4 text-slateText-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ground ID, name, or adjacent landmark..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-surface-subtle border border-surface-border rounded-md focus:outline-none focus:ring-2 focus:ring-institutional-700"
          />
        </div>
        <span className="text-xs font-mono text-slateText-muted hidden sm:inline">
          Showing {filteredZones.length} of {zones.length} grounds
        </span>
      </div>

      {/* Grounds Directory with Historical Usage Sparklines */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pointer-events-auto">
        {filteredZones.map((z) => {
          const buffer = z.theoretical_capacity - z.operational_capacity;
          const a = analyses[z.zone_id];

          const pts = (vals: number[]) =>
            vals
              .map((x, i) => `${((i / 23) * 260).toFixed(1)},${(46 - (Math.min(x, 1.1) / 1.1) * 46).toFixed(1)}`)
              .join(' ');

          return (
            <div
              key={z.zone_id}
              className="bg-white/95 backdrop-blur-md rounded-lg border border-surface-border hover:border-institutional-400 transition-colors p-5 shadow-sm flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-institutional-50 text-institutional-900 border border-institutional-200">
                      {z.category}
                    </span>
                    <h3 className="text-base font-semibold text-slateText-primary mt-1.5">{z.name}</h3>
                    <span className="text-xs font-mono text-slateText-muted">{z.zone_id}</span>
                  </div>
                  <span className="font-mono text-[11px] px-2.5 py-1 rounded bg-surface-muted border border-surface-border text-slateText-secondary flex items-center gap-1 shrink-0">
                    <Camera className="h-3 w-3 text-institutional-800" />
                    {z.camera_id}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-center font-mono text-xs my-3">
                  <div className="bg-surface-subtle p-2.5 rounded-md border border-surface-border">
                    <span className="text-[10px] text-slateText-muted uppercase block">Operational Cap.</span>
                    <strong className="text-base text-slateText-primary tabular-nums">{z.operational_capacity}</strong>
                    <span className="text-[10px] text-slateText-muted ml-1">bays</span>
                  </div>
                  <div className="bg-surface-subtle p-2.5 rounded-md border border-surface-border">
                    <span className="text-[10px] text-slateText-muted uppercase block">Theoretical Max</span>
                    <strong className="text-base text-slateText-secondary tabular-nums">{z.theoretical_capacity}</strong>
                    <span className="text-[10px] text-slateText-muted ml-1">(-{buffer})</span>
                  </div>
                </div>

                {a && (
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slateText-muted block">
                      Typical 24h Usage ({a.data_source} history)
                    </span>
                    <svg viewBox="0 0 260 46" className="w-full h-12">
                      <polyline fill="none" stroke="#cbd5e1" strokeWidth="1.6" points={pts(a.weekend_profile)} />
                      <polyline fill="none" stroke="#1e3a8a" strokeWidth="2" points={pts(a.weekday_profile)} />
                    </svg>
                    <div className="flex justify-between text-[10px] font-mono text-slateText-muted">
                      <span>00h</span>
                      <span>
                        <strong className="text-institutional-900">—</strong> weekday ·{' '}
                        <strong className="text-slate-400">—</strong> weekend
                      </span>
                      <span>23h</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center pt-1 font-mono">
                      <div className="bg-surface-subtle rounded p-1.5 border border-surface-border">
                        <div className="text-[10px] text-slateText-muted uppercase">Peak</div>
                        <div className="font-bold text-slateText-primary">{hh(a.weekday_peak_hour)}</div>
                        <div className="text-[10px] text-slateText-muted">
                          {Math.round(a.weekday_peak_occupancy * 100)}%
                        </div>
                      </div>
                      <div className="bg-surface-subtle rounded p-1.5 border border-surface-border">
                        <div className="text-[10px] text-slateText-muted uppercase">Saturated</div>
                        <div className="font-bold text-slateText-primary">
                          {Math.round(a.share_time_saturated * 100)}%
                        </div>
                        <div className="text-[10px] text-slateText-muted">of time</div>
                      </div>
                      <div className="bg-surface-subtle rounded p-1.5 border border-surface-border">
                        <div className="text-[10px] text-slateText-muted uppercase">Weekend</div>
                        <div className="font-bold text-slateText-primary">{a.weekend_to_weekday_ratio}x</div>
                        <div className="text-[10px] text-slateText-muted">ratio</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-surface-border">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slateText-muted block mb-1.5">
                  Adjacent Landmarks
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(z.nearby_landmarks || []).slice(0, 4).map((l) => (
                    <span
                      key={l}
                      className="text-[11px] bg-surface-muted text-slateText-secondary px-2 py-0.5 rounded border border-surface-border"
                    >
                      {l}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
