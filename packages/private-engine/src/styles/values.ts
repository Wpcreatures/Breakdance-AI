import { BREAKPOINTS } from "../dsl/constants";
import type { DslPropValue, ResponsiveToken } from "../types";

export type UnitValue = {
  number: number | string;
  unit: string;
  style: string;
};

export function normalizeColor(value: string): string {
  if (/^#[0-9a-f]{3}$/i.test(value)) {
    const r = value[1];
    const g = value[2];
    const b = value[3];
    return `#${r}${r}${g}${g}${b}${b}FF`.toUpperCase();
  }
  if (/^#[0-9a-f]{6}$/i.test(value)) return `${value}FF`.toUpperCase();
  if (/^#[0-9a-f]{8}$/i.test(value)) return value.toUpperCase();
  return value;
}

export function parseUnit(value: string): UnitValue | null {
  const trimmed = value.trim();
  if (trimmed === "auto") return { number: "auto", unit: "custom", style: "auto" };
  const match = trimmed.match(/^(-?\d+(?:\.\d+)?)(px|%|em|rem|vh|vw|ms|s)?$/i);
  if (!match) return null;
  const unit = match[2] || "px";
  const number = Number(match[1]);
  return { number, unit, style: `${match[1]}${unit}` };
}

export function toResponsiveUnit(value: DslPropValue | undefined): Record<string, UnitValue> | undefined {
  if (!value) return undefined;
  const out: Record<string, UnitValue> = {};
  if (typeof value === "string") {
    const unit = parseUnit(value);
    if (unit) out.breakpoint_base = unit;
    return Object.keys(out).length ? out : undefined;
  }
  for (const [bp, raw] of Object.entries(value as ResponsiveToken)) {
    if (!raw) continue;
    const unit = parseUnit(raw);
    const key = BREAKPOINTS[bp as keyof typeof BREAKPOINTS];
    if (unit && key) out[key] = unit;
  }
  return Object.keys(out).length ? out : undefined;
}

export function toResponsiveScalar(value: DslPropValue | undefined): Record<string, string> | undefined {
  if (!value) return undefined;
  const out: Record<string, string> = {};
  if (typeof value === "string") return { breakpoint_base: value };
  for (const [bp, raw] of Object.entries(value as ResponsiveToken)) {
    const key = BREAKPOINTS[bp as keyof typeof BREAKPOINTS];
    if (raw && key) out[key] = raw;
  }
  return Object.keys(out).length ? out : undefined;
}

export function buildPadding(py?: DslPropValue, px?: DslPropValue) {
  const pyUnits = toResponsiveUnit(py);
  const pxUnits = toResponsiveUnit(px);
  const out: Record<string, Record<string, UnitValue>> = {};
  for (const [bp, unit] of Object.entries(pyUnits || {})) {
    out[bp] ||= {};
    out[bp].top = unit;
    out[bp].bottom = unit;
  }
  for (const [bp, unit] of Object.entries(pxUnits || {})) {
    out[bp] ||= {};
    out[bp].left = unit;
    out[bp].right = unit;
  }
  return Object.keys(out).length ? out : undefined;
}

function hexToRgb(hex: string) {
  const normalized = normalizeColor(hex).replace("#", "").slice(0, 6);
  return {
    red: parseInt(normalized.slice(0, 2), 16),
    green: parseInt(normalized.slice(2, 4), 16),
    blue: parseInt(normalized.slice(4, 6), 16),
    alpha: 1
  };
}

export function parseBackground(value?: DslPropValue) {
  if (!value || typeof value !== "string") return undefined;
  if (value.startsWith("grad(")) {
    const inner = value.slice(5, -1);
    const [degreeRaw, start, end] = inner.split(",").map(part => part.trim());
    const degree = Number(degreeRaw || 135);
    const startRgb = hexToRgb(start || "#000000");
    const endRgb = hexToRgb(end || "#ffffff");
    return {
      type: "gradient",
      gradient: {
        type: "linear",
        degree,
        points: [
          { ...startRgb, left: 0 },
          { ...endRgb, left: 100 }
        ],
        value: `linear-gradient(${degree}deg, rgba(${startRgb.red}, ${startRgb.green}, ${startRgb.blue}, 1) 0%, rgba(${endRgb.red}, ${endRgb.green}, ${endRgb.blue}, 1) 100%)`
      }
    };
  }
  return { color: normalizeColor(value) };
}
