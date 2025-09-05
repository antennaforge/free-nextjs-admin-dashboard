import { NextResponse } from 'next/server';

// Simple reuse of parent mock; in real backend this would query datastore.
const MOCK_PROJECTS = [
  {
    id: 'proj-alpha',
    status: 'active',
    createdAt: new Date(Date.now() - 60_000).toISOString(),
    updatedAt: new Date().toISOString(),
    agentCount: 2,
  },
  {
    id: 'proj-beta',
    status: 'created',
    createdAt: new Date(Date.now() - 30_000).toISOString(),
    updatedAt: new Date().toISOString(),
    agentCount: 0,
  },
];

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const found = MOCK_PROJECTS.find(p => p.id === params.id);
  if (!found) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  return NextResponse.json(found);
}
