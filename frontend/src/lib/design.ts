import { useSearchParams } from "react-router-dom";

/** Temporary: three page designs to choose from (?design=a, b or c).
 *  After the choice, this file and the two unused versions are deleted. */
export type Design = "a" | "b" | "c";

export function useDesign(): Design {
  const [params] = useSearchParams();
  const d = params.get("design");
  return d === "b" || d === "c" ? d : "a";
}
