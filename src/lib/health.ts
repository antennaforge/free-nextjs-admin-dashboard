import { apiFetch } from './http';

export interface SystemHealthMap { [k: string]: string }

export async function fetchHealth(): Promise<SystemHealthMap> {
  return apiFetch('/api/health');
}
