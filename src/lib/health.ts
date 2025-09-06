import { apiFetch } from './http';

// Map of service/component -> status string (e.g., 'ok' | 'error' | 'unknown').
// Provided by live aggregation proxy in /api/health.
export interface SystemHealthMap { [k: string]: string }

export async function fetchHealth(): Promise<SystemHealthMap> {
  return apiFetch('/api/health');
}
