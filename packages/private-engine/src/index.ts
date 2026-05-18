import type { ConvertInput, ConvertResult } from "./types";
import { parseDsl } from "./dsl/parseDsl";
import { generateBreakdancePage } from "./generator/breakdance";
import { mergeValidation, validateBreakdancePage, validateDsl } from "./validator/validate";

function createGlobalSettingsStub(input: ConvertInput): unknown | null {
  if (input.stylingMode === "local_styles") return null;
  if (input.stylingMode === "existing_globals") return input.existingGlobalSettingsJson ?? null;
  return {
    settings: {
      colors: { palette: { colors: [], gradients: [] } },
      typography: { global_typography: { typography_presets: [] } },
      buttons: { button_presets: { button_presets: [] } }
    }
  };
}

export function convertDsl(input: ConvertInput): ConvertResult {
  try {
    const preview = parseDsl(input.dsl);
    const dslValidation = validateDsl(preview);
    if (!dslValidation.ok) {
      return { ok: false, pageJson: null, globalSettingsJson: null, preview, validation: dslValidation };
    }
    const pageJson = generateBreakdancePage(preview);
    const jsonValidation = validateBreakdancePage(pageJson);
    const validation = mergeValidation(dslValidation, jsonValidation);
    return {
      ok: validation.ok,
      pageJson: validation.ok ? pageJson : null,
      globalSettingsJson: validation.ok ? createGlobalSettingsStub(input) : null,
      preview,
      validation
    };
  } catch (error) {
    return {
      ok: false,
      pageJson: null,
      globalSettingsJson: null,
      preview: null,
      validation: {
        ok: false,
        issues: [{ code: "engine.exception", message: error instanceof Error ? error.message : "Unknown conversion error", severity: "error" }]
      }
    };
  }
}

export type { ConvertInput, ConvertResult, DslDocument, DslNode, BreakdancePage, BreakdanceElement } from "./types";
