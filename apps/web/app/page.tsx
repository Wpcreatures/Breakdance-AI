"use client";

import { useMemo, useState } from "react";
import type { ConvertDslResponse, StylingMode } from "@breakdance-ai/shared";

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

function firstString(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "base" in value) {
    const base = (value as { base?: unknown }).base;
    return typeof base === "string" ? base : undefined;
  }
  return undefined;
}

function gradientFrom(value: unknown) {
  const bg = firstString(value);
  if (!bg?.startsWith("grad(")) return undefined;
  const inner = bg.slice(5, -1);
  const [degree, start, end] = inner.split(",").map(item => item.trim());
  return `linear-gradient(${degree || 135}deg, ${start || "#0f172a"}, ${end || "#2563eb"})`;
}

function PreviewNodeView({ node }: { node: PreviewNode }) {
  if (node.type === "section") {
    const background = gradientFrom(node.props.bg) || firstString(node.props.bg) || "#f8fafc";
    const color = String(background).startsWith("#0") || String(background).includes("#0f") ? "white" : undefined;
    return <section className="previewSection" style={{ background, color }}>{node.children.map((child, index) => <PreviewNodeView key={index} node={child} />)}</section>;
  }
  if (node.type === "columns") return <div className="previewColumns">{node.children.map((child, index) => <PreviewNodeView key={index} node={child} />)}</div>;
  if (node.type === "column") return <div>{node.children.map((child, index) => <PreviewNodeView key={index} node={child} />)}</div>;
  if (node.type === "heading") return <h3 className="previewHeading">{node.text}</h3>;
  if (node.type === "text") return <p className="previewText">{node.text}</p>;
  if (node.type === "button") return <span className="previewButton">{node.text}</span>;
  if (node.type === "image") return <div className="previewImage">{firstString(node.props.alt) || firstString(node.props.src) || "Image"}</div>;
  return null;
}

function Preview({ response }: { response: ConvertDslResponse | null }) {
  const nodes = (response?.preview as { children?: PreviewNode[] } | null)?.children || [];
  return <div className="previewCanvas">{nodes.length ? nodes.map((node, index) => <PreviewNodeView key={index} node={node} />) : <div className="previewSection">Generate a page to see preview.</div>}</div>;
}

export default function HomePage() {
  const [dsl, setDsl] = useState(starterDsl);
  const [stylingMode, setStylingMode] = useState<StylingMode>("local_styles");
  const [response, setResponse] = useState<ConvertDslResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("Idle");
  const [elapsedMs, setElapsedMs] = useState<number | null>(null);

  const outputJson = useMemo(() => response?.pageJson ? JSON.stringify(response.pageJson, null, 2) : "", [response]);

  async function generate() {
    setIsLoading(true);
    setElapsedMs(null);
    setStatusMessage("Sending DSL to server...");
    const startedAt = performance.now();
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    try {
      const res = await fetch("/api/convert-dsl", {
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
          <p>First milestone: server-side private engine converts manual DSL into pasteable Breakdance page JSON. AI plugs into this pipeline later.</p>
        </div>
        <div className={response?.ok ? "statusOk" : response ? "statusBad" : ""}>
          {isLoading ? "Generating..." : statusMessage}
          {elapsedMs !== null ? ` (${elapsedMs}ms)` : ""}
        </div>
      </header>

      <section className="grid">
        <div className="panel">
          <div className="panelHead"><h2>Prompt / DSL Input</h2></div>
          <div className="panelBody">
            <label>Styling Mode</label>
            <select value={stylingMode} onChange={event => setStylingMode(event.target.value as StylingMode)}>
              <option value="local_styles">Local element styles</option>
              <option value="auto_globals">Auto globals stub</option>
              <option value="existing_globals">Existing globals stub</option>
            </select>
            <label>Compact DSL</label>
            <textarea value={dsl} onChange={event => setDsl(event.target.value)} />
            <div className="actions">
              <button onClick={generate} disabled={isLoading}>{isLoading ? "Generating..." : "Generate JSON"}</button>
              <button className="secondary" onClick={() => setDsl(starterDsl)}>Reset</button>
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
