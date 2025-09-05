# AntennaForge Frontend (TailAdmin-Based)

This directory hosts the AntennaForge web frontend, adapted from the open‑source **TailAdmin Next.js** template. We retain TailAdmin's powerful UI foundation (layout, theming, components, dark mode) and layer on AntennaForge agent/project observability, messaging event streams, and pluggable portal widgets.

![TailAdmin Base Preview](./banner.png)

## Purpose

Provide an operator & research dashboard for:

- Live agent lifecycle (birth / death / health / telemetry)
- Project lifecycle & per‑project threads (Kafka/in‑memory broker topics)
- Ontology & knowledge graph insights (future panels)
- Vector retrieval diagnostics & context pipeline metrics (future)
- Portal widgets (drag/resizable) driven by JSON Schemas

## Stack

- Next.js 15.x (App Router, React Server Components)
- React 19 + TypeScript
- Tailwind CSS v4 (design tokens & utility classes)
- Lightweight typed API layer (`src/lib/*`)

## Added AntennaForge Frontend Modules

| File | Purpose |
|------|---------|
| `src/lib/config.ts` | Runtime config from `NEXT_PUBLIC_*` vars |
| `src/lib/http.ts` | Minimal fetch wrapper w/ project scoping header |
| `src/lib/events.ts` | Unified event stream (WS / SSE / polling fallback) |
| `src/lib/agents.ts` | Convenience fetch helpers (agents & projects) |
| `src/types/agent.ts` | Shared types surfaced in UI components |
| `.env.example` | Example environment variables for local dev |

## Environment Variables

Copy `.env.example` → `.env.local` and adjust as needed:

```
NEXT_PUBLIC_AF_API_BASE_URL=http://localhost:8050
NEXT_PUBLIC_AF_WS_URL=http://localhost:8050
NEXT_PUBLIC_AF_EVENTS_PROTOCOL=poll   # ws | sse | poll
NEXT_PUBLIC_AF_POLL_INTERVAL_MS=4000  # polling interval ms when using poll fallback
NEXT_PUBLIC_AF_PROJECT_ID_HEADER=x-af-project-id
NEXT_PUBLIC_AF_API_TOKEN=dev-local-token
```

Transport Resolution:
1. If `NEXT_PUBLIC_AF_EVENTS_PROTOCOL=ws` and `NEXT_PUBLIC_AF_WS_URL` reachable → WebSocket
2. Else if `sse` → EventSource
3. Else fallback → polling `GET /events?after=<timestamp>` (optional `project_id` scoping)

## Quick Start

```bash
cd submodules/af-frontend
npm install
npm run dev   # always binds to http://localhost:3000
```

Production build (also fixed to port 3000):

```bash
npm run build
npm start     # serves on http://localhost:3000
```

Then visit `http://localhost:3000`.

If the backend isn’t running yet, list pages will render placeholder / empty states; events fallback will silently retry.

### Variable Reference

| Variable | Purpose | Default |
|----------|---------|---------|
| `NEXT_PUBLIC_AF_API_BASE_URL` | Base REST API origin | `http://localhost:8050` |
| `NEXT_PUBLIC_AF_WS_URL` | WS/SSE base (if separate) | unset |
| `NEXT_PUBLIC_AF_EVENTS_PROTOCOL` | Preferred events transport (`ws`/`sse`/`poll`) | `poll` |
| `NEXT_PUBLIC_AF_POLL_INTERVAL_MS` | Polling interval (ms) when using `poll` | `4000` |
| `NEXT_PUBLIC_AF_PROJECT_ID_HEADER` | Custom project scoping header | `x-af-project-id` |
| `NEXT_PUBLIC_AF_API_TOKEN` | Optional static bearer token (bootstrap auth) | unset |

### Bootstrap Auth

For initial development a simple static bearer token can be provided via `NEXT_PUBLIC_AF_API_TOKEN`. The HTTP wrapper auto-injects `Authorization: Bearer <token>` if set. Replace this with real auth (OIDC / JWT exchange) before exposing publicly.

## Backend Endpoint Assumptions

The frontend expects (progressively introduced):

- `GET /agents` → `[AgentSummary]`
- `GET /projects` → `[ProjectSummary]`
- `GET /projects/{id}` → `ProjectSummary`
- `GET /events?after=ISO_TIMESTAMP` → `[EventEnvelope]`
- Optional: `GET /events/projects/{project_id}?after=...` or unified `?project_id=` param
- WebSocket/SSE: `/events` (query param `project_id` for scoping)

During early development you can mock these via a lightweight proxy or Next.js route handlers (not yet added) until the Python services expose them.

## Roadmap (Frontend)

- Agents Dashboard page consuming `listAgents()` + live event badges
- Projects view with per‑project activity stream
- Unified event console (filter by topic, agent, project)
- Portal widget framework (schema‑validated registration)
- Vector retrieval diagnostics widget (Chroma + context pipeline)
- Ontology graph summary panel

## Contributing

1. Keep new API helper modules small & composable.
2. Prefer server components for data fetch when SSR benefits apply; otherwise use client hooks.
3. Avoid coupling UI components directly to fetch implementations—inject via thin hooks or props.
4. Document any new runtime config keys in this README and root `TODO.md` if they need cross‑repo alignment.

## License & Attribution

Original template: **TailAdmin Next.js Free Version** (MIT). See `LICENSE`.

Additions & adaptations (AntennaForge) also MIT unless otherwise noted.

Retain attribution in derivative works and keep this section intact.

## Support / Acknowledgements

If TailAdmin helped accelerate development, consider starring their repository.

For AntennaForge-specific issues, open a ticket in the main repository with label `frontend`.

---

Changelog (AntennaForge layer):

- 2025-09-05: Added initial API/config/events scaffold.

Refer to upstream TailAdmin changelog for base template updates.
