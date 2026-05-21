import schema from "./v1/runtime-schema.json";
import elementCatalog from "./v1/generated/element-catalog.generated.json";
import generatedRuntime from "./v1/generated/element-runtime.generated.json";

export const runtimeSchema = schema;
export const breakdanceElementCatalog = elementCatalog;
export const generatedElementRuntime = generatedRuntime;

export type RuntimeSchema = typeof schema;
export type BreakdanceElementCatalog = typeof elementCatalog;
