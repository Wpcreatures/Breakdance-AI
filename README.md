# Breakdance AI

Hybrid SaaS foundation for generating Breakdance-ready page JSON.

## Apps

- `apps/web`: Next.js frontend only. It renders the generator UI, preview, copy, and download actions.
- `apps/api`: Node/Fastify backend. It owns conversion endpoints and imports the private engine.

## Packages

- `packages/private-engine`: server-only DSL parser, normalizer, Breakdance JSON generator, and validator.
- `packages/schema`: Breakdance schema definitions used by the private engine.
- `packages/shared`: public-safe request/response DTOs shared by web and API.

## Local Dev

```powershell
cd M:\Breakdance-ai
pnpm install
pnpm dev
```

- Web: `http://localhost:3000`
- API: `http://localhost:4100`
- Health: `http://localhost:4100/health`

The frontend calls `NEXT_PUBLIC_API_URL` when set, otherwise `http://localhost:4100`.

## MVP

Manual compact DSL -> Node API -> private engine -> pasteable Breakdance JSON. AI comes after the deterministic engine is stable.
