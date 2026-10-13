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

/** Temporary: eight page layouts for the Suggestions page to choose from (?layout=...).
 *  After the choice, only the chosen layout stays. */
export const LAYOUTS = ["badges", "spotlight", "podium", "list", "banner", "breakdown", "split", "filters"] as const;
export type Layout = (typeof LAYOUTS)[number];

export function useLayout(): Layout {
  const [params] = useSearchParams();
  const l = params.get("layout");
  return (LAYOUTS as readonly string[]).includes(l ?? "") ? (l as Layout) : "badges";
}
