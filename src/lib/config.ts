// AntennaForge frontend runtime configuration helper
// Reads public runtime env (NEXT_PUBLIC_*) and provides typed fallbacks.
// Document any new variable additions in README (af-frontend section) and root .env.example.

export interface AfFrontendConfig {
  apiBaseUrl: string; // Base URL for backend REST services
  wsUrl?: string; // WebSocket (or SSE proxy) endpoint for event stream
  eventsProtocol: 'ws' | 'sse' | 'poll';
  pollIntervalMs: number;
  projectIdHeader: string; // Header used when scoping project-specific requests
  apiAuthToken?: string; // Optional static bearer token for bootstrap auth
  fusekiUrl: string; // Base Fuseki server URL (no trailing slash)
  fusekiDataset: string; // Dataset name (e.g., antennaforge)
}

const DEFAULTS: AfFrontendConfig = {
  apiBaseUrl: 'http://localhost:8050',
  wsUrl: undefined,
  eventsProtocol: 'poll',
  pollIntervalMs: 4000,
  projectIdHeader: 'x-af-project-id',
  apiAuthToken: undefined,
  fusekiUrl: 'http://localhost:3030',
  fusekiDataset: 'antennaforge',
};

function readEnv(name: string): string | undefined {
  if (typeof process === 'undefined') return undefined;
  return (process as any).env?.[name];
}

export function getConfig(overrides?: Partial<AfFrontendConfig>): AfFrontendConfig {
  const cfg: AfFrontendConfig = {
    apiBaseUrl: readEnv('NEXT_PUBLIC_AF_API_BASE_URL') || DEFAULTS.apiBaseUrl,
    wsUrl: readEnv('NEXT_PUBLIC_AF_WS_URL') || DEFAULTS.wsUrl,
    eventsProtocol: (readEnv('NEXT_PUBLIC_AF_EVENTS_PROTOCOL') as any) || DEFAULTS.eventsProtocol,
    pollIntervalMs: parseInt(readEnv('NEXT_PUBLIC_AF_POLL_INTERVAL_MS') || `${DEFAULTS.pollIntervalMs}`, 10),
    projectIdHeader: readEnv('NEXT_PUBLIC_AF_PROJECT_ID_HEADER') || DEFAULTS.projectIdHeader,
  apiAuthToken: readEnv('NEXT_PUBLIC_AF_API_TOKEN') || DEFAULTS.apiAuthToken,
  fusekiUrl: readEnv('NEXT_PUBLIC_AF_FUSEKI_URL') || DEFAULTS.fusekiUrl,
  fusekiDataset: readEnv('NEXT_PUBLIC_AF_FUSEKI_DATASET') || DEFAULTS.fusekiDataset,
  };
  return { ...cfg, ...overrides };
}

export const afConfig = getConfig();
