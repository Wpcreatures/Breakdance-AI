export type StylingMode = "local_styles" | "auto_globals" | "existing_globals";

export type ConvertDslRequest = {
  stylingMode: StylingMode;
  dsl: string;
  existingGlobalSettingsJson?: unknown;
};

export type ValidationIssue = {
  code: string;
  message: string;
  path?: string;
  severity: "error" | "warning";
};

export type ValidationResult = {
  ok: boolean;
  issues: ValidationIssue[];
};

export type ConvertDslResponse = {
  ok: boolean;
  pageJson: unknown | null;
  globalSettingsJson: unknown | null;
  preview: unknown | null;
  validation: ValidationResult;
};

export type GenerateAiRequest = {
  prompt: string;
  stylingMode: StylingMode;
  existingGlobalSettingsJson?: unknown;
};

export type GenerateAiResponse = ConvertDslResponse & {
  generatedDsl: string | null;
  ai: {
    provider: "openai" | "groq" | "openrouter" | "fallback";
    model: string;
    ms: number;
  };
};
