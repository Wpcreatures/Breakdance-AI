import type { BreakdanceElement, BreakdancePage, DslDocument, DslNode } from "../types";
import type { ValidationIssue, ValidationResult } from "@breakdance-ai/shared";

function issue(code: string, message: string, path?: string, severity: "error" | "warning" = "error"): ValidationIssue {
  return { code, message, path, severity };
}

function validateDslNode(node: DslNode, path: string, issues: ValidationIssue[]) {
  if (node.type === "columns") {
    if (!node.children.length) issues.push(issue("columns.empty", "Columns must contain at least one Column child.", path));
    node.children.forEach((child, index) => {
      if (child.type !== "column") issues.push(issue("columns.invalid_child", "Columns may contain only Column children.", `${path}.children[${index}]`));
    });
  }
  if (node.type === "column") {
    node.children.forEach(child => {
      if (child.type === "column") issues.push(issue("column.nested_column", "Column cannot directly contain another Column.", path));
    });
  }
  node.children.forEach((child, index) => validateDslNode(child, `${path}.children[${index}]`, issues));
}

export function validateDsl(doc: DslDocument): ValidationResult {
  const issues: ValidationIssue[] = [];
  if (!doc.children.length) issues.push(issue("dsl.empty", "DSL must contain at least one root element."));
  if (doc.children.length > 1) issues.push(issue("dsl.multiple_roots", "MVP supports one root element per conversion.", "children", "warning"));
  doc.children.forEach((child, index) => validateDslNode(child, `children[${index}]`, issues));
  return { ok: issues.every(item => item.severity !== "error"), issues };
}

function walkElement(node: BreakdanceElement, cb: (node: BreakdanceElement) => void) {
  cb(node);
  node.children.forEach(child => walkElement(child, cb));
}

export function validateBreakdancePage(page: BreakdancePage): ValidationResult {
  const issues: ValidationIssue[] = [];
  const ids = new Set<number>();
  walkElement(page.element, node => {
    if (ids.has(node.id)) issues.push(issue("json.duplicate_id", `Duplicate element id ${node.id}.`));
    ids.add(node.id);
    if (!node.data?.type) issues.push(issue("json.missing_type", `Element ${node.id} is missing data.type.`));
    if (!Array.isArray(node.children)) issues.push(issue("json.children_not_array", `Element ${node.id} children must be an array.`));
    if (node.data.type === "EssentialElements\\Columns") {
      node.children.forEach(child => {
        if (child.data.type !== "EssentialElements\\Column") {
          issues.push(issue("json.columns.invalid_child", "Columns may contain only Column children."));
        }
      });
    }
    node.children.forEach(child => {
      if (child._parentId !== node.id) {
        issues.push(issue("json.bad_parent", `Child ${child.id} has _parentId ${child._parentId}, expected ${node.id}.`));
      }
    });
  });
  if (page.element._parentId !== 1) issues.push(issue("json.root_parent", "Root element _parentId must be 1."));
  return { ok: issues.every(item => item.severity !== "error"), issues };
}

export function mergeValidation(...results: ValidationResult[]): ValidationResult {
  const issues = results.flatMap(result => result.issues);
  return { ok: issues.every(item => item.severity !== "error"), issues };
}
