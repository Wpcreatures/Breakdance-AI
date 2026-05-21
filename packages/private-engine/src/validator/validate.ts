import { ELEMENT_CLASSES, STRUCTURE_RULES } from "../dsl/constants";
import type { BreakdanceElement, BreakdancePage, DslDocument, DslNode } from "../types";
import type { ValidationIssue, ValidationResult } from "@breakdance-ai/shared";

function issue(code: string, message: string, path?: string, severity: "error" | "warning" = "error"): ValidationIssue {
  return { code, message, path, severity };
}

function validateDslNode(node: DslNode, path: string, issues: ValidationIssue[]) {
  const rule = STRUCTURE_RULES[node.type];
  if (rule?.minimumChildren && node.children.length < rule.minimumChildren) {
    issues.push(issue("structure.minimum_children", `${node.type} must contain at least ${rule.minimumChildren} child element(s).`, path));
  }
  const allowedDslChildren = rule?.allowedDirectChildren;
  if (allowedDslChildren?.length) {
    node.children.forEach((child, index) => {
      if (!allowedDslChildren.includes(child.type)) {
        issues.push(issue("structure.invalid_child", `${node.type} may contain only: ${allowedDslChildren.join(", ")}.`, `${path}.children[${index}]`));
      }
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

function classToDslType(className: string): string | undefined {
  return Object.entries(ELEMENT_CLASSES).find(([, value]) => value === className)?.[0];
}

export function validateBreakdancePage(page: BreakdancePage): ValidationResult {
  const issues: ValidationIssue[] = [];
  const ids = new Set<number>();
  walkElement(page.element, node => {
    if (ids.has(node.id)) issues.push(issue("json.duplicate_id", `Duplicate element id ${node.id}.`));
    ids.add(node.id);
    if (!node.data?.type) issues.push(issue("json.missing_type", `Element ${node.id} is missing data.type.`));
    if (!Array.isArray(node.children)) issues.push(issue("json.children_not_array", `Element ${node.id} children must be an array.`));
    const dslType = classToDslType(node.data.type);
    const rule = dslType ? STRUCTURE_RULES[dslType] : undefined;
    const allowedJsonChildren = rule?.allowedDirectChildren;
    if (allowedJsonChildren?.length) {
      node.children.forEach(child => {
        const childType = classToDslType(child.data.type);
        if (!childType || !allowedJsonChildren.includes(childType)) {
          issues.push(issue("json.structure.invalid_child", `${dslType} may contain only: ${allowedJsonChildren.join(", ")}.`));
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
