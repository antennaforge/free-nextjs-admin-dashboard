import { NextResponse } from 'next/server';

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

export async function GET() {
  return NextResponse.json(MOCK_PROJECTS);
}
