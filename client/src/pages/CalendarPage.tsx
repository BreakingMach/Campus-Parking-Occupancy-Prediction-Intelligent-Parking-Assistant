import React, { useState, useEffect, useCallback } from 'react';
import { CalendarDays, Trash2, AlertCircle } from 'lucide-react';
import {
  fetchBlocks,
  fetchCalendar,
  previewCalendar,
  createCalendarEntry,
  deleteCalendarEntry,
} from '../api/client';
import type { CalendarEntry, CalendarImpact, CampusBlock } from '../types';

export const CalendarPage: React.FC = () => {
  const [blocks, setBlocks] = useState<CampusBlock[]>([]);
  const [entries, setEntries] = useState<CalendarEntry[]>([]);
  const [contextNow, setContextNow] = useState<Record<string, any>>({});
  const [rangeDays, setRangeDays] = useState<number>(60);

  // Form
  const [kind, setKind] = useState<'event' | 'exam' | 'holiday'>('event');
  const [name, setName] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [venueBlock, setVenueBlock] = useState('Block_26_CSE');
  const [expectedVehicles, setExpectedVehicles] = useState('400');
  const [notes, setNotes] = useState('');
  const [impact, setImpact] = useState<CalendarImpact[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const pad = (n: number) => String(n).padStart(2, '0');
    const d = new Date();
    d.setDate(d.getDate() + 1);
    const base = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    setStart(`${base}T09:00`);
    setEnd(`${base}T17:00`);
    fetchBlocks()
      .then((b) => {
        setBlocks(b);
        if (b.length > 0) setVenueBlock(b[0].id);
      })
      .catch(() => {});
  }, []);

  const loadEntries = useCallback(() => {
    fetchCalendar(14, rangeDays)
      .then((res) => {
        setEntries(res.entries);
        setContextNow(res.context_now || {});
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load calendar'));
  }, [rangeDays]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  useEffect(() => {
    if (kind !== 'event' || name.trim().length < 2 || !start || !end || !venueBlock) {
      setImpact([]);
      return;
    }
    const veh = parseInt(expectedVehicles, 10);
    if (isNaN(veh) || veh < 1) {
      setImpact([]);
      return;
    }
    const timer = setTimeout(() => {
      previewCalendar({
        kind,
        name: name.trim(),
        start,
        end,
        venue_block: venueBlock,
        expected_vehicles: veh,
        notes: notes.trim(),
      })
        .then((res) => setImpact(res.entry.impact || []))
        .catch(() => setImpact([]));
    }, 300);
    return () => clearTimeout(timer);
  }, [kind, name, start, end, venueBlock, expectedVehicles, notes]);

  const handleKindSwitch = (k: 'event' | 'exam' | 'holiday') => {
    setKind(k);
    const keepStart = start ? start.slice(0, 10) : '';
    const keepEnd = end ? end.slice(0, 10) : '';
    if (k === 'event') {
      if (keepStart) setStart(`${keepStart}T09:00`);
      if (keepEnd) setEnd(`${keepEnd}T17:00`);
    } else {
      if (keepStart) setStart(keepStart);
      if (keepEnd) setEnd(keepEnd);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const body: Record<string, unknown> = {
        kind,
        name: name.trim(),
        start,
        end: end || null,
        notes: notes.trim(),
      };
      if (kind === 'event') {
        body.venue_block = venueBlock;
        body.expected_vehicles = parseInt(expectedVehicles, 10) || null;
      }
      await createCalendarEntry(body);
      setName('');
      setNotes('');
      setImpact([]);
      loadEntries();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create calendar entry');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Remove this calendar entry? Forecasts will stop incorporating it immediately.')) return;
    try {
      await deleteCalendarEntry(id);
      loadEntries();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const contextParts: string[] = [];
  if (contextNow.holiday) contextParts.push('Holiday today');
  if (contextNow.exam_day) contextParts.push('Exam day');
  if (Array.isArray(contextNow.events_now)) {
    contextNow.events_now.forEach((e: { name: string }) => contextParts.push(`Event: ${e.name}`));
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 pointer-events-none">
      <div className="bg-slate-950/75 backdrop-blur-md border border-white/15 rounded-lg p-5 text-white shadow-lg pointer-events-auto">
        <div className="text-[11px] font-mono uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
          <CalendarDays className="h-3.5 w-3.5 text-institutional-300" />
          <span>Schedule Context Management</span>
        </div>
        <h1 className="text-xl font-bold tracking-tight mt-0.5">Campus Calendar</h1>
        <p className="text-xs text-slate-300 mt-1 max-w-3xl">
          Register upcoming exam windows, holidays, and campus events. Forecasts and recommendations incorporate new schedule entries immediately.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start pointer-events-auto">
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-5 bg-white/95 backdrop-blur-md p-5 rounded-lg border border-surface-border shadow-sm space-y-4"
        >
          <h2 className="text-sm font-semibold text-slateText-primary border-b border-surface-border pb-3">
            Add Schedule Entry
          </h2>

          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slateText-secondary mb-1.5">
              Entry Type
            </span>
            <div className="grid grid-cols-3 gap-2 font-mono text-xs">
              {(['event', 'exam', 'holiday'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => handleKindSwitch(k)}
                  className={`py-2 rounded-md border font-medium capitalize transition-colors ${
                    kind === k
                      ? 'bg-institutional-900 text-white border-institutional-900'
                      : 'bg-surface-subtle text-slateText-secondary border-surface-border hover:bg-surface-muted'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slateText-muted mt-1.5">
              {kind === 'event'
                ? 'One-off event loading parking grounds nearest to its venue block.'
                : kind === 'exam'
                ? 'Academic exam window applying earlier morning fill curves across weekdays.'
                : 'University holiday shifting demand profiles to weekend baseline.'}
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slateText-secondary mb-1.5">
              Entry Name
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Annual Convocation"
              className="w-full bg-surface-subtle border border-surface-border rounded-md px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slateText-secondary mb-1.5">
                Starts
              </label>
              <input
                type={kind === 'event' ? 'datetime-local' : 'date'}
                required
                value={start}
                onChange={(e) => setStart(e.target.value)}
                className="w-full bg-surface-subtle border border-surface-border rounded-md px-2.5 py-2 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slateText-secondary mb-1.5">
                Ends
              </label>
              <input
                type={kind === 'event' ? 'datetime-local' : 'date'}
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                className="w-full bg-surface-subtle border border-surface-border rounded-md px-2.5 py-2 text-xs font-mono"
              />
            </div>
          </div>

          {kind === 'event' && (
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slateText-secondary mb-1.5">
                  Venue Block
                </label>
                <select
                  value={venueBlock}
                  onChange={(e) => setVenueBlock(e.target.value)}
                  className="w-full bg-surface-subtle border border-surface-border rounded-md px-3 py-2 text-xs font-medium"
                >
                  {blocks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slateText-secondary mb-1.5">
                  Expected Extra Vehicles
                </label>
                <input
                  type="number"
                  min={1}
                  max={5000}
                  step={10}
                  value={expectedVehicles}
                  onChange={(e) => setExpectedVehicles(e.target.value)}
                  className="w-full bg-surface-subtle border border-surface-border rounded-md px-3 py-2 text-xs font-mono"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slateText-secondary mb-1.5">
              Notes (Optional)
            </label>
            <input
              type="text"
              maxLength={300}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-surface-subtle border border-surface-border rounded-md px-3 py-2 text-xs"
            />
          </div>

          {impact.length > 0 && (
            <div className="bg-institutional-50 border border-institutional-200 rounded-md p-3 text-xs space-y-1.5">
              <div className="font-semibold text-institutional-900">Estimated Ground Load Impact</div>
              {impact.map((i) => (
                <div key={i.zone_id} className="flex justify-between font-mono text-[11px] text-slateText-secondary">
                  <span>{i.name}</span>
                  <span className="font-semibold text-slateText-primary">
                    +{i.extra_vehicles} vehicles (+{i.extra_occupancy_pct}%)
                  </span>
                </div>
              ))}
            </div>
          )}

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-md p-2.5 text-xs flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 px-4 bg-institutional-900 hover:bg-institutional-800 text-white text-xs font-medium rounded-md transition-colors disabled:opacity-60"
          >
            {saving ? 'Saving Entry...' : 'Save Calendar Entry'}
          </button>
        </form>

        {/* Entries List */}
        <div className="xl:col-span-7 bg-white/95 backdrop-blur-md rounded-lg border border-surface-border shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slateText-primary">Active & Upcoming Entries</h2>
              <p className="text-xs font-mono text-slateText-muted">
                {contextParts.length ? `Today: ${contextParts.join(', ')}` : 'Today: Normal academic schedule'}
              </p>
            </div>
            <select
              value={rangeDays}
              onChange={(e) => setRangeDays(parseInt(e.target.value, 10))}
              className="bg-surface-subtle border border-surface-border rounded-md px-2.5 py-1 text-xs font-mono"
            >
              <option value={60}>Next 60 days</option>
              <option value={180}>Next 6 months</option>
              <option value={365}>Next year</option>
            </select>
          </div>

          <ul className="divide-y divide-surface-border text-xs">
            {entries.length === 0 ? (
              <li className="px-5 py-10 text-center font-mono text-slateText-muted">
                No calendar entries found in the selected window.
              </li>
            ) : (
              entries.map((entry) => (
                <li key={entry.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded bg-institutional-50 text-institutional-900 border border-institutional-200 font-semibold">
                        {entry.kind}
                      </span>
                      <span className="font-semibold text-slateText-primary text-sm">{entry.name}</span>
                    </div>
                    <p className="font-mono text-[11px] text-slateText-secondary mt-1">
                      {new Date(entry.start).toLocaleString()} &ndash; {new Date(entry.end).toLocaleString()}
                      {entry.venue_block ? ` · ${entry.venue_block.replace(/_/g, ' ')}` : ''}
                      {entry.expected_vehicles ? ` · +${entry.expected_vehicles} vehicles` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(entry.id)}
                    title="Delete entry"
                    className="p-1.5 rounded text-slateText-muted hover:text-rose-700 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>
    </div>
  );
};
