import type { ReactNode } from "react";
import { usePageTitle } from "@/lib/title";
import { AuthArt } from "./AuthArt";

/** Log In and Sign Up (UC1): no menu bar before logging in. The left half carries the brand and
 *  shows what LinkUp gives you (ranked connection suggestions at your event); the right half is
 *  the form, in one narrow column on white. The left half stays in place while a long form scrolls. */
export function AuthLayout({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  usePageTitle(title);
  return (
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-[minmax(0,46fr)_minmax(0,54fr)]">
      {/* The colour fills the whole height of the page; its content stays in view while a long form scrolls.
          overflow-clip, not overflow-hidden: hidden would stop the content from staying in view. */}
      <aside
        aria-label="About LinkUp"
        className="relative overflow-clip bg-[linear-gradient(160deg,var(--color-hero-from)_30%,var(--color-hero-to))]"
      >
        {/* Light and texture: a soft sky glow, a hint of the interest green, a dot grid that fades out */}
        <div aria-hidden className="pointer-events-none absolute inset-0 hidden lg:block">
          <div className="absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-meter/20 blur-3xl" />
          <div className="absolute -bottom-48 -left-32 h-[460px] w-[460px] rounded-full bg-interest-fg/10 blur-3xl" />
          <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.09)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_55%,black,transparent)]" />
        </div>

        <div className="relative mx-auto flex w-full max-w-[640px] flex-col px-6 py-5 sm:px-10 lg:sticky lg:top-0 lg:h-screen lg:py-10 xl:px-14">
          <img src="./logo.svg" alt="LinkUp" className="h-9 w-fit lg:h-12" />

          <div className="my-auto hidden pt-8 lg:block">
            <p className="max-w-[480px] font-display text-[36px] font-bold leading-[42px] tracking-[-0.015em] text-white xl:text-[42px] xl:leading-[48px]">
              Meet the right people at every event.
            </p>
            <p className="mt-4 max-w-[440px] text-[16px] leading-[26px] text-hero-muted">
              LinkUp ranks the attendees at your event by the skills, interests and networking goals you share.
            </p>
            <AuthArt className="mt-10 max-w-[520px] [@media(max-height:860px)]:-mb-[92px] [@media(max-height:860px)]:mt-6 [@media(max-height:860px)]:origin-top [@media(max-height:860px)]:scale-[0.8]" />
          </div>
        </div>
      </aside>

      <main className="flex justify-center px-6 py-12 lg:min-h-screen lg:items-center lg:py-16">
        <div className="w-full max-w-md">
          <h1 className="font-display text-[32px] font-bold leading-[40px] tracking-[-0.01em] text-page-ink">{title}</h1>
          <p className="mt-2 text-[15px] text-page-muted">{note}</p>
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
