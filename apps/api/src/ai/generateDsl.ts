import { buildDslInstructions } from "./dslPrompt";

export type AiDslResult = {
  dsl: string;
  provider: "openai" | "fallback";
  model: string;
  ms: number;
};

type OpenAiTextContent = { type?: string; text?: string };
type OpenAiOutputItem = { type?: string; content?: OpenAiTextContent[] };
type OpenAiResponseBody = { output_text?: string; output?: OpenAiOutputItem[]; error?: { message?: string } };

function cleanDsl(text: string) {
  return text
    .replace(/^```(?:dsl)?/i, "")
    .replace(/```$/i, "")
    .trim();
}

function textFromResponse(body: OpenAiResponseBody) {
  if (typeof body.output_text === "string") return body.output_text;
  const parts: string[] = [];
  for (const item of body.output || []) {
    for (const content of item.content || []) {
      if (typeof content.text === "string") parts.push(content.text);
    }
  }
  return parts.join("\n");
}

function fallbackDsl(prompt: string) {
  const cleanPrompt = prompt.trim() || "modern SaaS homepage";
  const title = cleanPrompt.length > 72 ? `${cleanPrompt.slice(0, 69)}...` : cleanPrompt;
  return `sec hero bg=grad(135,#0f172a,#2563eb) py=104px py@pp=56px px=24px
  cols ratio=55/45 gap=56px stack=tp align=center
    col
      badge "AI Generated" bg=#dbeafe color=#1d4ed8 radius=999px
      h h1 "${title.replace(/"/g, "'")}" size=64px size@pp=38px color=#fff weight=800 lh=1.02em
      p "A polished Breakdance page draft generated from your prompt." size=18px color=#dbeafe lh=1.7em
      btn primary "Start Building" -> "#start" bg=#ffffff color=#0f172a radius=999px
    col
      img placeholder:dashboard alt="Generated layout preview" radius=28px shadow=xl`;
}

export async function generateDslWithAi(prompt: string): Promise<AiDslResult> {
  const startedAt = performance.now();
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL || "gpt-5-mini";

  if (!apiKey) {
    return { dsl: fallbackDsl(prompt), provider: "fallback", model: "local-template", ms: Math.round(performance.now() - startedAt) };
  }

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      instructions: buildDslInstructions(),
      input: `User request:\n${prompt}`,
      max_output_tokens: 1200
    })
  });

  const body = await response.json() as OpenAiResponseBody;
  if (!response.ok) {
    throw new Error(body.error?.message || `OpenAI request failed with status ${response.status}`);
  }

  const dsl = cleanDsl(textFromResponse(body));
  if (!dsl) throw new Error("AI returned an empty DSL response.");
  return { dsl, provider: "openai", model, ms: Math.round(performance.now() - startedAt) };
}
