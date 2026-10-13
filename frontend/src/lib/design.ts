import { useSearchParams } from "react-router-dom";

/** Temporary: eight colour palettes to choose from (?design=...). After the choice,
 *  this file and the unused palettes are deleted. Generated names: see scratchpad/themes4.py. */
export const DESIGNS = ["midnight", "charcoal", "plum", "graphite", "sky", "lilac", "butter", "peach"] as const;
export type Design = (typeof DESIGNS)[number];

export function useDesign(): Design {
  const [params] = useSearchParams();
  const d = params.get("design");
  return (DESIGNS as readonly string[]).includes(d ?? "") ? (d as Design) : "midnight";
}
