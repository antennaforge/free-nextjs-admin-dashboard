import { NextResponse } from 'next/server';
import { sparqlSelect } from '@/lib/fuseki';
import { afConfig } from '@/lib/config';

const PREFIXES = `PREFIX agent: <http://www.antennaforge.io/ontology/agent#>\nPREFIX xsd: <http://www.w3.org/2001/XMLSchema#>`;
const PROJECTS_QUERY = `${PREFIXES}\nSELECT ?proj ?pid ?status ?created (COUNT(?agent) AS ?agentCount) WHERE {\n  ?proj a agent:OptimizationProject ; agent:hasProjectId ?pid .\n  OPTIONAL { ?proj agent:projectStatus ?status }\n  OPTIONAL { ?proj agent:createdAt ?created }\n  OPTIONAL { ?agent agent:belongsToProject ?proj }\n} GROUP BY ?proj ?pid ?status ?created`;

export async function GET() {
  try {
    const data = await sparqlSelect(PROJECTS_QUERY);
    const projects = data.results.bindings.map(b => ({
      id: b.pid?.value || b.proj.value,
      status: (b.status?.value || 'created') as any,
      createdAt: b.created?.value || new Date().toISOString(),
      agentCount: b.agentCount ? parseInt(b.agentCount.value, 10) : undefined,
    }));
    return NextResponse.json(projects);
  } catch (e: any) {
    const dev = process.env.NODE_ENV !== 'production';
    const payload: any = { error: dev ? e?.message : 'SPARQL query failed' };
    if (dev) {
      payload.stack = e?.stack;
      payload.query = PROJECTS_QUERY;
      payload.fuseki = `${afConfig.fusekiUrl}/${afConfig.fusekiDataset}`;
    }
    return NextResponse.json(payload, { status: 500 });
  }
}
