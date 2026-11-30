import React, { useState, useEffect, useCallback } from 'react';
import {
  MapPin,
  Clock,
  RefreshCw,
  Info,
  Navigation,
  CheckCircle2,
  Ban,
  Building2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchBlocks, fetchRecommendations, postNavigate } from '../api/client';
import type { CampusBlock, RecommendationResponse, ZoneRankItem } from '../types';

const STATUS_BADGE: Record<string, { label: string; cls: string; dot: string }> = {
  AVAILABLE: {
    label: 'Available',
    cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dot: 'bg-emerald-500',
  },
  FILLING_FAST: {
    label: 'Filling Fast',
    cls: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
  },
  SATURATED: {
    label: 'Saturated',
    cls: 'bg-rose-50 text-rose-800 border-rose-200',
    dot: 'bg-rose-500',
  },
  CLOSED: {
    label: 'Closed',
    cls: 'bg-slate-200 text-slate-700 border-slate-300',
    dot: 'bg-slate-500',
  },
  FULL: {
    label: 'Full (Override)',
    cls: 'bg-rose-50 text-rose-800 border-rose-200',
    dot: 'bg-rose-500',
  },
};

function formatEtaText(mins: number): string {
  if (mins <= 5) return 'Now';
  if (mins < 60) return `${mins} min`;
  if (mins % 60 === 0) return `${mins / 60} h`;
  return `${Math.floor(mins / 60)} h ${mins % 60} min`;
}

function formatClock(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h < 12 ? 'AM' : 'PM';
  const hr = h % 12 || 12;
  return `${hr}${m ? ':' + String(m).padStart(2, '0') : ''} ${suffix}`;
}

