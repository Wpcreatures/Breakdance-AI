import type { StylingMode, ValidationResult } from "@breakdance-ai/shared";

export type BreakpointAlias = "base" | "tl" | "tp" | "pl" | "pp";

export type ResponsiveToken = {
  base?: string;
  tl?: string;
  tp?: string;
  pl?: string;
  pp?: string;
};

export type DslPropValue = string | ResponsiveToken;

export type DslNode = {
  type: string;
  role?: string;
  text?: string;
  tag?: string;
  variant?: string;
  href?: string;
  props: Record<string, DslPropValue>;
  children: DslNode[];
  sourceLine: number;
};

export type DslDocument = {
  type: "document";
  children: DslNode[];
};

export type ConvertInput = {
  stylingMode: StylingMode;
  dsl: string;
  existingGlobalSettingsJson?: unknown;
};

export type BreakdanceElement = {
  id: number;
  data: {
    type: string;
    properties: Record<string, unknown> | null;
  };
  children: BreakdanceElement[];
  _parentId: number;
};

export type BreakdancePage = {
  element: BreakdanceElement;
};

export type ConvertResult = {
  ok: boolean;
  pageJson: BreakdancePage | null;
  globalSettingsJson: unknown | null;
  preview: DslDocument | null;
  validation: ValidationResult;
};
