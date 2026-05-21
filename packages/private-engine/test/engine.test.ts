import { strict as assert } from "node:assert";
import { convertDsl } from "../src/index";

const dsl = `sec hero bg=grad(135,#0f172a,#2563eb) py=96px py@pp=48px px=24px
  cols ratio=55/45 gap=48px stack=tp align=center
    col
      h h1 "Build faster with AI" size=64px size@pp=36px color=#fff
      p "Generate clean Breakdance pages." size=18px color=#dbeafe
      btn primary "Start Now" -> "#start"
    col
      img placeholder:dashboard alt="Dashboard preview" radius=24px shadow=xl`;

const result = convertDsl({ stylingMode: "local_styles", dsl });
assert.equal(result.ok, true, JSON.stringify(result.validation, null, 2));
assert.ok(result.pageJson);
assert.equal(result.pageJson!.element.data.type, "EssentialElements\\Section");
const columns = result.pageJson!.element.children[0];
assert.equal(columns.data.type, "EssentialElements\\Columns");
assert.equal(
  (columns.data.properties?.design as { layout?: { stack_vertically?: string } })?.layout?.stack_vertically,
  "breakpoint_tablet_portrait"
);
assert.equal(columns.children[0].data.type, "EssentialElements\\Column");
assert.equal(columns.children[0]._parentId, columns.id);

const badge = convertDsl({ stylingMode: "local_styles", dsl: 'badge "Fresh" bg=#111 color=#fff' });
assert.equal(badge.ok, true, JSON.stringify(badge.validation, null, 2));
assert.equal(badge.pageJson!.element.data.type, "EssentialElements\\Badge");
assert.deepEqual(badge.pageJson!.element.data.properties, { content: { content: { text: "Fresh", bg: "#111", color: "#fff" } } });

const accordion = convertDsl({ stylingMode: "local_styles", dsl: `acc
  accordion-content "Question"` });
assert.equal(accordion.ok, true, JSON.stringify(accordion.validation, null, 2));
assert.equal(accordion.pageJson!.element.data.type, "EssentialElements\\AdvancedAccordion");
assert.equal(accordion.pageJson!.element.children[0].data.type, "EssentialElements\\AccordionContent");

const badAccordion = convertDsl({ stylingMode: "local_styles", dsl: `acc
  p "Wrong child"` });
assert.equal(badAccordion.ok, false);
assert.ok(badAccordion.validation.issues.some(issue => issue.code === "structure.invalid_child"));

console.log("private-engine tests passed");
