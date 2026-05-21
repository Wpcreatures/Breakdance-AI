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

type PromptIntent = {
  industry: string;
  pageType: string;
  title: string;
  body: string;
  cta: string;
  visual: string;
  colors: [string, string];
};

const industryPatterns: Array<{ pattern: RegExp; industry: string; noun: string; visual: string; colors: [string, string] }> = [
  { pattern: /dent|clinic|doctor|medical|health/i, industry: "dental clinic", noun: "patients", visual: "Treatment room preview", colors: ["#0f766e", "#67e8f9"] },
  { pattern: /law|attorney|legal|solicitor/i, industry: "law firm", noun: "clients", visual: "Legal consultation preview", colors: ["#111827", "#b45309"] },
  { pattern: /real\s*estate|property|realtor|home/i, industry: "real estate brand", noun: "buyers", visual: "Property listing preview", colors: ["#172554", "#38bdf8"] },
  { pattern: /restaurant|food|cafe|coffee|bakery/i, industry: "restaurant", noun: "guests", visual: "Signature menu preview", colors: ["#431407", "#f97316"] },
  { pattern: /gym|fitness|coach|training/i, industry: "fitness brand", noun: "members", visual: "Training program preview", colors: ["#18181b", "#a3e635"] },
  { pattern: /agency|marketing|creative|studio/i, industry: "creative agency", noun: "brands", visual: "Campaign dashboard preview", colors: ["#0f172a", "#8b5cf6"] },
  { pattern: /saas|software|app|dashboard|startup/i, industry: "SaaS platform", noun: "teams", visual: "Product dashboard preview", colors: ["#0f172a", "#2563eb"] },
  { pattern: /roof|construction|contractor|plumb|repair/i, industry: "home service company", noun: "homeowners", visual: "Project estimate preview", colors: ["#1c1917", "#f59e0b"] },
  { pattern: /course|education|school|learn|academy/i, industry: "online academy", noun: "students", visual: "Learning dashboard preview", colors: ["#312e81", "#22d3ee"] },
  { pattern: /portfolio|personal|resume|designer|developer/i, industry: "personal portfolio", noun: "visitors", visual: "Portfolio showcase preview", colors: ["#111827", "#ec4899"] }
];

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

function extractQuotedText(prompt: string) {
  const match = prompt.match(/["“]([^"”]{8,90})["”]/);
  return match?.[1]?.trim();
}

function detectIntent(prompt: string): PromptIntent {
  const found = industryPatterns.find(item => item.pattern.test(prompt));
  const industry = found?.industry || "modern business";
  const noun = found?.noun || "customers";
  const pageType = /landing|home|homepage/i.test(prompt) ? "homepage" : /hero/i.test(prompt) ? "hero section" : "page";
  const quoted = extractQuotedText(prompt);
  const title = quoted || (pageType === "hero section"
    ? `Build trust faster with a polished ${industry} hero`
    : `A sharper ${industry} website starts here`);
  return {
    industry,
    pageType,
    title,
    body: `A clean, conversion-focused ${pageType} for ${noun}, with strong messaging, clear benefits, and a confident visual direction.`,
    cta: /book|appointment|consult/i.test(prompt) ? "Book a Consultation" : /buy|shop|order/i.test(prompt) ? "Shop Now" : "Get Started",
    visual: found?.visual || "Website preview",
    colors: found?.colors || ["#0f172a", "#2563eb"]
  };
}

function escapeText(value: string) {
  return value.replace(/"/g, "'");
}

function fallbackDsl(prompt: string) {
  const intent = detectIntent(prompt);
  const [start, end] = intent.colors;
  return `sec hero bg=grad(135,${start},${end}) py=104px py@pp=56px px=24px
  cols ratio=55/45 gap=56px stack=tp align=center
    col
      badge "${escapeText(intent.industry.toUpperCase())}" bg=#ffffff color=${start} radius=999px
      h h1 "${escapeText(intent.title)}" size=64px size@pp=38px color=#fff weight=800 lh=1.02em
      p "${escapeText(intent.body)}" size=18px color=#e0f2fe lh=1.7em
      btn primary "${escapeText(intent.cta)}" -> "#start" bg=#ffffff color=${start} radius=999px
    col
      img placeholder:dashboard alt="${escapeText(intent.visual)}" radius=28px shadow=xl`;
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
      input: `Interpret this as layout/content/design direction. Do not paste the full request into one heading. Create concise website copy from it.\n\nUser request:\n${prompt}`,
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
