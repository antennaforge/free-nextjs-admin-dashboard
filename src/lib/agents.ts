// Convenience agent & project fetch helpers
import { apiFetch } from './http';
import type { AgentSummary, ProjectSummary } from '../types/agent';

export async function listAgents(): Promise<AgentSummary[]> {
  return apiFetch('/agents');
}

export async function listProjects(): Promise<ProjectSummary[]> {
  return apiFetch('/projects');
}

export async function getProject(id: string): Promise<ProjectSummary> {
  return apiFetch(`/projects/${encodeURIComponent(id)}`);
}
