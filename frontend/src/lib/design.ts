import { useSearchParams } from "react-router-dom";

/** Temporary: six dark colour families to choose from (?design=...). After the choice,
 *  this file and the unused versions are deleted. Source: scratchpad/themes9.py. */
export const DESIGNS = ["slate", "navy", "teal", "graphite", "forest", "cocoa"] as const;
export type Design = (typeof DESIGNS)[number];

export function useDesign(): Design {
  const [params] = useSearchParams();
  const d = params.get("design");
  return (DESIGNS as readonly string[]).includes(d ?? "") ? (d as Design) : "slate";
}
