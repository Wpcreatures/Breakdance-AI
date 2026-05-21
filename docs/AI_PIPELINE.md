# AI Pipeline

AI is server-side only.

```txt
User prompt
-> apps/api /generate-ai
-> selected LLM provider or local fallback
-> compact DSL
-> packages/private-engine validation
-> Breakdance JSON
-> frontend preview/export
```

Rules:

- AI never returns Breakdance JSON directly.
- Browser never receives API keys or prompt internals beyond the generated DSL/output payload.
- The private engine remains the final source of truth and rejects invalid structure.
- Missing API keys use a deterministic fallback DSL for local development.

Provider environment:

```txt
AI_PROVIDER=openai | groq | openrouter
AI_API_KEY=...
AI_MODEL=...
AI_BASE_URL=...
```

OpenAI example:

```txt
AI_PROVIDER=openai
AI_API_KEY=sk-...
AI_MODEL=gpt-5-mini
```

Groq example:

```txt
AI_PROVIDER=groq
AI_API_KEY=gsk_...
AI_MODEL=llama-3.3-70b-versatile
AI_BASE_URL=https://api.groq.com/openai/v1
```

OpenRouter example:

```txt
AI_PROVIDER=openrouter
AI_API_KEY=sk-or-...
AI_MODEL=openrouter/free
AI_BASE_URL=https://openrouter.ai/api/v1
```

Legacy `OPENAI_API_KEY` and `OPENAI_MODEL` still work for OpenAI.
