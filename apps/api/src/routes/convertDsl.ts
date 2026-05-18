import type { FastifyInstance } from "fastify";
import { convertDsl } from "@breakdance-ai/private-engine";
import type { ConvertDslRequest } from "@breakdance-ai/shared";

export async function convertDslRoute(app: FastifyInstance) {
  app.post<{ Body: ConvertDslRequest }>("/convert-dsl", async (request, reply) => {
    const startedAt = performance.now();
    const body = request.body || { stylingMode: "local_styles", dsl: "" };
    const result = convertDsl({
      stylingMode: body.stylingMode || "local_styles",
      dsl: body.dsl || "",
      existingGlobalSettingsJson: body.existingGlobalSettingsJson
    });

    const payload = {
      ...result,
      meta: {
        engineMs: Math.round(performance.now() - startedAt)
      }
    };

    return reply.status(result.ok ? 200 : 422).send(payload);
  });
}
