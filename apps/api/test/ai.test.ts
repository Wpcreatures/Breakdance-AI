import { strict as assert } from "node:assert";
import { generateDslWithAi } from "../src/ai/generateDsl";

const oldKey = process.env.OPENAI_API_KEY;
delete process.env.OPENAI_API_KEY;

const prompt = "Create a homepage for a dental clinic with appointment booking, friendly copy, blue green colors, and a hero section";
const result = await generateDslWithAi(prompt);

assert.equal(result.provider, "fallback");
assert.ok(result.dsl.includes("dental clinic"));
assert.ok(result.dsl.includes("Book a Consultation"));
assert.ok(!result.dsl.includes(prompt), "fallback should not paste the whole prompt into the DSL");
assert.ok(result.dsl.includes("sec hero"));
assert.ok(result.dsl.includes("cols ratio=55/45"));

if (oldKey) process.env.OPENAI_API_KEY = oldKey;
console.log("api AI tests passed");
