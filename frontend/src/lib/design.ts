import { useSearchParams } from "react-router-dom";

/** Temporary: eight Graphite variations to choose from (?design=...). After the choice,
 *  this file and the unused versions are deleted. Source: scratchpad/themes11.py. */
export const DESIGNS = ["charcoal-sky", "charcoal-coral", "charcoal-amber", "charcoal-rose", "black-sky", "black-peach", "black-gold", "black-silver"] as const;
export type Design = (typeof DESIGNS)[number];

export function useDesign(): Design {
  const [params] = useSearchParams();
  const d = params.get("design");
  return (DESIGNS as readonly string[]).includes(d ?? "") ? (d as Design) : "charcoal-sky";
}
