# Architecture Notes

The product uses a hybrid model:

```txt
Browser / Next.js UI
-> Node/Fastify API
-> private DSL engine
-> Breakdance JSON + validation + preview payload
```

## Boundary Rules

- `apps/web` must not import `@breakdance-ai/private-engine`.
- `apps/api` is the only runtime app that imports the private engine.
- `packages/shared` contains safe DTOs only.
- AI will be added behind the Node API, and AI will produce compact DSL rather than Breakdance JSON directly.

## Current Pipeline

```txt
Compact DSL
-> indentation parser
-> normalized DSL tree
-> Breakdance JSON generator
-> validator
-> API response
-> frontend JSON output + preview approximation
```

## Why Hybrid

Next.js stays focused on UI and SaaS screens. The Node API can later scale separately, run queues, keep AI keys private, enforce usage limits, and protect the generator logic.
