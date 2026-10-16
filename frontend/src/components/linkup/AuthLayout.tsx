import type { ReactNode } from "react";
import { MatchArt } from "./MatchArt";

/** The three steps of the attendee flow (UC2, UC4, UC5), shown on the log in and sign up pages. */
const STEPS = ["Create your profile", "Register for an event", "Meet your matches"];

/** Log In and Sign Up (UC1): no menu bar before logging in. The left half carries the brand and
 *  shows what LinkUp does (people matched by what they share); the right half is the form, in one
 *  narrow column on white. The left half stays in place while a long form scrolls. */
export function AuthLayout({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-[minmax(0,46fr)_minmax(0,54fr)]">
      {/* The colour fills the whole height of the page; its content stays in view while a long form scrolls */}
      <aside aria-label="About LinkUp" className="bg-[linear-gradient(160deg,var(--color-hero-from)_35%,var(--color-hero-to))]">
        {/* One column of content, centred in the half on very wide screens */}
        <div className="mx-auto flex w-full max-w-[640px] flex-col px-6 py-5 sm:px-10 lg:sticky lg:top-0 lg:h-screen lg:py-10 xl:px-14">
          <img src="./logo.svg" alt="LinkUp" className="h-9 w-fit lg:h-12" />

          <div className="my-auto hidden py-8 lg:block">
            <p className="max-w-[480px] font-display text-[36px] font-bold leading-[42px] tracking-[-0.015em] text-white xl:text-[42px] xl:leading-[48px]">
              Meet the right people at every event.
            </p>
            <p className="mt-4 max-w-[440px] text-[16px] leading-[26px] text-hero-muted">
              LinkUp ranks the attendees at your event by the skills, interests and networking goals you share.
            </p>
            <MatchArt className="mt-9 max-w-[480px]" />
          </div>

          <ol className="hidden grid-cols-3 gap-4 border-t border-white/10 pt-6 lg:grid [@media(max-height:780px)]:lg:hidden">
            {STEPS.map((step, i) => (
              <li key={step} className="flex items-start gap-2.5">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/10 text-[12px] font-bold text-white">
                  {i + 1}
                </span>
                <span className="text-[14px] font-semibold leading-5 text-white">{step}</span>
              </li>
            ))}
          </ol>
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
