import { useSearchParams } from "react-router-dom";

/** Temporary: four colour sets to choose from (?design=c, p, w or e).
 *  c = Charcoal & Coral, p = Plum & Pink, w = Wine & Gold, e = Espresso & Rose.
 *  After the choice, this file and the unused colour sets are deleted. */
const DESIGNS = ["c", "p", "w", "e"] as const;
export type Design = (typeof DESIGNS)[number];

export function useDesign(): Design {
  const [params] = useSearchParams();
  const d = params.get("design");
  return (DESIGNS as readonly string[]).includes(d ?? "") ? (d as Design) : "c";
}
