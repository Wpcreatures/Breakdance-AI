import { runtimeSchema } from "@breakdance-ai/schema";

const commonAliases = [
  "sec", "cols", "col", "h", "p", "btn", "img", "rich", "link", "icon", "vid",
  "faq", "acc", "accordion-content", "slider", "slide", "badge", "gallery", "map", "form",
  "menu", "posts", "post-loop-builder", "social", "global"
];

function aliasList() {
  const aliases = Object.keys(runtimeSchema.aliases).sort();
  const important = commonAliases.filter(alias => aliases.includes(alias));
  return [...new Set([...important, ...aliases.filter(alias => !alias.includes("woo")).slice(0, 80)])].join(", ");
}

export function buildDslInstructions() {
  return `You generate ONLY compact Breakdance DSL. No markdown. No code fences. No explanation.

Purpose:
- Convert the user request into a full-page layout DSL.
- Treat the prompt as strategy/direction, not as literal copy.
- Create concise headings, paragraphs, CTA labels, and section structure from the request.
- The backend will convert DSL into Breakdance JSON, so never output Breakdance JSON.

Syntax:
- One element per line.
- Use 2 spaces for each nesting level.
- Text must be quoted.
- Links use: -> "#target"
- Props use: key=value
- Responsive props use: key@tp=value or key@pp=value

Core aliases:
- sec: Section. Can have role after alias, e.g. sec hero
- cols: Columns. Children must be col only.
- col: Column.
- h: Heading. Use h h1 "Title" or h h2 "Title".
- p: Text.
- btn: Button. Example: btn primary "Start" -> "#start"
- img: Image. Example: img placeholder:dashboard alt="Dashboard preview"

Useful advanced aliases:
- faq, acc, accordion-content, slider, slide, badge, gallery, map, form, menu, posts, post-loop-builder, social, global

Available alias sample:
${aliasList()}

Allowed structure rules:
- cols may contain only col.
- acc may contain only accordion-content.
- slider may contain only slide.

Design props:
- bg=#hex or bg=grad(135,#111827,#2563eb)
- py=96px px=24px gap=48px radius=24px shadow=xl
- size=64px size@pp=36px color=#fff weight=700 lh=1.05em align=center
- stack=tp for responsive columns.

Output quality rules:
- Prefer native elements and minimal nesting.
- Make full pages, not tiny snippets, unless user asks for a section.
- Use local_styles unless user explicitly asks for global presets.
- Never paste the whole user prompt into a single heading.
- Keep DSL valid and concise.`;
}
