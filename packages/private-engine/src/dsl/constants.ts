export const BREAKPOINTS = {
  base: "breakpoint_base",
  tl: "breakpoint_tablet_landscape",
  tp: "breakpoint_tablet_portrait",
  pl: "breakpoint_phone_landscape",
  pp: "breakpoint_phone_portrait"
} as const;

export const ALIASES: Record<string, string> = {
  sec: "section",
  section: "section",
  cols: "columns",
  columns: "columns",
  col: "column",
  column: "column",
  h: "heading",
  heading: "heading",
  p: "text",
  text: "text",
  btn: "button",
  button: "button",
  img: "image",
  image: "image"
};

export const ELEMENT_CLASSES: Record<string, string> = {
  section: "EssentialElements\\Section",
  columns: "EssentialElements\\Columns",
  column: "EssentialElements\\Column",
  heading: "EssentialElements\\Heading",
  text: "EssentialElements\\Text",
  button: "EssentialElements\\Button",
  image: "EssentialElements\\Image"
};
