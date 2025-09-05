import { NextResponse } from 'next/server';

// In-memory mock; in real deployment this will proxy to backend service.
// Generated at build/runtime; not stateful across hot reloads.
const MOCK_AGENTS = [
  {
    id: 'coordinator-1',
    name: 'CoordinatorAgent',
    kind: 'coordinator',
    status: 'ready',
    startedAt: new Date(Date.now() - 15_000).toISOString(),
    capabilities: ['project.create', 'project.thread.open', 'agent.monitor'],
  },
  {
    id: 'ontology-1',
    name: 'OntologyAgent',
    kind: 'ontology',
    status: 'starting',
    startedAt: new Date(Date.now() - 5_000).toISOString(),
    capabilities: ['ontology.load', 'ontology.validate'],
  },
];

export async function GET() {
  return NextResponse.json(MOCK_AGENTS);
}
