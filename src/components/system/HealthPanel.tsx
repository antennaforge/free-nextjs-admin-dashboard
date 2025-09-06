"use client";
import { useEffect, useState } from 'react';
import { fetchHealth, SystemHealthMap } from '@/lib/health';

const COLOR_MAP: Record<string,string> = {
  ok: 'bg-emerald-500',
  'ok(noauth)': 'bg-emerald-400',
  fail: 'bg-rose-600',
  stale: 'bg-amber-500',
  unknown: 'bg-slate-500',
};

function StatusBadge({ value }: { value: string }) {
  const color = COLOR_MAP[value] || 'bg-slate-500';
  return <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium text-white ${color}`}>{value}</span>;
}

export function HealthPanel() {
  const [data, setData] = useState<SystemHealthMap | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const h = await fetchHealth();
        if (!cancelled) { setData(h); setLastRefresh(new Date()); }
      } catch { /* swallow */ }
    }
    load();
    const t = setInterval(load, 5000);
    return () => { cancelled = true; clearInterval(t); };
  }, []);

  const keys = data ? Object.keys(data).filter(k => k !== 'timestamp').sort() : [];

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-200 dark:border-slate-700">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Core Services Health</h2>
        <div className="text-xs text-slate-500 dark:text-slate-400">{lastRefresh ? lastRefresh.toLocaleTimeString() : 'Loading...'}</div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4">
        {keys.length === 0 && <div className="col-span-full text-xs text-slate-500">No data</div>}
        {keys.map(k => (
          <div key={k} className="flex flex-col gap-1">
            <div className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">{k}</div>
            <StatusBadge value={String(data?.[k])} />
          </div>
        ))}
      </div>
    </div>
  );
}
