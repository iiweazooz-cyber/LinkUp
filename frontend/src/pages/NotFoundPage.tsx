import { Link } from "react-router-dom";
import { CURRENT_USER, homeOf } from "@/api/session";
import { usePageTitle } from "@/lib/title";
import { buttonClasses } from "@/components/ui/button";

/** Any link that matches no page. No menu bar: the page may be opened by someone not logged in. */
export function NotFoundPage() {
  usePageTitle("Page not found");
  return (
    <main className="grid min-h-screen place-items-center px-6 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-line bg-surface px-8 py-12 text-center shadow-[0_2px_6px_rgba(0,0,0,0.12)]">
        <img src="./logo.svg" alt="LinkUp" className="mx-auto h-10" />
        <h1 className="mt-8 font-display text-[24px] font-bold leading-8 text-ink">Page not found</h1>
        <p className="mx-auto mt-2 max-w-sm text-[15px] text-body">The link may be wrong, or the page no longer exists.</p>
        <Link to={CURRENT_USER ? homeOf(CURRENT_USER) : "/login"} className={buttonClasses("primary", "md", "mt-6")}>
          Go to Home
        </Link>
      </div>
    </main>
  );
}
