import { useSearchParams } from "react-router-dom";

/** Temporary: six page colours for option 6 to choose from (?design=...). After the choice,
 *  this file and the unused versions are deleted. Source: scratchpad/themes14.py. */
export const DESIGNS = ["cloud", "mist", "silver", "steel", "ice", "pearl"] as const;
export type Design = (typeof DESIGNS)[number];

export function useDesign(): Design {
  const [params] = useSearchParams();
  const d = params.get("design");
  return (DESIGNS as readonly string[]).includes(d ?? "") ? (d as Design) : "cloud";
}
