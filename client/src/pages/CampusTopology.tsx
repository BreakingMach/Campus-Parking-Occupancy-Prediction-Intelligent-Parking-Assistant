import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Camera,
  Layers,
  Search,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Footprints
} from 'lucide-react';
import { fetchZones } from '../api/client';
import { ZoneCatalogItem } from '../types';

export const CampusTopology: React.FC = () => {
  const [zones, setZones] = useState<ZoneCatalogItem[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  useEffect(() => {
    async function load() {
      const data = await fetchZones();
      setZones(data);
    }
    load();
  }, []);

  const categories = ['ALL', ...Array.from(new Set(zones.map(z => z.category)))];

  const filteredZones = zones.filter(z => {
    const matchesSearch =
      z.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      z.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      z.nearby_landmarks.some(l => l.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = selectedCategory === 'ALL' || z.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Title */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-slateText-muted uppercase tracking-wider mb-1">
            <span>Campus Topology</span>
            <span>/</span>
            <span className="text-institutional-700">12 Instrumented Parking Grounds</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slateText-primary">
            Campus Grounds Directory
          </h1>
          <p className="text-sm text-slateText-secondary mt-0.5">
            Operational capacities, adjacent academic facilities, and camera sensor mapping across Lovely Professional University.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-slateText-secondary bg-surface px-3 py-1.5 rounded-md border border-surface-border shadow-sm">
            Total Operational Bays: <strong className="text-slateText-primary">2,185</strong>
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-surface rounded-lg border border-surface-border p-4 mb-8 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slateText-muted">
            <Search className="h-4 w-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search ground, block or landmark..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-surface-subtle border border-surface-border rounded-md text-slateText-primary placeholder-slateText-muted focus:outline-none focus:ring-1 focus:ring-institutional-600"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs font-semibold uppercase tracking-wider text-slateText-secondary whitespace-nowrap">
            Precinct:
          </span>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full sm:w-auto text-xs bg-surface-subtle border border-surface-border rounded-md px-3 py-2 text-slateText-primary focus:outline-none focus:ring-1 focus:ring-institutional-600 font-medium"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Grounds Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredZones.map((zone) => {
          const occPct = zone.occupancy_rate ? Math.round(zone.occupancy_rate * 100) : 60;
          return (
            <div
              key={zone.id}
              className="bg-surface rounded-lg border border-surface-border hover:border-institutional-300 transition-all shadow-sm flex flex-col justify-between overflow-hidden"
            >
              <div className="p-5 flex-1">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div>
                    <h2 className="font-semibold text-base text-slateText-primary leading-tight">
                      {zone.name}
                    </h2>
                    <span className="font-mono text-[11px] text-slateText-muted block mt-0.5">
                      {zone.category}
                    </span>
                  </div>

                  <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-medium ${
                    occPct >= 90
                      ? 'bg-rose-50 text-rose-800 border border-rose-200'
                      : occPct >= 70
                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                      : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  }`}>
                    {occPct}% SATURATED
                  </span>
                </div>

                {/* Capacity stats */}
                <div className="grid grid-cols-2 gap-2 my-4 p-3 bg-surface-subtle rounded-md border border-surface-border text-xs font-mono">
                  <div>
                    <span className="text-slateText-muted block text-[10px]">Operational Capacity</span>
                    <span className="text-base font-bold text-slateText-primary tabular-nums">
                      {zone.operational_capacity} bays
                    </span>
                  </div>
                  <div>
                    <span className="text-slateText-muted block text-[10px]">Theoretical Max</span>
                    <span className="text-base font-bold text-slateText-secondary tabular-nums">
                      {zone.theoretical_capacity} bays
                    </span>
                  </div>
                </div>

                {/* Nearby landmarks list */}
                <div className="mb-4">
                  <span className="text-[11px] font-semibold text-slateText-secondary uppercase tracking-wider block mb-1.5">
                    Adjacent Facilities & Landmarks
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {zone.nearby_landmarks.map((l) => (
                      <span
                        key={l}
                        className="px-2 py-0.5 rounded bg-surface-muted text-slateText-secondary text-[11px] border border-surface-border"
                      >
                        {l}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Walking Distances Sample */}
                <div className="border-t border-surface-border pt-3">
                  <span className="text-[11px] font-semibold text-slateText-secondary uppercase tracking-wider block mb-1">
                    Key Pedestrian Connections
                  </span>
                  <div className="space-y-1 font-mono text-[11px] text-slateText-muted">
                    {Object.entries(zone.walking_distances_meters).slice(0, 3).map(([block, dist]) => (
                      <div key={block} className="flex justify-between items-center">
                        <span className="truncate">{block.replace(/_/g, ' ')}:</span>
                        <span className="text-slateText-secondary font-semibold tabular-nums">{dist}m</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Card Footer */}
              <div className="p-3.5 bg-surface-subtle border-t border-surface-border flex items-center justify-between text-xs font-mono text-slateText-muted">
                <span className="flex items-center gap-1.5">
                  <Camera className="h-3.5 w-3.5 text-institutional-700" />
                  {zone.camera_id}
                </span>
                <span className="text-[11px] text-emerald-700 font-semibold">
                  STREAM ONLINE
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
