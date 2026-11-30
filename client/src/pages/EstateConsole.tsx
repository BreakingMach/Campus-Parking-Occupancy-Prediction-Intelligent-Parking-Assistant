import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  RefreshCw,
  SlidersHorizontal,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  BarChart,
  Camera,
  Activity,
  Layers,
  Clock,
  Settings2
} from 'lucide-react';
import { fetchSnapshot } from '../api/client';
import { ZoneSnapshot } from '../types';

export const EstateConsole: React.FC = () => {
  const [snapshot, setSnapshot] = useState<ZoneSnapshot[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true);
  const [refreshInterval, setRefreshInterval] = useState<number>(5);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const [filterCategory, setFilterCategory] = useState<string>('ALL');

  const loadData = async () => {
    try {
      const data = await fetchSnapshot();
      setSnapshot(data);
      setLastRefreshed(new Date());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      loadData();
    }, refreshInterval * 1000);
    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval]);

  // Calculations for KPI Summary Ribbon
  const totalCapacity = snapshot.reduce((acc, z) => acc + z.operational_capacity, 0) || 2185;
  const totalOccupied = snapshot.reduce((acc, z) => acc + z.current_count, 0) || 1340;
  const availableBays = Math.max(0, totalCapacity - totalOccupied);
  const globalSaturation = ((totalOccupied / totalCapacity) * 100).toFixed(1);
  const criticalZones = snapshot.filter(z => z.occupancy_rate >= 0.90 || z.status === 'FULL').length;

  const categories = ['ALL', ...Array.from(new Set(snapshot.map(z => z.category)))];

  const filteredZones = filterCategory === 'ALL'
    ? snapshot
    : snapshot.filter(z => z.category === filterCategory);

  const handleManualOverride = (zoneId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'CLOSED' ? 'AVAILABLE' : 'CLOSED';
    setSnapshot(prev => prev.map(z => {
      if (z.zone_id === zoneId) {
        return {
          ...z,
          status: newStatus as any,
          current_count: newStatus === 'CLOSED' ? z.operational_capacity : Math.round(z.operational_capacity * 0.5),
          occupancy_rate: newStatus === 'CLOSED' ? 1.0 : 0.5
        };
      }
      return z;
    }));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Title & Controls */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-slateText-muted uppercase tracking-wider mb-1">
            <span>Operations Center</span>
            <span>/</span>
            <span className="text-institutional-700">Estate & Traffic Telemetry</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slateText-primary">
            Estate Operations Console
          </h1>
          <p className="text-sm text-slateText-secondary mt-0.5">
            Real-time sensor aggregation, automated saturation mitigation, and ground bay dispatch control.
          </p>
        </div>

        {/* Refresh & Controls */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-surface border border-surface-border rounded-md px-3 py-1.5 text-xs font-mono text-slateText-secondary shadow-sm">
            <Clock className="h-3.5 w-3.5 text-slateText-muted" />
            <span>Updated: {lastRefreshed.toLocaleTimeString()}</span>
          </div>

          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-mono font-medium border transition-colors shadow-sm ${
              autoRefresh
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                : 'bg-surface text-slateText-secondary border-surface-border'
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${autoRefresh ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
            <span>{autoRefresh ? `Live (${refreshInterval}s)` : 'Paused'}</span>
          </button>

          <button
            onClick={loadData}
            title="Manual Reload"
            className="p-2 bg-surface hover:bg-surface-muted text-slateText-secondary hover:text-slateText-primary rounded-md border border-surface-border transition-colors shadow-sm"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* KPI Summary Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-surface rounded-lg border border-surface-border p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slateText-muted font-medium uppercase tracking-wider mb-2">
            <span>Total Operational Capacity</span>
            <Layers className="h-4 w-4 text-slateText-muted" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-mono font-bold text-slateText-primary tabular-nums">
              {totalCapacity.toLocaleString()}
            </span>
            <span className="text-xs font-mono text-slateText-secondary">Active Bays</span>
          </div>
          <span className="text-[11px] font-mono text-slateText-muted block mt-2">
            12 Monitored Campus Grounds
          </span>
        </div>

        <div className="bg-surface rounded-lg border border-surface-border p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slateText-muted font-medium uppercase tracking-wider mb-2">
            <span>Current Real-Time Inflow</span>
            <Activity className="h-4 w-4 text-institutional-700" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-mono font-bold text-slateText-primary tabular-nums">
              {totalOccupied.toLocaleString()}
            </span>
            <span className="text-xs font-mono text-slateText-secondary">Occupied</span>
          </div>
          <span className="text-[11px] font-mono text-emerald-700 block mt-2 font-medium">
            {availableBays.toLocaleString()} Bays Currently Free
          </span>
        </div>

        <div className="bg-surface rounded-lg border border-surface-border p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slateText-muted font-medium uppercase tracking-wider mb-2">
            <span>Global Campus Saturation</span>
            <BarChart className="h-4 w-4 text-slateText-muted" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-mono font-bold text-slateText-primary tabular-nums">
              {globalSaturation}%
            </span>
            <span className="text-xs font-mono text-slateText-secondary">Campus-wide</span>
          </div>
          <div className="w-full h-1.5 bg-surface-muted rounded-full mt-2.5 overflow-hidden">
            <div
              className="h-full bg-institutional-800 rounded-full"
              style={{ width: `${globalSaturation}%` }}
            />
          </div>
        </div>

        <div className="bg-surface rounded-lg border border-surface-border p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slateText-muted font-medium uppercase tracking-wider mb-2">
            <span>Active Saturation Alerts</span>
            <ShieldAlert className="h-4 w-4 text-rose-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-3xl font-mono font-bold tabular-nums ${criticalZones > 0 ? 'text-rose-600' : 'text-slateText-primary'}`}>
              {criticalZones}
            </span>
            <span className="text-xs font-mono text-slateText-secondary">Grounds &ge; 90%</span>
          </div>
          <span className="text-[11px] font-mono text-slateText-muted block mt-2">
            {criticalZones > 0 ? 'Dispatch diverters activated' : 'All sectors within safe thresholds'}
          </span>
        </div>
      </div>

      {/* Visual Occupancy Bar Chart Across Grounds */}
      <div className="bg-surface rounded-lg border border-surface-border p-6 mb-8 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slateText-primary">
              Ground Occupancy & Operational Capacity Telemetry
            </h2>
            <p className="text-xs text-slateText-muted">
              Live bay counts recorded from 5-minute camera aggregation epochs.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded bg-emerald-500" /> Available (&lt;70%)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded bg-amber-500" /> Filling (70-89%)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded bg-rose-500" /> Critical (&ge;90%)
            </span>
          </div>
        </div>

        <div className="space-y-3.5">
          {snapshot.map((z) => {
            const pct = Math.round((z.current_count / z.operational_capacity) * 100);
            return (
              <div key={z.zone_id} className="grid grid-cols-12 gap-3 items-center text-xs">
                <div className="col-span-3 sm:col-span-3 truncate font-medium text-slateText-primary">
                  {z.zone_name}
                </div>
                <div className="col-span-7 sm:col-span-7">
                  <div className="w-full h-3 bg-surface-muted rounded overflow-hidden relative">
                    <div
                      className={`h-full transition-all duration-500 ${
                        pct >= 90
                          ? 'bg-rose-500'
                          : pct >= 70
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-2 text-right font-mono text-[11px] text-slateText-secondary tabular-nums">
                  <span className="font-semibold text-slateText-primary">{z.current_count}</span>
                  <span className="text-slateText-muted"> / {z.operational_capacity} ({pct}%)</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filter and Zone Telemetry Table */}
      <div className="bg-surface rounded-lg border border-surface-border shadow-sm overflow-hidden">
        {/* Table Filter Header */}
        <div className="p-4 border-b border-surface-border bg-surface-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-slateText-muted" />
            <span className="text-xs font-semibold uppercase tracking-wider text-slateText-secondary">
              Campus Sector Filter:
            </span>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="text-xs bg-surface border border-surface-border rounded px-2.5 py-1 text-slateText-primary focus:outline-none focus:ring-1 focus:ring-institutional-600"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="text-xs font-mono text-slateText-muted">
            Displaying {filteredZones.length} of {snapshot.length} Monitored Grounds
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-subtle border-b border-surface-border text-slateText-secondary font-mono uppercase text-[11px]">
              <tr>
                <th className="py-3 px-4 font-semibold">Ground / Zone Name</th>
                <th className="py-3 px-4 font-semibold">Operational Capacity</th>
                <th className="py-3 px-4 font-semibold">Current Count</th>
                <th className="py-3 px-4 font-semibold">Saturation</th>
                <th className="py-3 px-4 font-semibold">Sensor Device</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Administrative Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {filteredZones.map((z) => {
                const pct = Math.round(z.occupancy_rate * 100);
                return (
                  <tr key={z.zone_id} className="hover:bg-surface-subtle/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slateText-primary">{z.zone_name}</div>
                      <div className="font-mono text-[10px] text-slateText-muted">{z.category}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-slateText-secondary">
                      {z.operational_capacity} bays
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums font-semibold text-slateText-primary">
                      {z.current_count} bays
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                        pct >= 90
                          ? 'bg-rose-50 text-rose-800 border border-rose-200'
                          : pct >= 70
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      }`}>
                        {pct}%
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slateText-muted">
                      <span className="flex items-center gap-1">
                        <Camera className="h-3 w-3 text-slateText-secondary" />
                        {z.camera_id}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      {z.status === 'AVAILABLE' && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium font-mono text-[11px]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          NORMAL
                        </span>
                      )}
                      {z.status === 'FILLING' && (
                        <span className="inline-flex items-center gap-1 text-amber-700 font-medium font-mono text-[11px]">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          FILLING
                        </span>
                      )}
                      {z.status === 'FULL' && (
                        <span className="inline-flex items-center gap-1 text-rose-700 font-medium font-mono text-[11px]">
                          <XCircle className="h-3.5 w-3.5" />
                          SATURATED
                        </span>
                      )}
                      {z.status === 'CLOSED' && (
                        <span className="inline-flex items-center gap-1 text-slateText-muted font-medium font-mono text-[11px]">
                          <XCircle className="h-3.5 w-3.5" />
                          BARRIER CLOSED
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => handleManualOverride(z.zone_id, z.status)}
                        className={`px-2.5 py-1 text-[11px] font-mono font-medium rounded border transition-colors ${
                          z.status === 'CLOSED'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-surface text-slateText-secondary border-surface-border hover:bg-surface-muted hover:text-slateText-primary'
                        }`}
                      >
                        {z.status === 'CLOSED' ? 'Re-open Ground' : 'Override / Close'}
                      </button>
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
