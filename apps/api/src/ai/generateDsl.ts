import { buildDslInstructions } from "./dslPrompt";

export type AiProvider = "openai" | "groq" | "openrouter" | "fallback";

export type AiDslResult = {
  dsl: string;
  provider: AiProvider;
  model: string;
  ms: number;
};

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };
type ChatChoice = { message?: { content?: string } };
type ChatCompletionBody = { choices?: ChatChoice[]; error?: { message?: string } };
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

type AiConfig = {
  provider: AiProvider;
  apiKey?: string;
  model: string;
  baseUrl: string;
};

const providerDefaults: Record<Exclude<AiProvider, "fallback">, { model: string; baseUrl: string }> = {
  openai: { model: "gpt-5-mini", baseUrl: "https://api.openai.com/v1" },
  groq: { model: "llama-3.3-70b-versatile", baseUrl: "https://api.groq.com/openai/v1" },
  openrouter: { model: "openrouter/free", baseUrl: "https://openrouter.ai/api/v1" }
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

function normalizeProvider(value?: string): AiProvider {
  const normalized = value?.trim().toLowerCase();
  if (normalized === "groq" || normalized === "openrouter" || normalized === "openai") return normalized;
  return "openai";
}

function getProviderConfig(): AiConfig {
  const provider = normalizeProvider(process.env.AI_PROVIDER || process.env.LLM_PROVIDER);
  if (provider === "fallback") {
    return { provider, model: "local-template", baseUrl: "" };
  }
  const defaults = providerDefaults[provider];
  const apiKey = process.env.AI_API_KEY || process.env.LLM_API_KEY || process.env[`${provider.toUpperCase()}_API_KEY`] || process.env.OPENAI_API_KEY;
  return {
    provider,
    apiKey,
    model: process.env.AI_MODEL || process.env.LLM_MODEL || process.env.OPENAI_MODEL || defaults.model,
    baseUrl: (process.env.AI_BASE_URL || process.env.LLM_BASE_URL || defaults.baseUrl).replace(/\/$/, "")
  };
}

function cleanDsl(text: string) {
  return text
    .replace(/^```(?:dsl)?/i, "")
    .replace(/```$/i, "")
    .trim();
}

function responseText(body: OpenAiResponseBody) {
  if (typeof body.output_text === "string") return body.output_text;
  const parts: string[] = [];
  for (const item of body.output || []) {
    for (const content of item.content || []) {
      if (typeof content.text === "string") parts.push(content.text);
    }
  }
  return parts.join("\n");
}

function chatText(body: ChatCompletionBody) {
  return body.choices?.map(choice => choice.message?.content || "").filter(Boolean).join("\n") || "";
}

function repairDsl(text: string) {
  const lines = cleanDsl(text).split(/\r?\n/);
  const repaired: string[] = [];
  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    const trimmed = line.trim();
    if (!trimmed) continue;
    const looksLikePropsOnly = /^[a-zA-Z][a-zA-Z0-9_-]*(?:@[a-zA-Z0-9_-]+)?=/.test(trimmed);
    if (looksLikePropsOnly && repaired.length) {
      repaired[repaired.length - 1] = `${repaired[repaired.length - 1]} ${trimmed}`;
      continue;
    }
    repaired.push(line);
  }
  return repaired.join("\n");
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

function userPrompt(prompt: string) {
  return `Interpret this as layout/content/design direction. Do not paste the full request into one heading. Create concise website copy from it.\n\nUser request:\n${prompt}`;
}

async function callOpenAiResponses(config: AiConfig, prompt: string) {
  const response = await fetch(`${config.baseUrl}/responses`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`
    },
    body: JSON.stringify({
      model: config.model,
      instructions: buildDslInstructions(),
      input: userPrompt(prompt),
      max_output_tokens: 1200
    })
  });
  const body = await response.json() as OpenAiResponseBody;
  if (!response.ok) throw new Error(body.error?.message || `${config.provider} request failed with status ${response.status}`);
  return responseText(body);
}

async function callChatCompletions(config: AiConfig, prompt: string) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${config.apiKey}`
  };
  if (config.provider === "openrouter") {
    headers["HTTP-Referer"] = process.env.OPENROUTER_SITE_URL || "http://localhost:3000";
    headers["X-Title"] = process.env.OPENROUTER_APP_NAME || "Breakdance AI";
  }

  const messages: ChatMessage[] = [
    { role: "system", content: buildDslInstructions() },
    { role: "user", content: userPrompt(prompt) }
  ];

  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify({ model: config.model, messages, temperature: 0.35, max_tokens: 1200 })
  });
  const body = await response.json() as ChatCompletionBody;
  if (!response.ok) throw new Error(body.error?.message || `${config.provider} request failed with status ${response.status}`);
  return chatText(body);
}

export async function generateDslWithAi(prompt: string): Promise<AiDslResult> {
  const startedAt = performance.now();
  const config = getProviderConfig();

  if (!config.apiKey || config.provider === "fallback") {
    return { dsl: fallbackDsl(prompt), provider: "fallback", model: "local-template", ms: Math.round(performance.now() - startedAt) };
  }

  const text = config.provider === "openai"
    ? await callOpenAiResponses(config, prompt)
    : await callChatCompletions(config, prompt);

  const dsl = repairDsl(text);
  if (!dsl) throw new Error(`${config.provider} returned an empty DSL response.`);
  return { dsl, provider: config.provider, model: config.model, ms: Math.round(performance.now() - startedAt) };
}
