import { afConfig } from './config';

export interface SparqlBinding { [k: string]: { type: string; value: string } }
export interface SparqlSelectResult { head: { vars: string[] }; results: { bindings: SparqlBinding[] } }

export async function sparqlSelect(query: string, signal?: AbortSignal): Promise<SparqlSelectResult> {
  const endpoint = `${afConfig.fusekiUrl}/${afConfig.fusekiDataset}/query`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/sparql-query',
      'accept': 'application/sparql-results+json'
    },
    body: query,
    signal,
  });
  if (!res.ok) {
    const t = await res.text().catch(()=> '');
    throw new Error(`SPARQL ${res.status} ${res.statusText}: ${t}`);
  }
  return res.json();
}
