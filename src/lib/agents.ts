// Convenience agent & project fetch helpers
import { apiFetch } from './http';
import { afConfig } from './config';
import type { AgentSummary, ProjectSummary } from '../types/agent';

async function tryReal<T>(path: string): Promise<T | null> {
  try {
    return await apiFetch<T>(path);
  } catch (e) {
    return null;
  }
}

// Planned real endpoints (replace when backend exposes canonical routes)
// Attempt real first (e.g., /agents) then fallback to internal mock (/api/agents)
export async function listAgents(): Promise<AgentSummary[]> {
  const real = await tryReal<AgentSummary[]>('/agents');
  if (real) return real;
  return apiFetch('/api/agents');
}

export async function listProjects(): Promise<ProjectSummary[]> {
  const real = await tryReal<ProjectSummary[]>('/projects');
  if (real) return real;
  return apiFetch('/api/projects');
}

export async function getProject(id: string): Promise<ProjectSummary> {
  const encoded = encodeURIComponent(id);
  const real = await tryReal<ProjectSummary>(`/projects/${encoded}`);
  if (real) return real;
  return apiFetch(`/api/projects/${encoded}`);
}
