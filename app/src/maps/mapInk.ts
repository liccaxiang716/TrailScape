import type { CSSProperties } from "react";

/** Shared by the geographic map, the terrain renderer and the printable guide. */
export const mapInk = {
  route: "#334C78",
  casing: "#FAFBF6",
  start: "#245C56",
  finish: "#23363D",
  discovery: "#735169",
  water: "#78A7AA",
  trail: "#62736D",
} as const;

export const mapInkStyle = Object.fromEntries(
  Object.entries(mapInk).map(([role, color]) => [`--map-${role}`, color]),
) as CSSProperties;
