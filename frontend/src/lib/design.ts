import { useSearchParams } from "react-router-dom";

/** Temporary: six colour variations to choose from (?design=a1 ... b3).
 *  a = slate page with sky, b = warm grey page with aqua.
 *  1 = dark cards, 2 = light cards, 3 = light cards with a dark badge band.
 *  After the choice, this file and the unused colour sets are deleted. */
const DESIGNS = ["a1", "a2", "a3", "b1", "b2", "b3"] as const;
export type Design = (typeof DESIGNS)[number];

export function useDesign(): Design {
  const [params] = useSearchParams();
  const d = params.get("design");
  return (DESIGNS as readonly string[]).includes(d ?? "") ? (d as Design) : "a1";
}
