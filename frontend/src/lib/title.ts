import { useEffect } from "react";

/** The browser tab names the page, e.g. "Connection suggestions – LinkUp" (WCAG 2.4.2 Page Titled). */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} – LinkUp`;
  }, [title]);
}
