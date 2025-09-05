// Convenience agent & project fetch helpers
import { apiFetch } from './http';
import type { AgentSummary, ProjectSummary } from '../types/agent';

export async function listAgents(): Promise<AgentSummary[]> {
  // During mock phase use internal Next.js API route. Backend integration will keep same path.
  return apiFetch('/api/agents');
}

export async function listProjects(): Promise<ProjectSummary[]> {
  return apiFetch('/api/projects');
}

export async function getProject(id: string): Promise<ProjectSummary> {
  return apiFetch(`/api/projects/${encodeURIComponent(id)}`);
}
