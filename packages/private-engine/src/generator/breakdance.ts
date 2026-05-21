import { BREAKPOINTS, ELEMENT_CLASSES } from "../dsl/constants";
import type { BreakdanceElement, BreakdancePage, DslDocument, DslNode, DslPropValue } from "../types";
import { buildPadding, normalizeColor, parseBackground, parseUnit, toResponsiveScalar, toResponsiveUnit } from "../styles/values";

function setIfValue(target: Record<string, unknown>, key: string, value: unknown) {
  if (value !== undefined && value !== null && !(typeof value === "object" && Object.keys(value as object).length === 0)) {
    target[key] = value;
  }
}

function typographyFrom(node: DslNode) {
  const customTypography: Record<string, unknown> = {};
  setIfValue(customTypography, "fontSize", toResponsiveUnit(node.props.size));
  setIfValue(customTypography, "lineHeight", toResponsiveUnit(node.props.lh));
  setIfValue(customTypography, "fontWeight", toResponsiveScalar(node.props.weight));
  if (typeof node.props.font === "string") {
    customTypography.fontFamily = { breakpoint_base: `gfont-${node.props.font.toLowerCase().replace(/\s+/g, "-")}` };
  }

  const typography: Record<string, unknown> = {};
  if (typeof node.props.color === "string") typography.color = { breakpoint_base: normalizeColor(node.props.color) };
  if (typeof node.props.align === "string") typography.text_align = { breakpoint_base: node.props.align };
  if (Object.keys(customTypography).length) {
    typography.typography = { custom: { customTypography } };
  }
  return Object.keys(typography).length ? typography : undefined;
}

function spacingFrom(node: DslNode) {
  const spacing: Record<string, unknown> = {};
  setIfValue(spacing, "margin_top", toResponsiveUnit(node.props.mt));
  setIfValue(spacing, "margin_bottom", toResponsiveUnit(node.props.mb));
  return Object.keys(spacing).length ? spacing : undefined;
}

function sectionProperties(node: DslNode) {
  const design: Record<string, unknown> = {
    layout_v2: {
      layout: "vertical",
      v_align: { breakpoint_base: "center" }
    }
  };
  setIfValue(design, "background", parseBackground(node.props.bg));
  const padding = buildPadding(node.props.py, node.props.px);
  if (padding) design.spacing = { padding };
  design.size = { width: { breakpoint_base: "contained" } };
  return { design };
}

function columnsProperties(node: DslNode) {
  const design: Record<string, unknown> = {};
  const spacing: Record<string, unknown> = {};
  const gap = typeof node.props.gap === "string" ? parseUnit(node.props.gap) : undefined;
  if (gap) spacing.column_gap = gap;
  if (Object.keys(spacing).length) design.spacing = spacing;
  const layout: Record<string, unknown> = {};
  if (typeof node.props.stack === "string") {
    layout.stack_vertically = BREAKPOINTS[node.props.stack as keyof typeof BREAKPOINTS] || node.props.stack;
  }
  if (Object.keys(layout).length) design.layout = layout;
  return Object.keys(design).length ? { design } : null;
}

function columnProperties(widthPercent?: number) {
  if (!widthPercent) return null;
  return {
    design: {
      size: {
        width: { unit: "%", number: widthPercent, style: `${widthPercent}%` }
      }
    }
  };
}

function headingProperties(node: DslNode) {
  const design: Record<string, unknown> = {};
  setIfValue(design, "typography", typographyFrom(node));
  setIfValue(design, "spacing", spacingFrom(node));
  return {
    content: { content: { text: node.text || "Heading", tags: node.tag || "h2" } },
    ...(Object.keys(design).length ? { design } : {})
  };
}

function textProperties(node: DslNode) {
  const design: Record<string, unknown> = {};
  setIfValue(design, "typography", typographyFrom(node));
  setIfValue(design, "spacing", spacingFrom(node));
  return {
    content: { content: { text: node.text || "Text" } },
    ...(Object.keys(design).length ? { design } : {})
  };
}

