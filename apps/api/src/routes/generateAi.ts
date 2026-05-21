import type { FastifyInstance } from "fastify";
import { convertDsl } from "@breakdance-ai/private-engine";
import type { GenerateAiRequest, GenerateAiResponse } from "@breakdance-ai/shared";
import { generateDslWithAi, type AiProvider } from "../ai/generateDsl";

export async function generateAiRoute(app: FastifyInstance) {
  app.post<{ Body: GenerateAiRequest }>("/generate-ai", async (request, reply) => {
    const body = request.body || { stylingMode: "local_styles", prompt: "" };
    const prompt = body.prompt?.trim();

    if (!prompt) {
      const payload: GenerateAiResponse = {
        ok: false,
        pageJson: null,
        globalSettingsJson: null,
        preview: null,
        generatedDsl: null,
        ai: { provider: "fallback", model: "none", ms: 0 },
        validation: {
          ok: false,
          issues: [{ code: "ai.prompt_empty", message: "Prompt is required.", severity: "error" }]
        }
      };
      return reply.status(400).send(payload);
    }

    try {
      const ai = await generateDslWithAi(prompt);
      const converted = convertDsl({
        stylingMode: body.stylingMode || "local_styles",
        dsl: ai.dsl,
        existingGlobalSettingsJson: body.existingGlobalSettingsJson
      });

      const payload: GenerateAiResponse = {
        ...converted,
        generatedDsl: ai.dsl,
        ai
      };

      return reply.status(converted.ok ? 200 : 422).send(payload);
    } catch (error) {
      const payload: GenerateAiResponse = {
        ok: false,
        pageJson: null,
        globalSettingsJson: null,
        preview: null,
        generatedDsl: null,
        ai: { provider: ((process.env.AI_PROVIDER || process.env.LLM_PROVIDER || "openai") as AiProvider), model: process.env.AI_MODEL || process.env.LLM_MODEL || process.env.OPENAI_MODEL || "unknown", ms: 0 },
        validation: {
          ok: false,
          issues: [{ code: "ai.request_failed", message: error instanceof Error ? error.message : "AI generation failed.", severity: "error" }]
        }
      };
      return reply.status(502).send(payload);
    }
  });
}
