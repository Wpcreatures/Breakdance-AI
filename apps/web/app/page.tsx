"use client";

import { useMemo, useState } from "react";
import type { ConvertDslResponse, GenerateAiResponse, StylingMode } from "@breakdance-ai/shared";

const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4100";

const starterPrompt = "Create a beautiful SaaS homepage hero with two columns, gradient background, strong heading, supporting text, CTA button, and dashboard image.";

const starterDsl = `sec hero bg=grad(135,#0f172a,#2563eb) py=96px py@pp=48px px=24px
  cols ratio=55/45 gap=48px stack=tp align=center
    col
      h h1 "Build faster with AI" size=64px size@pp=36px color=#fff
      p "Generate clean Breakdance pages." size=18px color=#dbeafe
      btn primary "Start Now" -> "#start"
    col
      img placeholder:dashboard alt="Dashboard preview" radius=24px shadow=xl`;

type PreviewNode = {
  type: string;
  role?: string;
  text?: string;
  tag?: string;
  variant?: string;
  href?: string;
  props: Record<string, unknown>;
  children: PreviewNode[];
};

type BreakdancePreviewElement = {
  id: number;
  data: {
    type: string;
    properties: Record<string, unknown> | null;
  };
  children: BreakdancePreviewElement[];
  _parentId: number;
};

function firstString(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "base" in value) {
    const base = (value as { base?: unknown }).base;
    return typeof base === "string" ? base : undefined;
  }
  return undefined;
}

