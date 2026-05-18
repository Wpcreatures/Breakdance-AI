import Fastify from "fastify";
import cors from "@fastify/cors";
import { convertDslRoute } from "./routes/convertDsl";

const port = Number(process.env.API_PORT || 4000);
const host = process.env.API_HOST || "127.0.0.1";
const webOrigin = process.env.WEB_ORIGIN || "http://localhost:3000";

const app = Fastify({ logger: true });

await app.register(cors, {
  origin: [webOrigin, "http://127.0.0.1:3000"],
  methods: ["GET", "POST", "OPTIONS"]
});

app.get("/health", async () => ({ ok: true, service: "breakdance-ai-api" }));
await app.register(convertDslRoute);

try {
  await app.listen({ port, host });
  app.log.info(`API ready at http://${host}:${port}`);
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