function buttonProperties(node: DslNode) {
  const customTypography: Record<string, unknown> = {};
  setIfValue(customTypography, "fontSize", toResponsiveUnit(node.props.size));
  setIfValue(customTypography, "fontWeight", toResponsiveScalar(node.props.weight));
  const custom: Record<string, unknown> = {
    background: typeof node.props.bg === "string" ? normalizeColor(node.props.bg) : "#FFFFFFFF",
    background_hover: typeof node.props.hoverBg === "string" ? normalizeColor(node.props.hoverBg) : undefined,
    color: typeof node.props.color === "string" ? normalizeColor(node.props.color) : "#111827FF",
    corners: "custom"
  };
  const radius = typeof node.props.radius === "string" ? parseUnit(node.props.radius) : parseUnit("12px");
  if (radius) custom.corner_radius = { breakpoint_base: radius };
  const padding = buildPadding(node.props.py || "14px", node.props.px || "28px");
  custom.size = { size: { breakpoint_base: "custom" }, ...(padding ? { padding } : {}) };
  if (Object.keys(customTypography).length) custom.typography = { typography: { custom: { customTypography } } };

  return {
    content: {
      content: {
        text: node.text || "Button",
        link: { type: "url", url: node.href || "#", openInNewTab: false }
      }
    },
    design: {
      button: {
        style: node.variant === "text" ? "text" : "custom",
        custom_type: "custom",
        custom
      }
    }
  };
}

function imageProperties(node: DslNode) {
  const src = typeof node.props.src === "string" ? node.props.src : "placeholder:image";
  const alt = typeof node.props.alt === "string" ? node.props.alt : "";
  const design: Record<string, unknown> = {};
  const image: Record<string, unknown> = {};
  setIfValue(image, "width", toResponsiveUnit(node.props.width || "100%"));
  if (Object.keys(image).length) design.image = image;
  const radius = typeof node.props.radius === "string" ? parseUnit(node.props.radius) : undefined;
  if (radius) design.borders = { radius: { breakpoint_base: { all: radius, editMode: "all" } } };

  return {
    content: {
      content: {
        image: { id: -1, type: "external_image", url: src, alt, caption: "" },
        caption_type: "none",
        link_type: "none",
        loading: "lazy"
      }
    },
    ...(Object.keys(design).length ? { design } : {})
  };
}

function genericProperties(node: DslNode) {
  const content: Record<string, unknown> = {};
  if (node.text) content.text = node.text;
  if (node.href) content.link = { type: "url", url: node.href, openInNewTab: false };
  for (const [key, value] of Object.entries(node.props)) {
    if (["src", "alt"].includes(key)) continue;
    content[key] = value;
  }
  return Object.keys(content).length ? { content: { content } } : null;
}

function ratioFor(columns: DslNode): number[] {
  const ratio = columns.props.ratio;
  if (typeof ratio !== "string") return [];
  return ratio.split("/").map(Number).filter(Number.isFinite);
}

function buildElement(node: DslNode, idFactory: () => number, parentId: number, columnWidth?: number): BreakdanceElement {
  const id = idFactory();
  const type = ELEMENT_CLASSES[node.type];
  if (!type) throw new Error(`Unsupported DSL node type: ${node.type}`);

  let properties: Record<string, unknown> | null = null;
  if (node.type === "section") properties = sectionProperties(node);
  if (node.type === "columns") properties = columnsProperties(node);
  if (node.type === "column") properties = columnProperties(columnWidth);
  if (node.type === "heading") properties = headingProperties(node);
  if (node.type === "text") properties = textProperties(node);
  if (node.type === "button") properties = buttonProperties(node);
  if (node.type === "image") properties = imageProperties(node);
  if (properties === null && (node.text || node.href || Object.keys(node.props).length)) properties = genericProperties(node);

  const widths = node.type === "columns" ? ratioFor(node) : [];
  const children = node.children.map((child, index) => buildElement(child, idFactory, id, widths[index]));
  return { id, data: { type, properties }, children, _parentId: parentId };
}

export function generateBreakdancePage(doc: DslDocument): BreakdancePage {
  let nextId = 1000;
  const idFactory = () => nextId++;
  const first = doc.children[0];
  if (!first) throw new Error("DSL document has no root element");
  return { element: buildElement(first, idFactory, 1) };
}

