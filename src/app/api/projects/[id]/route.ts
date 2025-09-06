import { NextResponse } from 'next/server';
import { sparqlSelect } from '@/lib/fuseki';
import { afConfig } from '@/lib/config';

const PREFIXES = `PREFIX agent: <http://www.antennaforge.io/ontology/agent#>\nPREFIX xsd: <http://www.w3.org/2001/XMLSchema#>`;

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const pid = params.id;
  const QUERY = `${PREFIXES}\nSELECT ?proj ?pid ?status ?created (COUNT(?agent) AS ?agentCount) WHERE {\n  ?proj a agent:OptimizationProject ; agent:hasProjectId ?pid .\n  FILTER(?pid = "${pid}")\n  OPTIONAL { ?proj agent:projectStatus ?status }\n  OPTIONAL { ?proj agent:createdAt ?created }\n  OPTIONAL { ?agent agent:belongsToProject ?proj }\n} GROUP BY ?proj ?pid ?status ?created`;
  try {
    const data = await sparqlSelect(QUERY);
    if (!data.results.bindings.length) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    const b = data.results.bindings[0];
    return NextResponse.json({
      id: b.pid?.value || b.proj.value,
      status: (b.status?.value || 'created') as any,
      createdAt: b.created?.value || new Date().toISOString(),
      agentCount: b.agentCount ? parseInt(b.agentCount.value, 10) : undefined,
    });
  } catch (e: any) {
    const dev = process.env.NODE_ENV !== 'production';
    const payload: any = { error: dev ? e?.message : 'SPARQL query failed' };
    if (dev) {
      payload.stack = e?.stack;
      payload.query = QUERY;
      payload.fuseki = `${afConfig.fusekiUrl}/${afConfig.fusekiDataset}`;
    }
    return NextResponse.json(payload, { status: 500 });
  }
}