function getPath(value: unknown, path: string[]): unknown {
  let current = value;
  for (const part of path) {
    if (!current || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

function getBaseUnitStyle(value: unknown): string | undefined {
  const base = getPath(value, ["breakpoint_base"]);
  if (base && typeof base === "object" && "style" in base) {
    const style = (base as { style?: unknown }).style;
    return typeof style === "string" ? style : undefined;
  }
  return undefined;
}

function getTypographyColor(properties: Record<string, unknown> | null): string | undefined {
  const color = getPath(properties, ["design", "typography", "color", "breakpoint_base"]);
  return typeof color === "string" ? color : undefined;
}

function getTypographySize(properties: Record<string, unknown> | null): string | undefined {
  return getBaseUnitStyle(getPath(properties, ["design", "typography", "typography", "custom", "customTypography", "fontSize"]));
}

function backgroundFromBreakdance(properties: Record<string, unknown> | null): string | undefined {
  const gradient = getPath(properties, ["design", "background", "gradient", "value"]);
  if (typeof gradient === "string") return gradient;
  const color = getPath(properties, ["design", "background", "color"]);
  return typeof color === "string" ? color : undefined;
}

function gradientFrom(value: unknown) {
  const bg = firstString(value);
  if (!bg?.startsWith("grad(")) return undefined;
  const inner = bg.slice(5, -1);
  const [degree, start, end] = inner.split(",").map(item => item.trim());
  return `linear-gradient(${degree || 135}deg, ${start || "#0f172a"}, ${end || "#2563eb"})`;
}

function JsonPreviewElement({ element }: { element: BreakdancePreviewElement }) {
  const type = element.data.type;
  const properties = element.data.properties;

  if (type === "EssentialElements\\Section") {
    const background = backgroundFromBreakdance(properties) || "#f8fafc";
    const color = String(background).startsWith("#0") || String(background).includes("15, 23, 42") ? "white" : undefined;
    return <section className="previewSection" style={{ background, color }}>{element.children.map(child => <JsonPreviewElement key={child.id} element={child} />)}</section>;
  }

  if (type === "EssentialElements\\Columns") {
    const widths = element.children.map(child => getPath(child.data.properties, ["design", "size", "width", "number"]));
    const template = widths.every(width => typeof width === "number")
      ? widths.map(width => `${width}fr`).join(" ")
      : undefined;
    return <div className="previewColumns" style={template ? { gridTemplateColumns: template } : undefined}>{element.children.map(child => <JsonPreviewElement key={child.id} element={child} />)}</div>;
  }

  if (type === "EssentialElements\\Column") {
    return <div>{element.children.map(child => <JsonPreviewElement key={child.id} element={child} />)}</div>;
  }

  if (type === "EssentialElements\\Heading") {
    const text = getPath(properties, ["content", "content", "text"]);
    const color = getTypographyColor(properties);
    const fontSize = getTypographySize(properties);
    return <h3 className="previewHeading" style={{ color, fontSize }}>{typeof text === "string" ? text : "Heading"}</h3>;
  }

  if (type === "EssentialElements\\Text") {
    const text = getPath(properties, ["content", "content", "text"]);
    const color = getTypographyColor(properties);
    const fontSize = getTypographySize(properties);
    return <p className="previewText" style={{ color, fontSize }}>{typeof text === "string" ? text : "Text"}</p>;
  }

  if (type === "EssentialElements\\Button") {
    const text = getPath(properties, ["content", "content", "text"]);
    const background = getPath(properties, ["design", "button", "custom", "background"]);
    const color = getPath(properties, ["design", "button", "custom", "color"]);
    return <span className="previewButton" style={{ background: typeof background === "string" ? background : undefined, color: typeof color === "string" ? color : undefined }}>{typeof text === "string" ? text : "Button"}</span>;
  }

  if (type === "EssentialElements\\Image") {
    const alt = getPath(properties, ["content", "content", "image", "alt"]);
    const src = getPath(properties, ["content", "content", "image", "url"]);
    return <div className="previewImage">{typeof alt === "string" && alt ? alt : typeof src === "string" ? src : "Image"}</div>;
  }

  return null;
}

function Preview({ response }: { response: ConvertDslResponse | null }) {
  const element = (response?.pageJson as { element?: BreakdancePreviewElement } | null)?.element;
  return <div className="previewCanvas">{element ? <JsonPreviewElement element={element} /> : <div className="previewSection">Generate a page to see preview.</div>}</div>;
}

export default function HomePage() {
  const [prompt, setPrompt] = useState(starterPrompt);
  const [dsl, setDsl] = useState(starterDsl);
  const [stylingMode, setStylingMode] = useState<StylingMode>("local_styles");
  const [response, setResponse] = useState<ConvertDslResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("Idle");
  const [elapsedMs, setElapsedMs] = useState<number | null>(null);

  const outputJson = useMemo(() => response?.pageJson ? JSON.stringify(response.pageJson, null, 2) : "", [response]);

  async function generateWithAi() {
    setIsLoading(true);
    setElapsedMs(null);
    setStatusMessage("Asking AI for compact DSL...");
    const startedAt = performance.now();
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 45000);
    try {
      const res = await fetch(`${apiBaseUrl}/generate-ai`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stylingMode, prompt }),
        signal: controller.signal
      });
      const json = await res.json() as GenerateAiResponse;
      if (json.generatedDsl) setDsl(json.generatedDsl);
      setResponse(json);
      setStatusMessage(json.ok ? `AI generated DSL via ${json.ai.provider}` : "AI returned validation issues");
    } catch (error) {
      const message = error instanceof DOMException && error.name === "AbortError"
        ? "AI request timed out after 45 seconds."
        : error instanceof Error
          ? error.message
          : "Unknown AI request error";
      setResponse({
        ok: false,
        pageJson: null,
        globalSettingsJson: null,
        preview: null,
        validation: {
          ok: false,
          issues: [{ code: "ui.ai_request_failed", message, severity: "error" }]
        }
      });
      setStatusMessage("AI request failed");
    } finally {
      window.clearTimeout(timeout);
      setElapsedMs(Math.round(performance.now() - startedAt));
      setIsLoading(false);
    }
  }

  async function generate() {
    setIsLoading(true);
    setElapsedMs(null);
    setStatusMessage("Sending DSL to server...");
    const startedAt = performance.now();
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    try {
      const res = await fetch(`${apiBaseUrl}/convert-dsl`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stylingMode, dsl }),
        signal: controller.signal
      });
      const json = await res.json() as ConvertDslResponse;
      setResponse(json);
      setStatusMessage(json.ok ? "Ready to export" : "Conversion returned validation issues");
    } catch (error) {
      const message = error instanceof DOMException && error.name === "AbortError"
        ? "Request timed out after 20 seconds. Check if the dev server is still compiling."
        : error instanceof Error
          ? error.message
          : "Unknown request error";
      setResponse({
        ok: false,
        pageJson: null,
        globalSettingsJson: null,
        preview: null,
        validation: {
          ok: false,
          issues: [{ code: "ui.request_failed", message, severity: "error" }]
        }
      });
      setStatusMessage("Request failed");
    } finally {
      window.clearTimeout(timeout);
      setElapsedMs(Math.round(performance.now() - startedAt));
      setIsLoading(false);
    }
  }

  async function copyJson() {
    if (!outputJson) return;
    await navigator.clipboard.writeText(outputJson);
  }

  function downloadJson() {
    if (!outputJson) return;
    const blob = new Blob([outputJson], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "breakdance-page.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="shell">
      <header className="header">
        <div>
          <p className="eyebrow">Breakdance AI SaaS Foundation</p>
          <h1>Compact DSL to Breakdance JSON</h1>
          <p>AI writes compact DSL, then the private Node engine validates and converts it into pasteable Breakdance page JSON.</p>
        </div>
        <div className={response?.ok ? "statusOk" : response ? "statusBad" : ""}>
          {isLoading ? "Generating..." : statusMessage}
          {elapsedMs !== null ? ` (${elapsedMs}ms)` : ""}
        </div>
      </header>

      <section className="grid">
        <div className="panel">
          <div className="panelHead"><h2>AI Prompt / DSL Input</h2></div>
          <div className="panelBody">
            <label>Styling Mode</label>
            <select value={stylingMode} onChange={event => setStylingMode(event.target.value as StylingMode)}>
              <option value="local_styles">Local element styles</option>
              <option value="auto_globals">Auto globals stub</option>
              <option value="existing_globals">Existing globals stub</option>
            </select>
            <label>AI Prompt</label>
            <textarea className="promptBox" value={prompt} onChange={event => setPrompt(event.target.value)} />
            <div className="actions">
              <button onClick={generateWithAi} disabled={isLoading}>{isLoading ? "Working..." : "Generate With AI"}</button>
            </div>
            <label>Compact DSL</label>
            <textarea value={dsl} onChange={event => setDsl(event.target.value)} />
            <div className="actions">
              <button onClick={generate} disabled={isLoading}>{isLoading ? "Generating..." : "Generate JSON"}</button>
              <button className="secondary" onClick={() => { setPrompt(starterPrompt); setDsl(starterDsl); }}>Reset</button>
            </div>
            {response?.validation.issues.length ? (
              <div className="issues">
                {response.validation.issues.map((item, index) => (
                  <p key={index}><strong>{item.code}</strong>: {item.message}</p>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        <div className="panel">
          <div className="panelHead"><h2>Preview</h2></div>
          <div className="panelBody"><Preview response={response} /></div>
        </div>

        <div className="panel">
          <div className="panelHead">
            <h2>Page JSON</h2>
            <div className="actions" style={{ marginTop: 0 }}>
              <button className="secondary" onClick={copyJson} disabled={!outputJson}>Copy</button>
              <button className="secondary" onClick={downloadJson} disabled={!outputJson}>Download</button>
            </div>
          </div>
          <div className="panelBody">
            <pre>{outputJson || JSON.stringify(response?.validation || { message: "No output yet" }, null, 2)}</pre>
          </div>
        </div>
      </section>
    </main>
  );
}
