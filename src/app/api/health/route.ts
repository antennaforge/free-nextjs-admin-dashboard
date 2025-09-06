import { NextResponse } from 'next/server';

// Live health aggregation proxy (no internal mock data).
// Gathers health from running docker services directly (health-proxy + individual HTTP endpoints)
// Environment variable overrides are supported; falls back to common defaults used in docker-compose.

interface RawHealthProxy { [k: string]: { ok: boolean; error?: string | null } }

function envInt(name: string, def: number): number {
  const v = process.env[name];
  if (!v) return def;
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : def;
}

// Resolve ports (docker compose exports these to host per documentation)
const PORTS = {
  HEALTH_PROXY: envInt('HEALTH_PROXY_PORT', 18080), // host mapped port 18080:8080
  FUSEKI: envInt('FUSEKI_PORT', 3030),
  MOWL_BACKEND: envInt('MOWL_BACKEND_PORT', 8003), // host -> container 8000
  CHROMADB: envInt('CHROMADB_PORT', 8000),
  OLLAMA_WRAPPER: envInt('OLLAMA_WRAPPER_PORT', 11435), // wrapper (distinct from 11434 core)
  NEC_SOLVER: envInt('NEC_SOLVER_PORT', 8787),
};

async function fetchText(url: string, timeoutMs = 2500): Promise<{ ok: boolean; body?: string; status?: number; error?: string }> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    const body = await res.text().catch(() => '');
    return { ok: res.ok, body, status: res.status };
  } catch (e: any) {
    return { ok: false, error: e?.message || String(e) };
  } finally {
    clearTimeout(t);
  }
}

async function fetchJson<T = any>(url: string, timeoutMs = 2500): Promise<{ ok: boolean; json?: T; status?: number; error?: string }> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    const text = await res.text().catch(() => '');
    if (!res.ok) return { ok: false, status: res.status, error: text };
    try {
      const json = JSON.parse(text) as T;
      return { ok: true, json, status: res.status };
    } catch (e: any) {
      return { ok: false, status: res.status, error: 'Invalid JSON' };
    }
  } catch (e: any) {
    return { ok: false, error: e?.message || String(e) };
  } finally {
    clearTimeout(t);
  }
}

export async function GET() {
  // Define endpoint targets
  const targets = {
    healthProxy: `http://localhost:${PORTS.HEALTH_PROXY}/health/all`,
    mowlBackend: `http://localhost:${PORTS.MOWL_BACKEND}/health`,
    fuseki: `http://localhost:${PORTS.FUSEKI}/$/ping`,
    chromadb: `http://localhost:${PORTS.CHROMADB}/api/v2/heartbeat`,
    ollama: `http://localhost:${PORTS.OLLAMA_WRAPPER}/health`,
    necSolver: `http://localhost:${PORTS.NEC_SOLVER}/healthz`,
  } as const;

  const [hp, mowl, fuseki, chroma, ollama, nec] = await Promise.all([
    fetchJson<RawHealthProxy>(targets.healthProxy),
    fetchJson(targets.mowlBackend),
    fetchText(targets.fuseki),
    fetchJson(targets.chromadb),
    fetchJson(targets.ollama),
    fetchJson(targets.necSolver).then(r => (r.json ? r : fetchText(targets.necSolver))),
  ]);

  // Map statuses
  const out: Record<string, string | undefined> = {};

  // health-proxy provides redis/postgres/kafka
  if (hp.ok && hp.json) {
    for (const [k, v] of Object.entries(hp.json)) {
      const entry: any = v;
      if (k === 'kafka') {
        // Treat tcp_ok true as sufficient for basic health even if admin client fails
        if (entry?.ok) out[k] = 'ok';
        else if (entry?.detail?.tcp_ok) out[k] = 'ok';
        else out[k] = 'error';
      } else {
        out[k] = entry?.ok ? 'ok' : 'error';
      }
    }
  } else {
    out['healthProxy'] = 'error';
  }

  out['mowlBackend'] = mowl.ok ? 'ok' : 'error';
  // Consider any HTTP 200 from Fuseki ping endpoint as healthy even if body differs
  out['fuseki'] = fuseki.ok ? 'ok' : 'error';
  out['chromadb'] = chroma.ok ? 'ok' : 'error';
  out['ollama'] = ollama.ok ? 'ok' : 'error';
  out['necSolver'] = (('json' in nec && (nec as any).ok) || (nec as any).ok) ? 'ok' : (nec.ok ? 'ok' : 'error');

  return NextResponse.json({ ...out, timestamp: new Date().toISOString() });
}
