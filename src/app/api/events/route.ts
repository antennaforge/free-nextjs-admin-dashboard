import { NextResponse } from 'next/server';

// Very lightweight mock event stream via polling endpoint.
// Real implementation will integrate with Kafka adapter or in-memory broker gateway.

interface MockEvent {
  id: string;
  type: string;
  topic: string;
  at: string;
  payload: Record<string, unknown>;
}

let counter = 0;

function generateEvents(): MockEvent[] {
  const now = Date.now();
  return [
    {
      id: `evt-${counter++}`,
      type: 'agent.status',
      topic: 'agents.lifecycle',
      at: new Date(now).toISOString(),
      payload: { agent: 'coordinator-1', status: 'ready' },
    },
    {
      id: `evt-${counter++}`,
      type: 'project.thread.opened',
      topic: 'project.proj-alpha',
      at: new Date(now).toISOString(),
      payload: { project: 'proj-alpha', thread: 'default' },
    },
  ];
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  // future: filter by after / project_id
  const events = generateEvents();
  return NextResponse.json(events);
}
