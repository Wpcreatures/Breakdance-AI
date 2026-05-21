import fs from "node:fs";
import path from "node:path";

const pluginRoot = process.argv[2] || "M:/breakdance/breakdance/subplugins/breakdance-elements/elements";
const outDir = process.argv[3] || "M:/Breakdance-ai/packages/schema/src/v1/generated";

function read(file) { return fs.readFileSync(file, "utf8"); }
function json(file, data) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n", "utf8"); }
function normalizeSlash(value) { return value.replace(/\\/g, "/"); }
function firstMatch(src, re) { const m = src.match(re); return m ? m[1] : null; }
function stripPhpString(s) {
  s = s.trim();
  const m = s.match(/^['"]([\s\S]*?)['"]$/);
  return m ? m[1].replace(/\\\\/g, "\\") : null;
}
function folderToAlias(folder) {
  return folder.replace(/_/g, "-").replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
}
function elementKeyFromClass(cls) { return cls.replace(/^EssentialElements\\/, ""); }
function findMatching(src, openIndex, openChar = "(", closeChar = ")") {
  let depth = 0, quote = null, escaped = false;
  for (let i = openIndex; i < src.length; i++) {
    const ch = src[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') { quote = ch; continue; }
    if (ch === openChar) depth++;
    if (ch === closeChar) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}
function splitTopLevelArgs(src) {
  const args = [];
  let start = 0, par = 0, br = 0, cur = 0, quote = null, escaped = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') { quote = ch; continue; }
    if (ch === "(") par++;
    else if (ch === ")") par--;
    else if (ch === "[") br++;
    else if (ch === "]") br--;
    else if (ch === "{") cur++;
    else if (ch === "}") cur--;
    else if (ch === "," && par === 0 && br === 0 && cur === 0) {
      args.push(src.slice(start, i).trim());
      start = i + 1;
    }
  }
  const last = src.slice(start).trim();
  if (last) args.push(last);
  return args;
}
function findFunctionBody(src, fn) {
  const re = new RegExp(`static\\s+function\\s+${fn}\\s*\\(`);
  const m = re.exec(src);
  if (!m) return null;
  const brace = src.indexOf("{", m.index);
  if (brace === -1) return null;
  const end = findMatching(src, brace, "{", "}");
  return end === -1 ? null : src.slice(brace + 1, end);
}
function extractReturnArray(body) {
  if (!body) return null;
  const idx = body.indexOf("return");
  if (idx === -1) return null;
  const arr = body.indexOf("[", idx);
  if (arr === -1) return null;
  const end = findMatching(body, arr, "[", "]");
  return end === -1 ? null : body.slice(arr + 1, end);
}
function parseOptions(arg) {
  const options = {};
  if (!arg || !arg.trim().startsWith("[")) return options;
  const type = firstMatch(arg, /['"]type['"]\s*=>\s*['"]([^'"]+)['"]/);
  const layout = firstMatch(arg, /['"]layout['"]\s*=>\s*['"]([^'"]+)['"]/);
  if (type) options.type = type;
  if (layout) options.layout = layout;
  const values = [...arg.matchAll(/['"]value['"]\s*=>\s*['"]([^'"]+)['"]/g)].map(m => m[1]);
  if (values.length) options.values = [...new Set(values)];
  const labels = [...arg.matchAll(/['"]label['"]\s*=>\s*['"]([^'"]+)['"]/g)].map(m => m[1]);
  if (labels.length) options.labels = [...new Set(labels)];
  return options;
}
function parseBool(arg) {
  const s = (arg || "").trim();
  if (s === "true") return true;
  if (s === "false") return false;
  return undefined;
}
function findTopLevelCalls(src) {
  const calls = [];
  let par = 0, br = 0, cur = 0, quote = null, escaped = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') { quote = ch; continue; }
    if ((src.startsWith("c(", i) || src.startsWith("getPresetSection(", i)) && par === 0 && br === 0 && cur === 0) {
      const name = src.startsWith("c(", i) ? "c" : "getPresetSection";
      const open = i + name.length;
      const close = findMatching(src, open, "(", ")");
      if (close !== -1) {
        calls.push({ name, args: src.slice(open + 1, close), raw: src.slice(i, close + 1) });
        i = close;
        continue;
      }
    }
    if (ch === "(") par++;
    else if (ch === ")") par--;
    else if (ch === "[") br++;
    else if (ch === "]") br--;
    else if (ch === "{") cur++;
    else if (ch === "}") cur--;
  }
  return calls;
}
function parseControls(src, prefix = "") {
  const controls = [];
  for (const call of findTopLevelCalls(src || "")) {
    const args = splitTopLevelArgs(call.args);
    if (call.name === "getPresetSection") {
      const preset = stripPhpString(args[0] || "") || args[0]?.trim();
      const label = stripPhpString(args[1] || "") || undefined;
      const key = stripPhpString(args[2] || "") || undefined;
      controls.push({ kind: "preset", path: key ? `${prefix}${key}` : prefix.replace(/\.$/, ""), label, preset });
      continue;
    }
    const key = stripPhpString(args[0] || "");
    if (!key) continue;
    const label = stripPhpString(args[1] || "") || key;
    const options = parseOptions(args[3] || "");
    const pathValue = `${prefix}${key}`;
    const control = { kind: "control", path: pathValue, label, type: options.type || "section", responsive: parseBool(args[4]) };
    if (options.values) control.values = options.values;
    if (options.labels) control.optionLabels = options.labels;
    if (options.layout) control.layout = options.layout;
    controls.push(control);
    const childArg = args[2] || "";
    if (childArg.trim().startsWith("[")) {
      const start = childArg.indexOf("[");
      const end = findMatching(childArg, start, "[", "]");
      if (end !== -1) controls.push(...parseControls(childArg.slice(start + 1, end), `${pathValue}.`));
    }
  }
  return controls;
}
function extractDefaultChildren(src) {
  const body = findFunctionBody(src, "defaultChildren");
  if (!body || /return\s+false\s*;/.test(body)) return [];
  return [...body.matchAll(/['"]slug['"]\s*=>\s*['"](EssentialElements(?:\\\\|\\)[^'"]+)['"]/g)].map(m => m[1].replace(/\\\\/g, "\\"));
}
function extractElement(file) {
  const src = read(file);
  const registeredRaw = firstMatch(src, /registerElementForEditing\(\s*['"]([^'"]+)['"]/);
  const registered = registeredRaw ? registeredRaw.replace(/\\\\/g, "\\") : null;
  const className = registered || (firstMatch(src, /namespace\s+([^;]+);[\s\S]*?class\s+([A-Za-z0-9_]+)/)?.replace(/\//g, "\\"));
  const cls = registered || (() => {
    const ns = firstMatch(src, /namespace\s+([^;]+);/);
    const c = firstMatch(src, /class\s+([A-Za-z0-9_]+)/);
    return ns && c ? `${ns}\\${c}` : null;
  })();
  if (!cls) return null;
  const nameBody = findFunctionBody(src, "name");
  const name = firstMatch(nameBody || "", /return\s+['"]([^'"]+)['"]/) || elementKeyFromClass(cls);
  const category = firstMatch(findFunctionBody(src, "category") || "", /return\s+['"]([^'"]+)['"]/) || null;
  const tag = firstMatch(findFunctionBody(src, "tag") || "", /return\s+['"]([^'"]+)['"]/) || null;
  const cssClass = firstMatch(findFunctionBody(src, "className") || "", /return\s+['"]([^'"]+)['"]/) || null;
  const key = elementKeyFromClass(cls);
  const folder = path.basename(path.dirname(file));
  const designArray = extractReturnArray(findFunctionBody(src, "designControls"));
  const contentArray = extractReturnArray(findFunctionBody(src, "contentControls"));
  const settingsArray = extractReturnArray(findFunctionBody(src, "settingsControls"));
  return {
    key,
    class: cls,
    alias: folderToAlias(folder),
    name,
    folder,
    category,
    tag,
    cssClass,
    sourceFile: normalizeSlash(path.relative(pluginRoot, file)),
    defaultChildren: extractDefaultChildren(src),
    controls: {
      content: parseControls(contentArray, "content."),
      design: parseControls(designArray, "design."),
      settings: parseControls(settingsArray, "settings.")
    }
  };
}

const files = [];
function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full);
    else if (ent.name === "element.php") files.push(full);
  }
}
walk(pluginRoot);
const elements = files.map(extractElement).filter(Boolean).sort((a, b) => a.key.localeCompare(b.key));
const byKey = Object.fromEntries(elements.map(e => [e.key, e]));
const runtimeElements = Object.fromEntries(elements.map(e => [e.alias, e.class]));
const aliases = Object.fromEntries(elements.map(e => [e.alias, e.alias]));

json(path.join(outDir, "element-catalog.generated.json"), { generatedAt: new Date().toISOString(), sourceRoot: normalizeSlash(pluginRoot), count: elements.length, elements: byKey });
json(path.join(outDir, "element-runtime.generated.json"), { generatedAt: new Date().toISOString(), count: elements.length, elements: runtimeElements, aliases });
console.log(`Extracted ${elements.length} elements to ${outDir}`);
