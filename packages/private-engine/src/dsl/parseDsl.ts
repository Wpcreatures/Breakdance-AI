import { ALIASES } from "./constants";
import type { DslDocument, DslNode, DslPropValue, ResponsiveToken } from "../types";

function tokenize(line: string): string[] {
  const tokens: string[] = [];
  let current = "";
  let quote: "'" | '"' | null = null;
  let escaped = false;

  for (const char of line) {
    if (escaped) {
      current += char;
      escaped = false;
      continue;
    }
    if (char === "\\") {
      escaped = true;
      continue;
    }
    if (quote) {
      if (char === quote) {
        tokens.push(current);
        current = "";
        quote = null;
      } else {
        current += char;
      }
      continue;
    }
    if (char === '"' || char === "'") {
      if (current) {
        tokens.push(current);
        current = "";
      }
      quote = char;
      continue;
    }
    if (/\s/.test(char)) {
      if (current) {
        tokens.push(current);
        current = "";
      }
      continue;
    }
    current += char;
  }

  if (quote) throw new Error(`Unclosed quote in line: ${line}`);
  if (current) tokens.push(current);
  return tokens;
}

function setProp(props: Record<string, DslPropValue>, rawKey: string, value: string) {
  const [key, breakpoint] = rawKey.split("@");
  if (!breakpoint) {
    props[key] = value;
    return;
  }
  const existing = props[key];
  const responsive: ResponsiveToken = typeof existing === "object" && existing !== null ? existing : existing ? { base: existing } : {};
  responsive[breakpoint as keyof ResponsiveToken] = value;
  props[key] = responsive;
}

function parseNode(line: string, sourceLine: number): DslNode {
  const tokens = tokenize(line);
  if (!tokens.length) throw new Error(`Empty DSL line at ${sourceLine}`);

  const alias = tokens.shift() || "";
  const type = ALIASES[alias];
  if (!type) throw new Error(`Unknown element alias "${alias}" at line ${sourceLine}`);

  const node: DslNode = { type, props: {}, children: [], sourceLine };
  let index = 0;

  if (type === "heading") {
    const maybeTag = tokens[index];
    if (/^h[1-6]$/.test(maybeTag || "")) {
      node.tag = maybeTag;
      index += 1;
    }
  }

  if (type === "button") {
    const maybeVariant = tokens[index];
    if (maybeVariant && !maybeVariant.includes("=") && maybeVariant !== "->") {
      node.variant = maybeVariant;
      index += 1;
    }
  }

  if (type === "section") {
    const maybeRole = tokens[index];
    if (maybeRole && !maybeRole.includes("=") && maybeRole !== "->") {
      node.role = maybeRole;
      index += 1;
    }
  }

  if (type === "image") {
    const maybeSrc = tokens[index];
    if (maybeSrc && !maybeSrc.includes("=") && maybeSrc !== "->") {
      node.props.src = maybeSrc;
      index += 1;
    }
  }

  while (index < tokens.length) {
    const token = tokens[index];
    const next = tokens[index + 1];
    if (token === "->") {
      if (!next) throw new Error(`Missing href after -> at line ${sourceLine}`);
      node.href = next;
      index += 2;
      continue;
    }
    if (token.includes("=")) {
      const [key, ...rest] = token.split("=");
      const inlineValue = rest.join("=");
      const nextToken = tokens[index + 1];
      if (inlineValue === "" && nextToken && nextToken !== "->" && !nextToken.includes("=")) {
        setProp(node.props, key, nextToken);
        index += 2;
      } else {
        setProp(node.props, key, inlineValue);
        index += 1;
      }
      continue;
    }
    if (!node.text && ["heading", "text", "button"].includes(type)) {
      node.text = token;
      index += 1;
      continue;
    }
    if (!node.role && type === "section") {
      node.role = token;
      index += 1;
      continue;
    }
    index += 1;
  }

  return node;
}

export function parseDsl(input: string): DslDocument {
  const root: DslDocument = { type: "document", children: [] };
  const stack: Array<{ depth: number; node: DslNode | DslDocument }> = [{ depth: -1, node: root }];
  const lines = input.replace(/\r\n/g, "\n").split("\n");

  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i];
    if (!raw.trim()) continue;
    if (raw.trimStart().startsWith("#")) continue;

    const leadingSpaces = raw.match(/^\s*/)?.[0].length || 0;
    if (leadingSpaces % 2 !== 0) throw new Error(`Indentation must use 2 spaces at line ${i + 1}`);
    const depth = leadingSpaces / 2;
    const node = parseNode(raw.trim(), i + 1);

    while (stack.length && stack[stack.length - 1].depth >= depth) stack.pop();
    const parent = stack[stack.length - 1]?.node;
    if (!parent) throw new Error(`Invalid nesting at line ${i + 1}`);
    parent.children.push(node);
    stack.push({ depth, node });
  }

  return root;
}
