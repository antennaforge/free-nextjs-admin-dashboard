// Shared types for agent & project data displayed in dashboard
export interface AgentSummary {
  id: string;
  name: string;
  kind: string;
  status: 'starting' | 'ready' | 'error' | 'stopped';
  startedAt?: string;
  stoppedAt?: string;
  capabilities?: string[];
}

export interface ProjectSummary {
  id: string;
  status: 'created' | 'active' | 'completed' | 'failed';
  createdAt: string;
  updatedAt?: string;
  agentCount?: number;
}
