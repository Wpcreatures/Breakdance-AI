import { strict as assert } from "node:assert";
import { generateDslWithAi } from "../src/ai/generateDsl";

const oldEnv = {
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  AI_API_KEY: process.env.AI_API_KEY,
  AI_PROVIDER: process.env.AI_PROVIDER,
  AI_MODEL: process.env.AI_MODEL,
  AI_BASE_URL: process.env.AI_BASE_URL
};

delete process.env.OPENAI_API_KEY;
delete process.env.AI_API_KEY;
delete process.env.AI_PROVIDER;
delete process.env.AI_MODEL;
delete process.env.AI_BASE_URL;

const prompt = "Create a homepage for a dental clinic with appointment booking, friendly copy, blue green colors, and a hero section";
const result = await generateDslWithAi(prompt);

assert.equal(result.provider, "fallback");
assert.ok(result.dsl.includes("dental clinic"));
assert.ok(result.dsl.includes("Book a Consultation"));
assert.ok(!result.dsl.includes(prompt), "fallback should not paste the whole prompt into the DSL");
assert.ok(result.dsl.includes("sec hero"));
assert.ok(result.dsl.includes("cols ratio=55/45"));

process.env.AI_PROVIDER = "groq";
process.env.AI_MODEL = "test-model";
const fallbackWithoutGroqKey = await generateDslWithAi("Create a SaaS hero");
assert.equal(fallbackWithoutGroqKey.provider, "fallback");

for (const [key, value] of Object.entries(oldEnv)) {
  if (value === undefined) delete process.env[key];
  else process.env[key] = value;
}

console.log("api AI tests passed");
