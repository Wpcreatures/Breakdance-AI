# AI Pipeline

AI is server-side only.

```txt
User prompt
-> apps/api /generate-ai
-> OpenAI Responses API or local fallback
-> compact DSL
-> packages/private-engine validation
-> Breakdance JSON
-> frontend preview/export
```

Rules:

- AI never returns Breakdance JSON directly.
- Browser never receives API keys or prompt internals beyond the generated DSL/output payload.
- The private engine remains the final source of truth and rejects invalid structure.
- Missing `OPENAI_API_KEY` uses a deterministic fallback DSL for local development.

Environment:

```txt
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-5-mini
```
