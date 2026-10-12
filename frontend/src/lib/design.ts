import { useSearchParams } from "react-router-dom";

/** Temporary: palettes and layouts to choose from.
 *  ?design=sky | lilac | butter | peach   (bright page, dark or a little dark cards)
 *  ?layout=top | side                      (menu bar on top, or a menu on the left)
 *  After the choice, this file and the unused options are deleted. */
const DESIGNS = ["sky", "lilac", "butter", "peach"] as const;
export type Design = (typeof DESIGNS)[number];
export type Layout = "top" | "side";

export function useDesign(): Design {
  const [params] = useSearchParams();
  const d = params.get("design");
  return (DESIGNS as readonly string[]).includes(d ?? "") ? (d as Design) : "sky";
}

export function useLayout(): Layout {
  const [params] = useSearchParams();
  return params.get("layout") === "side" ? "side" : "top";
}
