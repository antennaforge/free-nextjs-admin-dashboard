import { NextResponse } from 'next/server';
import { sparqlSelect } from '@/lib/fuseki';
import { afConfig } from '@/lib/config';

// Query agents from Fuseki knowledge graph using ontology terms
// Maps agent:hasName, agent:hasStatus, rdfs:label and class type to UI AgentSummary shape.

const PREFIXES = `PREFIX agent: <http://www.antennaforge.io/ontology/agent#>\nPREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>`;

const AGENTS_QUERY = `${PREFIXES}\nSELECT ?agent ?name ?status ?classLabel ?registered WHERE {\n  ?agent a ?cls ; agent:hasName ?name ; agent:hasStatus ?status .\n  OPTIONAL { ?agent agent:registeredAt ?registered }\n  OPTIONAL { ?cls rdfs:label ?classLabel }\n  FILTER(STRSTARTS(STR(?cls), "http://www.antennaforge.io/ontology/agent#"))\n}`;

export async function GET() {
  try {
    const data = await sparqlSelect(AGENTS_QUERY);
    const agents = data.results.bindings.map(b => {
      const uri = b.agent.value;
      const kind = (b.classLabel?.value || uri.split('#').pop() || '').replace(/Agent$/,'').toLowerCase();
      return {
        id: uri,
        name: b.name.value,
        kind: kind || 'agent',
        status: (b.status?.value || 'unknown') as any,
  startedAt: b.registered?.value,
      };
    });
    return NextResponse.json(agents);
  } catch (e: any) {
    const dev = process.env.NODE_ENV !== 'production';
    const payload: any = { error: dev ? e?.message : 'SPARQL query failed' };
    if (dev) {
      payload.stack = e?.stack;
      payload.query = AGENTS_QUERY;
      payload.fuseki = `${afConfig.fusekiUrl}/${afConfig.fusekiDataset}`;
    }
    return NextResponse.json(payload, { status: 500 });
  }
}
