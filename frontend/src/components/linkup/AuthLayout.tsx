import type { ReactNode } from "react";
import { NetworkArt } from "./NetworkArt";

/** Log In and Sign Up (UC1): no menu bar before logging in. The left half carries the brand
 *  (logo, what LinkUp does, the same network drawing as the home banner); the right half is the
 *  form, in one narrow column on white. The left half stays in place while a long form scrolls. */
export function AuthLayout({
  title,
  note,
  children,
}: {
  title: string;
  note: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-[minmax(0,46fr)_minmax(0,54fr)]">
      {/* The colour fills the whole height of the page; its content stays in view while a long form scrolls */}
      <aside
        aria-label="About LinkUp"
        className="bg-[linear-gradient(160deg,var(--color-hero-from)_35%,var(--color-hero-to))]"
      >
        <div className="flex flex-col px-6 py-5 sm:px-10 lg:sticky lg:top-0 lg:h-screen lg:px-14 lg:py-12">
          <img src="./logo.svg" alt="LinkUp" className="h-9 w-fit lg:h-12" />
          <div className="my-auto hidden pt-10 lg:block">
            <p className="max-w-[460px] font-display text-[40px] font-bold leading-[46px] tracking-[-0.01em] text-white">
              Meet the right people at every event.
            </p>
            <p className="mt-4 max-w-[420px] text-[17px] leading-7 text-hero-muted">
              LinkUp suggests who to meet at your event from your skills,
              interests and networking goals.
            </p>
            <NetworkArt initials="You" className="mt-12 w-full max-w-[520px]" />
          </div>
        </div>
      </aside>

      <main className="flex justify-center px-6 py-12 lg:min-h-screen lg:items-center lg:py-16">
        <div className="w-full max-w-md">
          <h1 className="font-display text-[32px] font-bold leading-[40px] tracking-[-0.01em] text-page-ink">
            {title}
          </h1>
          <p className="mt-2 text-[15px] text-page-muted">{note}</p>
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
