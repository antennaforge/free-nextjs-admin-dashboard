// Event stream abstraction (WebSocket / SSE / polling fallback)
import { afConfig } from './config';
import { apiFetch } from './http';

export type AfEvent = {
  event: string;
  timestamp: string;
  agent?: string;
  project_id?: string;
  topic?: string;
  payload?: any; // eslint-disable-line @typescript-eslint/no-explicit-any
};

export interface EventStreamOptions {
  onEvent: (e: AfEvent) => void;
  onStatus?: (status: 'connecting' | 'open' | 'closed' | 'error') => void;
  projectId?: string; // if provided, will attempt scoped events
}

export interface EventStreamHandle {
  close: () => void;
}

// Polling fallback implementation
function startPolling(opts: EventStreamOptions): EventStreamHandle {
  let cancelled = false;
  let timer: any;
  let cursor: string | undefined;
  const interval = afConfig.pollIntervalMs;

  async function tick() {
    if (cancelled) return;
    try {
      const q = cursor ? `?after=${encodeURIComponent(cursor)}` : '';
      const scope = opts.projectId ? `/projects/${opts.projectId}` : '';
      const data = await apiFetch<AfEvent[]>(`/events${scope}${q}`);
      if (Array.isArray(data) && data.length) {
        data.forEach(ev => {
          opts.onEvent(ev);
          if (!cursor || ev.timestamp > cursor) cursor = ev.timestamp;
        });
      }
    } catch (err) {
      opts.onStatus?.('error');
    } finally {
      timer = setTimeout(tick, interval);
    }
  }
  opts.onStatus?.('connecting');
  tick();
  return {
    close: () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      opts.onStatus?.('closed');
    },
  };
}

export function openEventStream(opts: EventStreamOptions): EventStreamHandle {
  const protocol = afConfig.eventsProtocol;
  if (protocol === 'ws' && afConfig.wsUrl) {
    try {
      const scope = opts.projectId ? `?project_id=${encodeURIComponent(opts.projectId)}` : '';
      const ws = new WebSocket(`${afConfig.wsUrl.replace(/\/$/, '')}/events${scope}`);
      opts.onStatus?.('connecting');
      ws.onopen = () => opts.onStatus?.('open');
      ws.onmessage = (msg) => {
        try {
          const ev: AfEvent = JSON.parse(msg.data);
          opts.onEvent(ev);
        } catch { /* ignore */ }
      };
      ws.onerror = () => opts.onStatus?.('error');
      ws.onclose = () => opts.onStatus?.('closed');
      return { close: () => ws.close() };
    } catch {
      return startPolling(opts);
    }
  }
  if (protocol === 'sse' && afConfig.wsUrl) {
    try {
      const scope = opts.projectId ? `?project_id=${encodeURIComponent(opts.projectId)}` : '';
      const es = new EventSource(`${afConfig.wsUrl.replace(/\/$/, '')}/events${scope}`);
      opts.onStatus?.('connecting');
      es.onopen = () => opts.onStatus?.('open');
      es.onmessage = (msg) => {
        try {
          const ev: AfEvent = JSON.parse(msg.data);
          opts.onEvent(ev);
        } catch { /* ignore */ }
      };
      es.onerror = () => opts.onStatus?.('error');
      return { close: () => { es.close(); opts.onStatus?.('closed'); } };
    } catch {
      return startPolling(opts);
    }
  }
  return startPolling(opts);
}
