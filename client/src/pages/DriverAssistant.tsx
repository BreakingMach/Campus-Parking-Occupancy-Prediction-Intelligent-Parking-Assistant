import React, { useState, useEffect } from 'react';
import {
  Navigation,
  Clock,
  MapPin,
  TrendingUp,
  Info,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Footprints,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { fetchCampusBlocks, fetchRecommendations } from '../api/client';
import { CampusBlock, RecommendationResponse, ZoneRankItem } from '../types';

export const DriverAssistant: React.FC = () => {
  const [blocks, setBlocks] = useState<CampusBlock[]>([]);
  const [selectedBlock, setSelectedBlock] = useState<string>('Block_26_CSE');
  const [horizonMinutes, setHorizonMinutes] = useState<number>(30);
  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<RecommendationResponse | null>(null);

  useEffect(() => {
    async function init() {
      const bList = await fetchCampusBlocks();
      setBlocks(bList);
      if (bList.length > 0 && !selectedBlock) {
        setSelectedBlock(bList[1].id);
      }
    }
    init();
  }, []);

  useEffect(() => {
    if (!selectedBlock) return;
    async function loadRecs() {
      setLoading(true);
      try {
        const res = await fetchRecommendations(selectedBlock, horizonMinutes);
        setData(res);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadRecs();
  }, [selectedBlock, horizonMinutes]);

  const getStatusBadge = (status: ZoneRankItem['status']) => {
    switch (status) {
      case 'AVAILABLE':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-mono font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
            AVAILABLE
          </span>
        );
      case 'FILLING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-mono font-medium bg-amber-50 text-amber-800 border border-amber-200">
            <AlertTriangle className="h-3 w-3 text-amber-600" />
            FILLING FAST
          </span>
        );
      case 'FULL':
      case 'CLOSED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-mono font-medium bg-rose-50 text-rose-800 border border-rose-200">
            <XCircle className="h-3 w-3 text-rose-600" />
            {status}
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Page Title & Breadcrumb */}
      <div className="mb-6">
        <div className="flex items-center gap-2 text-xs font-mono text-slateText-muted uppercase tracking-wider mb-1">
          <span>Campus Mobility</span>
          <span>/</span>
          <span className="text-institutional-700">Driver Guidance & Route Prediction</span>
        </div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slateText-primary">
              Intelligent Parking Assistant
            </h1>
            <p className="text-sm text-slateText-secondary mt-0.5">
              Predictive bay availability and walking distance optimization tailored to Lovely Professional University grounds.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-surface border border-surface-border rounded-md text-xs font-mono text-slateText-secondary shadow-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>Forecast Engine: XGBoost Ensemble</span>
            </div>
          </div>
        </div>
      </div>

      {/* Control Strip: Destination & Horizon Selector */}
      <div className="bg-surface rounded-lg border border-surface-border p-5 mb-8 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          {/* Destination Block Dropdown */}
          <div className="lg:col-span-7">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slateText-secondary mb-2 flex items-center gap-1.5">
              <Navigation className="h-3.5 w-3.5 text-institutional-700" />
              Target Campus Destination Block
            </label>
            <div className="relative">
              <select
                value={selectedBlock}
                onChange={(e) => setSelectedBlock(e.target.value)}
                className="w-full bg-surface-subtle border border-surface-border rounded-md py-2.5 pl-3.5 pr-8 text-sm font-medium text-slateText-primary focus:outline-none focus:ring-2 focus:ring-institutional-600 focus:border-institutional-600 transition-shadow"
              >
                {blocks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Horizon Selection Buttons (+15, +30, +60 min) */}
          <div className="lg:col-span-5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slateText-secondary mb-2 flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-institutional-700" />
              Arrival Time Horizon
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[15, 30, 60].map((h) => {
                const isSelected = horizonMinutes === h;
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setHorizonMinutes(h)}
                    className={`py-2 px-3 text-xs font-mono font-medium rounded-md border transition-all text-center ${
                      isSelected
                        ? 'bg-institutional-900 border-institutional-900 text-white shadow-sm'
                        : 'bg-surface-subtle border-surface-border text-slateText-secondary hover:bg-surface hover:text-slateText-primary'
                    }`}
                  >
                    +{h} Minutes
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Counterfactual Arrival Tip Banner */}
        {data?.counterfactual_tip && (
          <div className="mt-5 pt-4 border-t border-surface-border flex items-start gap-3 text-xs text-institutional-900 bg-institutional-50/60 p-3.5 rounded-md border border-institutional-200/80">
            <Sparkles className="h-4 w-4 shrink-0 text-institutional-700 mt-0.5" />
            <div className="leading-relaxed">
              <span className="font-semibold mr-1 font-mono uppercase text-[11px] text-institutional-800">
                AI Dispatch Recommendation:
              </span>
              <span>{data.counterfactual_tip}</span>
            </div>
          </div>
        )}
      </div>

      {/* Main Content: Ranked Recommendation Cards */}
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-semibold text-slateText-primary flex items-center gap-2">
          <span>Ranked Parking Grounds for {data?.requested_block_name || selectedBlock}</span>
          <span className="text-xs font-mono font-normal text-slateText-muted">
            (Horizon +{horizonMinutes}m)
          </span>
        </h2>
        <span className="text-xs font-mono text-slateText-muted">
          Ranking Score = 0.6 &times; P(Free) + 0.4 &times; P(Walking)
        </span>
      </div>

      {loading ? (
        <div className="bg-surface rounded-lg border border-surface-border p-12 text-center text-slateText-muted font-mono text-xs">
          Computing arrival probabilities & walking graph matrix...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {data?.recommended_zones.map((zone, index) => {
            const isTopPick = index === 0 && zone.status !== 'FULL';
            const walkingMinutes = (zone.walking_distance_meters / 80).toFixed(1);
            const fillPercentage = Math.round(zone.predicted_occupancy_rate * 100);

            return (
              <div
                key={zone.zone_id}
                className={`relative bg-surface rounded-lg border transition-all flex flex-col justify-between overflow-hidden ${
                  isTopPick
                    ? 'border-institutional-600 shadow-md ring-1 ring-institutional-600/20'
                    : 'border-surface-border shadow-sm hover:border-slateText-muted/40'
                }`}
              >
                {/* Top Badge for #1 Choice */}
                {isTopPick && (
                  <div className="bg-institutional-900 text-white text-[10px] font-mono font-semibold uppercase tracking-wider py-1 px-3 text-center flex items-center justify-center gap-1.5">
                    <Sparkles className="h-3 w-3" />
                    Recommended Optimal Destination
                  </div>
                )}

                <div className="p-5 flex-1">
                  {/* Zone Header */}
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div>
                      <h3 className="font-semibold text-sm text-slateText-primary leading-tight">
                        {zone.zone_name}
                      </h3>
                      <p className="text-[11px] font-mono text-slateText-muted mt-0.5">
                        {zone.category}
                      </p>
                    </div>
                    {getStatusBadge(zone.status)}
                  </div>

                  {/* Primary Metrics Grid */}
                  <div className="grid grid-cols-2 gap-3 my-4 p-3 bg-surface-subtle rounded-md border border-surface-border text-xs">
                    <div>
                      <span className="text-[11px] text-slateText-muted block">Available Bays</span>
                      <span className="text-lg font-mono font-bold text-slateText-primary tabular-nums">
                        {zone.available_spaces}
                        <span className="text-xs font-normal text-slateText-muted font-sans ml-1">
                          / {zone.operational_capacity}
                        </span>
                      </span>
                    </div>

                    <div>
                      <span className="text-[11px] text-slateText-muted block">Walking Distance</span>
                      <div className="flex items-baseline gap-1">
                        <span className="text-lg font-mono font-bold text-slateText-primary tabular-nums">
                          {zone.walking_distance_meters}m
                        </span>
                        <span className="text-[11px] font-mono text-slateText-secondary">
                          (~{walkingMinutes} min)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Occupancy Bar */}
                  <div className="mb-4">
                    <div className="flex items-center justify-between text-xs font-mono text-slateText-secondary mb-1">
                      <span>Predicted Saturation</span>
                      <span className="font-semibold">{fillPercentage}%</span>
                    </div>
                    <div className="w-full h-2 bg-surface-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          fillPercentage >= 90
                            ? 'bg-rose-500'
                            : fillPercentage >= 70
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, fillPercentage)}%` }}
                      />
                    </div>
                  </div>

                  {/* Detailed Probabilities breakdown */}
                  <div className="border-t border-surface-border pt-3 space-y-1.5 font-mono text-[11px] text-slateText-muted">
                    <div className="flex justify-between items-center">
                      <span>Recommendation Score:</span>
                      <span className="font-semibold text-slateText-primary">
                        {(zone.score * 100).toFixed(0)} / 100
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>P(Free Bay at +{horizonMinutes}m):</span>
                      <span className="text-slateText-secondary font-medium">
                        {(zone.p_free * 100).toFixed(0)}%
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>CCTV Telemetry Sensor:</span>
                      <span className="text-slateText-secondary">{zone.camera_id}</span>
                    </div>
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="p-4 bg-surface-subtle border-t border-surface-border flex items-center justify-between">
                  <span className="text-[11px] font-mono text-slateText-muted flex items-center gap-1">
                    <Footprints className="h-3.5 w-3.5" />
                    P(Walk): {(zone.p_walk * 100).toFixed(0)}%
                  </span>
                  
                  <button
                    type="button"
                    onClick={() => alert(`Navigation initiated to ${zone.zone_name}. Gate barrier dispatch notified.`)}
                    className="flex items-center gap-1 px-3 py-1.5 bg-institutional-900 hover:bg-institutional-800 text-white rounded text-xs font-medium transition-colors shadow-sm"
                  >
                    <span>Navigate</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
