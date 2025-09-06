"use client";
import { useEffect, useState, useMemo } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { listAgents } from "@/lib/agents";
import type { AgentSummary } from "@/types/agent";

interface Row extends AgentSummary { uptimeSeconds: number }

function StatusBadge({ status }: { status: AgentSummary["status"] }) {
  const color =
    status === "ready" ? "bg-emerald-500" :
    status === "starting" ? "bg-amber-500" :
    status === "error" ? "bg-rose-600" : "bg-slate-500";
  return (
    <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium text-white ${color}`}>{status}</span>
  );
}

export default function AgentsPageClient() {
  const [agents, setAgents] = useState<AgentSummary[]>([]);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const CACHE_KEY = 'af.agents.cache.v1';
  const CACHE_TTL_MS = 30_000; // 30s; refresh anyway on interval

  // Load cached on mount (before fetch) for instant UI
  useEffect(() => {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(CACHE_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.data)) {
          if (!parsed.ts || Date.now() - parsed.ts < 5 * 60_000) { // accept up to 5m old for initial display
            setAgents(parsed.data as AgentSummary[]);
            if (parsed.refreshedAt) setLastRefresh(new Date(parsed.refreshedAt));
          }
        }
      }
    } catch {}
  }, []);

  // Fetch agents periodically
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const data = await listAgents();
        if (!cancelled) {
          setAgents(data);
          const now = new Date();
          setLastRefresh(now);
          try {
            localStorage.setItem(CACHE_KEY, JSON.stringify({ data, ts: Date.now(), refreshedAt: now.toISOString() }));
          } catch {}
        }
      } catch (e) {
        // swallow for now; could add toast
      }
    }
    load(); // immediate fetch
    const t = setInterval(load, 5000);
    return () => { cancelled = true; clearInterval(t); };
  }, []);

  // Uptime ticker (1s)
  const [, forceTick] = useState<number>(0);
  useEffect(() => { const t = setInterval(() => forceTick((x: number) => x + 1), 1000); return () => clearInterval(t); }, []);

  const rows: Row[] = useMemo<Row[]>(() => {
    const now = Date.now();
    return agents
      .filter(a => (a.kind && a.kind.toLowerCase() !== 'base') && (a.name?.toLowerCase() !== 'baseagent-1'))
      .map((a: AgentSummary) => {
      let uptimeSeconds = 0;
      if (a.startedAt) {
        const start = Date.parse(a.startedAt);
        if (!Number.isNaN(start)) uptimeSeconds = Math.max(0, Math.floor((now - start) / 1000));
      }
      return { ...a, uptimeSeconds };
    });
  }, [agents]);

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Agents" />
      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Active Agents</h2>
          <div className="text-xs text-slate-500 dark:text-slate-400">{lastRefresh ? `Last refresh ${lastRefresh.toLocaleTimeString()}` : "Loading..."}</div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-700/40 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="px-4 py-2 text-left font-medium">Agent</th>
                <th className="px-4 py-2 text-left font-medium">Kind</th>
                <th className="px-4 py-2 text-left font-medium">Status</th>
                <th className="px-4 py-2 text-left font-medium">Uptime (s)</th>
                <th className="px-4 py-2 text-left font-medium">Capabilities</th>
                <th className="px-4 py-2 text-left font-medium">Started</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500 dark:text-slate-400">No agents reported yet.</td>
                </tr>
              )}
              {rows.map(r => (
                <tr key={r.id} className="border-t border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30">
                  <td className="px-4 py-2 font-medium text-slate-700 dark:text-slate-200">{r.name || r.id}</td>
                  <td className="px-4 py-2 text-slate-600 dark:text-slate-300">{r.kind}</td>
                  <td className="px-4 py-2"><StatusBadge status={r.status} /></td>
                  <td className="px-4 py-2 tabular-nums text-slate-700 dark:text-slate-200">{r.uptimeSeconds}</td>
                  <td className="px-4 py-2 text-slate-600 dark:text-slate-300 max-w-xs truncate">{r.capabilities?.join(', ') || '-'}</td>
                  <td className="px-4 py-2 text-slate-500 dark:text-slate-400 text-xs">{r.startedAt ? new Date(r.startedAt).toLocaleTimeString() : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

