# Breakdance AI

Hybrid SaaS foundation for generating Breakdance-ready page JSON.

## Apps

- `apps/web`: Next.js frontend only. It renders the AI prompt, DSL editor, preview, copy, and download actions.
- `apps/api`: Node/Fastify backend. It owns AI generation, conversion endpoints, and imports the private engine.

## Packages

- `packages/private-engine`: server-only DSL parser, normalizer, Breakdance JSON generator, and validator.
- `packages/schema`: Breakdance schema definitions used by the private engine and AI prompt guardrails.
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

## AI Setup

Create `.env` values for the API process when using real OpenAI generation:

```txt
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-5-mini
```

If `OPENAI_API_KEY` is missing, `/generate-ai` uses a local fallback template so the UI and pipeline still work during development.

## API

- `POST /generate-ai`: user prompt -> compact DSL -> Breakdance JSON.
- `POST /convert-dsl`: manual compact DSL -> Breakdance JSON.

## MVP

AI/manual compact DSL -> Node API -> private engine -> pasteable Breakdance JSON. AI never generates Breakdance JSON directly.
