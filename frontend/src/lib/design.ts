import { useSearchParams } from "react-router-dom";

/** Temporary: four card colours to choose from (?design=...). After the choice,
 *  this file and the unused versions are deleted. Source: scratchpad/themes8.py. */
export const DESIGNS = ["slate", "denim", "teal", "graphite"] as const;
export type Design = (typeof DESIGNS)[number];

export function useDesign(): Design {
  const [params] = useSearchParams();
  const d = params.get("design");
  return (DESIGNS as readonly string[]).includes(d ?? "") ? (d as Design) : "slate";
}
