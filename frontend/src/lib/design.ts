import { useSearchParams } from "react-router-dom";

/** Temporary: eight bright-page options to choose from (?design=...). After the choice,
 *  this file and the unused versions are deleted. Source: scratchpad/themes10.py. */
export const DESIGNS = ["navy", "charcoal", "teal", "forest", "wine", "espresso", "slate", "midnight"] as const;
export type Design = (typeof DESIGNS)[number];

export function useDesign(): Design {
  const [params] = useSearchParams();
  const d = params.get("design");
  return (DESIGNS as readonly string[]).includes(d ?? "") ? (d as Design) : "navy";
}
