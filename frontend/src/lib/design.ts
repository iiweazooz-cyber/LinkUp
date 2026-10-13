import { useSearchParams } from "react-router-dom";

/** Temporary: four accent colours for option 9 to choose from (?design=...). After the choice,
 *  this file and the unused palettes are deleted. Generated names: see scratchpad/themes6.py. */
export const DESIGNS = ["sky", "aqua", "coral", "amber"] as const;
export type Design = (typeof DESIGNS)[number];

export function useDesign(): Design {
  const [params] = useSearchParams();
  const d = params.get("design");
  return (DESIGNS as readonly string[]).includes(d ?? "") ? (d as Design) : "sky";
}