export const DriverAssistant: React.FC = () => {
  const { user } = useAuth();
  const [blocks, setBlocks] = useState<CampusBlock[]>([]);
  const [destination, setDestination] = useState<string>(user?.home_block ? '' : 'Block_26_CSE');
  const [horizonMinutes, setHorizonMinutes] = useState<number>(15);
  const [arriveAt, setArriveAt] = useState<string>('');
  const [data, setData] = useState<RecommendationResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [dispatchedZones, setDispatchedZones] = useState<Record<string, number>>({});
  const [dispatchNotice, setDispatchNotice] = useState<string | null>(null);

  useEffect(() => {
    fetchBlocks()
      .then((list) => {
        setBlocks(list);
        if (!user?.home_block && list.length > 0 && !destination) {
          setDestination('Block_26_CSE');
        }
      })
      .catch(() => {
        // Blocks error will surface on recommendation call if required
      });
  }, [user?.home_block]);

  const loadRecommendations = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const res = await fetchRecommendations({
          destination: destination || undefined,
          horizon_minutes: Math.min(horizonMinutes, 120),
          arrive_at: arriveAt || null,
        });
        setData(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load parking recommendations.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [destination, horizonMinutes, arriveAt]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRecommendations(false);
    }, 120);
    return () => clearTimeout(timer);
  }, [loadRecommendations]);

  useEffect(() => {
    const interval = setInterval(() => {
      loadRecommendations(true);
    }, 60000);
    return () => clearInterval(interval);
  }, [loadRecommendations]);

  const handleNavigate = async (zone: ZoneRankItem) => {
    try {
      const res = await postNavigate(zone.zone_id);
      setDispatchedZones((prev) => ({ ...prev, [zone.zone_id]: res.active_in_flight_count }));
      setDispatchNotice(
        `Route recorded for ${zone.name} (active incoming vehicles: ${res.active_in_flight_count}).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Dispatch failed.');
    }
  };

  const groupedBlocks = blocks.reduce<Record<string, CampusBlock[]>>((acc, b) => {
    const g = b.group || 'Campus Blocks';
    (acc[g] = acc[g] || []).push(b);
    return acc;
  }, {});

  const userHomeBlock = user?.home_block ? blocks.find((b) => b.id === user.home_block) : null;

  const renderArrivalReadout = () => {
    if (!data?.arrival_time) return null;
    const [d, t] = data.arrival_time.split('T');
    if (!d || !t) return null;
    const when = new Date(`${d}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffDays = Math.round((when.getTime() - today.getTime()) / 86400000);
    const dayLabel =
      diffDays === 0
        ? 'Today'
        : diffDays === 1
        ? 'Tomorrow'
        : when.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
    const basisMap: Record<string, string> = {
      live: 'live counts',
      blended: 'live counts blended with typical pattern',
      calendar: 'campus calendar & historical profile',
    };
    return `Forecast for ${dayLabel}, ${formatClock(t)} (+${formatEtaText(data.horizon_minutes)})${
      data.forecast_basis ? ` · ${basisMap[data.forecast_basis] || data.forecast_basis}` : ''
    }`;
  };

  const conditions = data?.conditions;
  const conditionChips: Array<{ text: string; tone: string }> = [];
  if (conditions) {
    if (conditions.holiday) {
      conditionChips.push({
        text: `Holiday${conditions.holiday_names?.length ? ': ' + conditions.holiday_names[0] : ''}`,
        tone: 'bg-slate-100 text-slate-800 border-slate-300',
      });
    } else if (conditions.weekend) {
      conditionChips.push({ text: 'Weekend', tone: 'bg-white text-slateText-secondary border-surface-border' });
    }
    if (conditions.exam_day) {
      conditionChips.push({
        text: `Exam Day${conditions.exam_names?.length ? ': ' + conditions.exam_names[0] : ''}`,
        tone: 'bg-amber-50 text-amber-800 border-amber-200',
      });
    }
    if (conditions.bell_window) {
      conditionChips.push({
        text: 'Lecture Bell Window',
        tone: 'bg-amber-50 text-amber-800 border-amber-200',
      });
    }
    (conditions.events_now || []).forEach((ev) =>
      conditionChips.push({
        text: `Event: ${ev.name}`,
        tone: 'bg-institutional-50 text-institutional-900 border-institutional-200',
      })
    );
    (conditions.events_soon || []).forEach((ev) =>
      conditionChips.push({
        text: `Upcoming: ${ev.name}`,
        tone: 'bg-institutional-50 text-institutional-900 border-institutional-200',
      })
    );
  }
  if (conditionChips.length === 0) {
    conditionChips.push({ text: 'Normal Academic Schedule', tone: 'bg-white text-slateText-secondary border-surface-border' });
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 pointer-events-none">
      {/* Translucent Glass Context Header over Ambient Shader */}
      <section className="bg-slate-950/75 backdrop-blur-md border border-white/15 rounded-lg p-6 text-white shadow-lg flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pointer-events-auto">
        <div className="space-y-1.5">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-300">
            Campus Mobility · Predictive Bay Allocation
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            {user ? `${user.full_name || user.username} — Campus Parking Lookup` : 'Campus Parking Occupancy Guidance'}
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl">
            Parking grounds ranked by forecasted availability probability and pedestrian walking distance from your target academic block.
          </p>
          {data?.requested_block_name && (
            <div className="inline-flex items-center gap-2 mt-2 px-3 py-1 rounded bg-white/10 border border-white/15 text-xs font-mono text-slate-100">
              <Building2 className="h-3.5 w-3.5 text-institutional-300" />
              <span>
                {data.destination_source === 'home_block' ? 'Home Block' : 'Destination'}:{' '}
                {data.requested_block_name}
                {data.uses_adjacent_block ? ` (via adjacent ${data.destination.replace(/_/g, ' ')})` : ''}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-md bg-black/40 border border-white/15 text-xs font-mono shrink-0">
          <span
            className={`h-2 w-2 rounded-full ${
              data?.data_mode === 'live'
                ? 'bg-emerald-400 animate-pulse'
                : data?.data_mode === 'demo'
                ? 'bg-amber-300'
                : 'bg-slate-300'
            }`}
          />
          <span>
            {data?.data_mode === 'live'
              ? '12 Grounds · Live Camera Counts'
              : data?.data_mode === 'demo'
              ? '12 Grounds · Simulated Feed'
              : '12 Grounds · Baseline Estimates'}
          </span>
        </div>
      </section>

      {/* Non-Live Data Mode Notice */}
      {data?.data_mode && data.data_mode !== 'live' && (
        <div className="bg-amber-50/95 backdrop-blur-md border border-amber-200 text-amber-900 rounded-md px-4 py-3 text-xs flex items-start gap-2.5 pointer-events-auto shadow-sm">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
          <p>
            {data.data_mode === 'demo'
              ? 'Demo feed active: no live camera ingest has been posted yet, so occupancy figures reflect calibrated benchmark series.'
              : 'Estimated mode: no recent camera count received; displaying normal-day historical profile for the selected arrival time.'}
          </p>
        </div>
      )}

      {error && (
        <div className="bg-rose-50/95 backdrop-blur-md border border-rose-200 text-rose-800 rounded-md px-4 py-3 text-xs flex items-start gap-2.5 pointer-events-auto shadow-sm">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Preferences Column */}
        <div className="lg:col-span-4 bg-white/95 backdrop-blur-md rounded-lg border border-surface-border p-5 shadow-md space-y-5 pointer-events-auto">
          <div className="border-b border-surface-border pb-3 flex items-center gap-2">
            <MapPin className="h-4 w-4 text-institutional-800" />
            <h2 className="text-sm font-semibold text-slateText-primary">Arrival Controls</h2>
          </div>

          {/* Destination Select */}
          <div>
            <label
              htmlFor="driver-dest"
              className="block text-[11px] font-semibold uppercase tracking-wider text-slateText-secondary mb-1.5"
            >
              Target Destination Block
            </label>
            <select
              id="driver-dest"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="w-full bg-surface-subtle border border-surface-border rounded-md px-3 py-2 text-xs font-medium text-slateText-primary focus:outline-none focus:ring-2 focus:ring-institutional-700"
            >
              {userHomeBlock && <option value="">My home block: {userHomeBlock.name}</option>}
              {Object.keys(groupedBlocks)
                .sort()
                .map((group) => (
                  <optgroup key={group} label={group}>
                    {groupedBlocks[group].map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
            </select>
            {user && !user.home_block && (
              <p className="text-[11px] text-slateText-muted mt-1.5">
                Set a home block in Account settings for default routing.
              </p>
            )}
          </div>

          {/* Horizon Slider + Presets */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="driver-eta"
                className="text-[11px] font-semibold uppercase tracking-wider text-slateText-secondary"
              >
                Forecast Horizon
              </label>
              <span className="text-xs font-mono font-semibold text-institutional-900 tabular-nums">
                {arriveAt ? formatClock(arriveAt) : formatEtaText(horizonMinutes)}
              </span>
            </div>
            <input
              id="driver-eta"
              type="range"
              min={5}
              max={120}
              step={5}
              value={Math.min(horizonMinutes, 120)}
              onChange={(e) => {
                setArriveAt('');
                setHorizonMinutes(parseInt(e.target.value, 10));
              }}
              className={`w-full accent-institutional-800 ${arriveAt ? 'opacity-40' : ''}`}
            />
            <div className="grid grid-cols-4 gap-1.5 mt-2 font-mono">
              {[
                { h: 5, label: 'Now' },
                { h: 15, label: '15m' },
                { h: 30, label: '30m' },
                { h: 60, label: '1h' },
              ].map((preset) => {
                const active = !arriveAt && horizonMinutes === preset.h;
                return (
                  <button
                    key={preset.h}
                    type="button"
                    onClick={() => {
                      setArriveAt('');
                      setHorizonMinutes(preset.h);
                    }}
                    className={`py-1.5 rounded text-[11px] font-medium border transition-colors ${
                      active
                        ? 'bg-institutional-900 text-white border-institutional-900'
                        : 'bg-surface-subtle text-slateText-secondary border-surface-border hover:bg-surface-muted'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clock Arrival Time Presets & Picker */}
          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slateText-secondary mb-1.5">
              Or Arrival Clock Time
            </span>
            <div className="grid grid-cols-3 gap-1.5 font-mono mb-2">
              {['09:00', '13:00', '17:00', '18:00', '19:00', '20:00'].map((t) => {
                const active = arriveAt === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setArriveAt(active ? '' : t)}
                    className={`py-1.5 rounded text-[11px] font-medium border transition-colors ${
                      active
                        ? 'bg-institutional-900 text-white border-institutional-900'
                        : 'bg-surface-subtle text-slateText-secondary border-surface-border hover:bg-surface-muted'
                    }`}
                  >
                    {formatClock(t)}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 text-slateText-muted shrink-0" />
              <input
                type="time"
                aria-label="Custom arrival time"
                value={arriveAt}
                onChange={(e) => setArriveAt(e.target.value)}
                className="flex-1 bg-surface-subtle border border-surface-border rounded-md px-2.5 py-1.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-institutional-700"
              />
              {arriveAt && (
                <button
                  type="button"
                  onClick={() => setArriveAt('')}
                  className="text-[11px] font-mono text-slateText-secondary hover:text-slateText-primary px-2 py-1 border border-surface-border rounded"
                >
                  Clear
                </button>
              )}
            </div>
            {data?.arrival_time && (
              <p className="text-[11px] font-mono text-slateText-secondary mt-2">
                {renderArrivalReadout()}
              </p>
            )}
          </div>

          {/* Conditions */}
          <div className="bg-surface-subtle p-3 rounded-md border border-surface-border space-y-2">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slateText-secondary">
              Campus Schedule Context
            </span>
            <div className="flex flex-wrap gap-1.5">
              {conditionChips.map((c, idx) => (
                <span
                  key={idx}
                  className={`px-2 py-0.5 rounded border text-[11px] font-mono ${c.tone}`}
                >
                  {c.text}
                </span>
              ))}
            </div>
          </div>

          {/* Refresh CTA */}
          <button
            type="button"
            onClick={() => loadRecommendations(false)}
            disabled={loading}
            className="w-full py-2 px-4 bg-institutional-900 hover:bg-institutional-800 text-white text-xs font-medium rounded-md flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Update Forecast</span>
          </button>

          {/* Counterfactual Schedule Advisory / Dispatch Notice */}
          {(dispatchNotice || data?.counterfactual_tip) && (
            <div className="bg-institutional-50 border border-institutional-200 rounded-md p-3 text-xs text-institutional-950 space-y-1">
              <div className="font-mono font-semibold text-[11px] uppercase tracking-wider text-institutional-900 flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5" />
                <span>{dispatchNotice ? 'Dispatch Confirmation' : 'Schedule Advisory'}</span>
              </div>
              <p className="text-slateText-secondary leading-relaxed">
                {dispatchNotice || data?.counterfactual_tip}
              </p>
            </div>
          )}
        </div>

        {/* Right Ranked Parking Grounds */}
        <div className="lg:col-span-8 space-y-4 pointer-events-auto">
          <div className="bg-white/95 backdrop-blur-md rounded-lg border border-surface-border px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-sm">
            <h2 className="text-sm font-semibold text-slateText-primary">Ranked Parking Grounds</h2>
            <span className="text-xs font-mono text-slateText-muted">
              {data
                ? `${data.recommended_zones.length} grounds · +${formatEtaText(data.horizon_minutes)}`
                : 'Loading forecasts...'}
            </span>
          </div>

          {loading ? (
            <div className="bg-white/95 backdrop-blur-md rounded-lg border border-surface-border p-12 text-center font-mono text-xs text-slateText-muted shadow-sm">
              Querying occupancy model across 12 campus grounds...
            </div>
          ) : !data?.recommended_zones?.length ? (
            <div className="bg-white/95 backdrop-blur-md rounded-lg border border-surface-border p-8 text-center font-mono text-xs text-slateText-muted shadow-sm">
              No parking grounds returned.
            </div>
          ) : (
            <div className="space-y-3">
              {data.recommended_zones.map((z, idx) => {
                const blocked = z.status === 'CLOSED' || z.status === 'FULL';
                const isBest = idx === 0 && !blocked;
                const badge = STATUS_BADGE[z.status] || STATUS_BADGE.AVAILABLE;
                const occPct = Math.round(z.occupancy_rate * 100);
                const pFreePct = z.p_free == null ? null : Math.round(z.p_free * 100);
                const isDispatched = dispatchedZones[z.zone_id] !== undefined;

                if (blocked) {
                  return (
                    <div
                      key={z.zone_id}
                      className="bg-surface-muted/95 backdrop-blur-md rounded-lg border border-surface-border p-4 opacity-85 shadow-sm"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-start gap-3">
                          <span className="h-7 w-7 rounded bg-slate-200 text-slate-600 flex items-center justify-center shrink-0">
                            <Ban className="h-4 w-4" />
                          </span>
                          <div>
                            <h3 className="text-sm font-semibold text-slateText-secondary">{z.name}</h3>
                            <p className="text-xs text-slateText-muted font-mono">
                              {z.override_reason || 'Not accepting vehicles'} · {Math.round(z.walking_distance_meters)} m
                            </p>
                          </div>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-medium px-2.5 py-0.5 rounded border self-start sm:self-auto ${badge.cls}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                          {badge.label}
                        </span>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={z.zone_id}
                    className={`bg-white/95 backdrop-blur-md rounded-lg border p-4 transition-shadow shadow-sm ${
                      isBest
                        ? 'border-institutional-700 ring-1 ring-institutional-600/20 shadow-md'
                        : 'border-surface-border hover:border-institutional-300'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span
                          className={`h-7 w-7 rounded font-mono text-xs font-semibold flex items-center justify-center shrink-0 ${
                            isBest
                              ? 'bg-institutional-900 text-white'
                              : 'bg-surface-muted text-slateText-secondary border border-surface-border'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div>
                          <div className="flex items-center flex-wrap gap-2">
                            <h3 className="text-sm font-semibold text-slateText-primary">{z.name}</h3>
                            {isBest && (
                              <span className="text-[10px] font-mono font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-institutional-50 text-institutional-900 border border-institutional-200">
                                Highest Ranked
                              </span>
                            )}
                            {z.count_source && z.count_source !== 'camera' && (
                              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                                {z.count_source === 'simulated' ? 'Demo' : 'Estimate'}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slateText-muted mt-0.5">
                            {z.category}
                            {z.confidence ? ` · ${z.confidence} confidence` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-auto">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-medium px-2.5 py-1 rounded border ${badge.cls}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                          {badge.label}
                        </span>

                        <button
                          type="button"
                          disabled={isDispatched}
                          onClick={() => handleNavigate(z)}
                          className={`px-3 py-1 rounded text-xs font-medium flex items-center gap-1.5 transition-colors ${
                            isDispatched
                              ? 'bg-emerald-700 text-white cursor-default'
                              : 'bg-institutional-900 hover:bg-institutional-800 text-white'
                          }`}
                        >
                          {isDispatched ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Selected</span>
                            </>
                          ) : (
                            <>
                              <Navigation className="h-3.5 w-3.5" />
                              <span>Navigate</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* 4-column Tabular Metrics */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-3 border-t border-surface-border text-xs">
                      <div>
                        <span className="text-[10px] uppercase font-mono font-semibold text-slateText-muted block">
                          Free Slot Prob.
                        </span>
                        {pFreePct == null ? (
                          <span className="font-mono font-semibold text-sm text-slateText-muted">n/a</span>
                        ) : (
                          <>
                            <span
                              className={`font-mono font-bold text-base tabular-nums ${
                                pFreePct >= 70
                                  ? 'text-emerald-700'
                                  : pFreePct >= 35
                                  ? 'text-amber-700'
                                  : 'text-rose-700'
                              }`}
                            >
                              {pFreePct}%
                            </span>
                            <span className="block text-[10px] font-mono text-slateText-muted">
                              {z.likely_full ? 'likely full' : 'on arrival'}
                            </span>
                          </>
                        )}
                      </div>

                      <div>
                        <span className="text-[10px] uppercase font-mono font-semibold text-slateText-muted block">
                          Expected Occupancy
                        </span>
                        <span className="font-mono font-bold text-base text-slateText-primary tabular-nums">
                          {occPct}%
                        </span>
                        <div className="w-full bg-surface-muted rounded-full h-1.5 mt-1 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              occPct >= 85 ? 'bg-rose-500' : occPct >= 65 ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.min(100, occPct)}%` }}
                          />
                        </div>
                        {z.predicted_low != null && (
                          <span className="block text-[10px] font-mono text-slateText-muted mt-0.5 tabular-nums">
                            {z.predicted_low}–{z.predicted_high} of {z.operational_capacity} bays (80%)
                          </span>
                        )}
                      </div>

                      <div>
                        <span className="text-[10px] uppercase font-mono font-semibold text-slateText-muted block">
                          Free Slots Expected
                        </span>
                        <span
                          className={`font-mono font-bold text-base tabular-nums ${
                            z.available_spaces > 20
                              ? 'text-emerald-700'
                              : z.available_spaces > 5
                              ? 'text-amber-700'
                              : 'text-rose-700'
                          }`}
                        >
                          {z.available_spaces}
                        </span>
                        <span className="block text-[10px] font-mono text-slateText-muted tabular-nums">
                          of {z.operational_capacity} capacity
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] uppercase font-mono font-semibold text-slateText-muted block">
                          Walking Distance
                        </span>
                        <span className="font-mono font-bold text-base text-slateText-primary tabular-nums">
                          {Math.round(z.walking_distance_meters)} m
                        </span>
                        <span className="block text-[10px] font-mono text-slateText-muted tabular-nums">
                          ~{z.walking_time_minutes} min walk
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
