import "./env";
import Fastify from "fastify";
import cors from "@fastify/cors";
import { convertDslRoute } from "./routes/convertDsl";
import { generateAiRoute } from "./routes/generateAi";

const port = Number(process.env.API_PORT || 4100);
const host = process.env.API_HOST || "127.0.0.1";
const webOrigin = process.env.WEB_ORIGIN || "http://localhost:3000";

const app = Fastify({ logger: true });

await app.register(cors, {
  origin: [webOrigin, "http://127.0.0.1:3000"],
  methods: ["GET", "POST", "OPTIONS"]
});

app.get("/health", async () => ({ ok: true, service: "breakdance-ai-api", aiConfigured: Boolean(process.env.AI_API_KEY || process.env.OPENAI_API_KEY), aiProvider: process.env.AI_PROVIDER || "openai" }));
await app.register(convertDslRoute);
await app.register(generateAiRoute);

try {
  await app.listen({ port, host });
  app.log.info(`API ready at http://${host}:${port}`);
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
