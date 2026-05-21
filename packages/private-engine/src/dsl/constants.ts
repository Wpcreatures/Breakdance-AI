import { runtimeSchema } from "@breakdance-ai/schema";

export const BREAKPOINTS = runtimeSchema.breakpoints as Record<string, string>;
export const ALIASES = runtimeSchema.aliases as Record<string, string>;
export const ELEMENT_CLASSES = runtimeSchema.elements as Record<string, string>;
export const STRUCTURE_RULES = runtimeSchema.structure as Record<string, { allowedDirectChildren?: string[]; minimumChildren?: number }>;
