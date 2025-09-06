"use client";
import { useEffect, useState, useMemo } from 'react';
import PageBreadcrumb from '@/components/common/PageBreadCrumb';
import { apiFetch } from '@/lib/http';

interface ActivityRow {
  timestamp: string;
  agent_id: string;
  agent_class: string;
  event: string;
  data?: any; // eslint-disable-line @typescript-eslint/no-explicit-any
}

export default function ActivityPage() {
  const [rows, setRows] = useState<ActivityRow[]>([]);
  const [agentFilter, setAgentFilter] = useState<string>('');
  const [eventFilter, setEventFilter] = useState<string>('');
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [auto, setAuto] = useState(true);
  const CACHE_KEY = 'af.activity.cache.v1';

  // Load cache
  useEffect(() => {
    try {
      const raw = typeof window !== 'undefined' ? localStorage.getItem(CACHE_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.data)) setRows(parsed.data as ActivityRow[]);
        if (parsed.filters) {
          setAgentFilter(parsed.filters.agent || '');
          setEventFilter(parsed.filters.event || '');
        }
        if (parsed.refreshedAt) setLastRefresh(new Date(parsed.refreshedAt));
      }
    } catch {}
  }, []);

  async function load() {
    const params = new URLSearchParams();
    if (agentFilter) params.append('agent_id', agentFilter);
    if (eventFilter) params.append('event', eventFilter);
    params.append('limit', '200');
    try {
      const data = await apiFetch<any>(`/activities?${params.toString()}`);
      const records: ActivityRow[] = Array.isArray(data)
        ? data as ActivityRow[]
        : Array.isArray(data?.records)
          ? data.records as ActivityRow[]
          : [];
      if (records.length) {
        setRows(records);
        const now = new Date();
        setLastRefresh(now);
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({ data: records, filters: { agent: agentFilter, event: eventFilter }, refreshedAt: now.toISOString() }));
        } catch {}
      }
    } catch {}
  }

  useEffect(() => { load(); }, []); // initial

  // Auto refresh interval
  useEffect(() => {
    if (!auto) return;
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [auto, agentFilter, eventFilter]);

  const distinctAgents = useMemo(() => {
    const s = new Set<string>(); rows.forEach(r => s.add(r.agent_id)); return Array.from(s).sort();
  }, [rows]);
  const distinctEvents = useMemo(() => {
    const s = new Set<string>(); rows.forEach(r => s.add(r.event)); return Array.from(s).sort();
  }, [rows]);

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Activity Log" />
      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
        <div className="flex flex-wrap gap-4 items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Recent Activity</h2>
          <div className="flex items-center gap-3 text-xs">
            <div className="text-slate-500 dark:text-slate-400">{lastRefresh ? `Last refresh ${lastRefresh.toLocaleTimeString()}` : 'Loading...'}</div>
            <label className="inline-flex items-center gap-1 cursor-pointer select-none">
              <input type="checkbox" className="accent-emerald-600" checked={auto} onChange={e => setAuto(e.target.checked)} />
              <span className="text-slate-600 dark:text-slate-300">Auto</span>
            </label>
            <button onClick={load} className="px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700">Refresh</button>
          </div>
        </div>
        <div className="px-4 py-3 flex flex-wrap gap-4 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Agent</label>
            <input list="activity-agent-list" value={agentFilter} onChange={e => setAgentFilter(e.target.value)} placeholder="All" className="w-48 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-2 py-1 text-sm" />
            <datalist id="activity-agent-list">
              {distinctAgents.map(a => <option key={a} value={a} />)}
            </datalist>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Event</label>
            <input list="activity-event-list" value={eventFilter} onChange={e => setEventFilter(e.target.value)} placeholder="All" className="w-48 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-2 py-1 text-sm" />
            <datalist id="activity-event-list">
              {distinctEvents.map(ev => <option key={ev} value={ev} />)}
            </datalist>
          </div>
          <div className="flex gap-2 items-center">
            <button onClick={load} className="px-3 py-1 rounded bg-emerald-600 text-white text-xs">Apply</button>
            <button onClick={() => { setAgentFilter(''); setEventFilter(''); load(); }} className="px-3 py-1 rounded bg-slate-200 dark:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs">Reset</button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-700/40 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="px-4 py-2 text-left font-medium">Time</th>
                <th className="px-4 py-2 text-left font-medium">Agent</th>
                <th className="px-4 py-2 text-left font-medium">Class</th>
                <th className="px-4 py-2 text-left font-medium">Event</th>
                <th className="px-4 py-2 text-left font-medium">Details</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500 dark:text-slate-400">No activity records.</td>
                </tr>) }
              {rows.map(r => (
                <tr key={`${r.timestamp}-${r.agent_id}-${r.event}`} className="border-t border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30">
                  <td className="px-4 py-2 tabular-nums text-slate-500 dark:text-slate-400 text-xs">{new Date(r.timestamp).toLocaleTimeString()}</td>
                  <td className="px-4 py-2 font-medium text-slate-700 dark:text-slate-200 max-w-[12rem] truncate" title={r.agent_id}>{r.agent_id.slice(0,10)}…</td>
                  <td className="px-4 py-2 text-slate-600 dark:text-slate-300">{r.agent_class}</td>
                  <td className="px-4 py-2 text-slate-600 dark:text-slate-300">{r.event}</td>
                  <td className="px-4 py-2 text-slate-600 dark:text-slate-300 max-w-md truncate" title={typeof r.data === 'object' ? JSON.stringify(r.data) : String(r.data || '')}>{typeof r.data === 'object' ? JSON.stringify(r.data) : String(r.data || '')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
