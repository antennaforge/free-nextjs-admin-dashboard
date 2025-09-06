"use client";
import { useEffect, useState, useMemo } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { listProjects } from "@/lib/agents";
import type { ProjectSummary } from "@/types/agent";


interface Row extends ProjectSummary { ageSeconds: number }

function StatusBadge({ status }: { status: ProjectSummary["status"] }) {
  const map: Record<ProjectSummary["status"], string> = {
    created: "bg-slate-500",
    active: "bg-emerald-600",
    completed: "bg-indigo-600",
    failed: "bg-rose-600",
  };
  return <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium text-white ${map[status]}`}>{status}</span>;
}

export default function ProjectsPageClient() {
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const CACHE_KEY = 'af.projects.cache.v1';
  // Prefill from cache
  useEffect(() => {
    try {
      const raw = typeof window !== 'undefined' ? localStorage.getItem(CACHE_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.data)) {
          setProjects(parsed.data as ProjectSummary[]);
          if (parsed.refreshedAt) setLastRefresh(new Date(parsed.refreshedAt));
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const data = await listProjects();
        if (!cancelled) {
          setProjects(data);
          const now = new Date();
            setLastRefresh(now);
            try { localStorage.setItem(CACHE_KEY, JSON.stringify({ data, ts: Date.now(), refreshedAt: now.toISOString() })); } catch {}
        }
      } catch (e) {
        // silent for now
      }
    }
    load();
    const t = setInterval(load, 5000);
    return () => { cancelled = true; clearInterval(t); };
  }, []);

  // Age ticker
  const [, forceTick] = useState(0);
  useEffect(() => { const t = setInterval(() => forceTick(x => x + 1), 1000); return () => clearInterval(t); }, []);

  const rows: Row[] = useMemo(() => {
    const now = Date.now();
    return projects.map(p => {
      const created = Date.parse(p.createdAt);
      const ageSeconds = Number.isNaN(created) ? 0 : Math.max(0, Math.floor((now - created)/1000));
      return { ...p, ageSeconds };
    });
  }, [projects]);

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Projects" />
      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Active Projects</h2>
          <div className="text-xs text-slate-500 dark:text-slate-400">{lastRefresh ? `Last refresh ${lastRefresh.toLocaleTimeString()}` : "Loading..."}</div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-700/40 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="px-4 py-2 text-left font-medium">Project</th>
                <th className="px-4 py-2 text-left font-medium">Status</th>
                <th className="px-4 py-2 text-left font-medium">Agents</th>
                <th className="px-4 py-2 text-left font-medium">Age (s)</th>
                <th className="px-4 py-2 text-left font-medium">Created</th>
                <th className="px-4 py-2 text-left font-medium">Updated</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500 dark:text-slate-400">No projects yet.</td>
                </tr>
              )}
              {rows.map(r => (
                <tr key={r.id} className="border-t border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30">
                  <td className="px-4 py-2 font-medium text-slate-700 dark:text-slate-200">{r.id}</td>
                  <td className="px-4 py-2"><StatusBadge status={r.status} /></td>
                  <td className="px-4 py-2 tabular-nums text-slate-700 dark:text-slate-200">{r.agentCount ?? '-'}</td>
                  <td className="px-4 py-2 tabular-nums text-slate-700 dark:text-slate-200">{r.ageSeconds}</td>
                  <td className="px-4 py-2 text-slate-500 dark:text-slate-400 text-xs">{new Date(r.createdAt).toLocaleTimeString()}</td>
                  <td className="px-4 py-2 text-slate-500 dark:text-slate-400 text-xs">{r.updatedAt ? new Date(r.updatedAt).toLocaleTimeString() : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

