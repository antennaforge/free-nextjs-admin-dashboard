// Lightweight HTTP wrapper with abort & JSON handling.
import { afConfig } from './config';

export interface RequestOptions extends RequestInit {
  projectId?: string;
  signal?: AbortSignal;
}

export async function apiFetch<T = unknown>(path: string, opts: RequestOptions = {}): Promise<T> {
  const controller = !opts.signal ? new AbortController() : undefined;
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    ...(opts.headers as Record<string, string> || {}),
  };
  if (opts.projectId) {
    headers[afConfig.projectIdHeader] = opts.projectId;
  }
  if (afConfig.apiAuthToken && !headers['Authorization'] && !headers['authorization']) {
    headers['Authorization'] = `Bearer ${afConfig.apiAuthToken}`;
  }
  const res = await fetch(`${afConfig.apiBaseUrl}${path}`, {
    ...opts,
    headers,
    signal: opts.signal || controller?.signal,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status} ${res.statusText} for ${path}: ${text}`);
  }
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    return res.json() as Promise<T>;
  }
  // @ts-expect-error allow returning string if not JSON
  return res.text();
}
