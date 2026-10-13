import { useSearchParams } from "react-router-dom";

/** Temporary: Graphite design in eight colours to choose from (?design=...). After the choice,
 *  this file and the unused versions are deleted. Source: scratchpad/themes12.py. */
export const DESIGNS = ["ocean", "indigo", "teal", "emerald", "plum", "wine", "forest", "copper"] as const;
export type Design = (typeof DESIGNS)[number];

export function useDesign(): Design {
  const [params] = useSearchParams();
  const d = params.get("design");
  return (DESIGNS as readonly string[]).includes(d ?? "") ? (d as Design) : "ocean";
}
