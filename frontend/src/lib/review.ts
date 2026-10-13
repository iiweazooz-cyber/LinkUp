import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { setReviewStage } from "@/api/store";

/** Review states for screenshots: ?state=before (before registering for the current event)
 *  and ?state=noprofile (a first-time attendee). Read once, when the page opens. */
export function useReviewStage() {
  const [params] = useSearchParams();
  const state = params.get("state");
  useState(() => {
    if (state === "before" || state === "noprofile") setReviewStage(state);
    if (state === "noevents") setReviewStage("before"); // no open events, so no current event either
    return null;
  });
  return state;
}
