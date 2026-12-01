import { initials } from "@/lib/format";
import { NetworkArt } from "./NetworkArt";

/** The greeting at the top of both home pages (attendee and organizer), so the two match.
 *  On a new account's first log in, from the confirmation link, it says "Welcome", after that "Welcome back". */
export function HomeHero({ firstName, lastName, note, newAccount = false }: { firstName: string; lastName: string; note: string; newAccount?: boolean }) {
  return (
    <section className="relative mt-1 overflow-hidden rounded-3xl bg-[linear-gradient(115deg,var(--color-hero-from)_30%,var(--color-hero-to))] px-7 py-9 sm:px-10">
      <div className="relative z-10 max-w-[520px]">
        <h1 className="font-display text-[34px] font-bold leading-[42px] tracking-[-0.01em] text-white">
          {newAccount ? "Welcome" : "Welcome back"}, {firstName}
        </h1>
        <p className="mt-2 text-[16px] leading-6 text-hero-muted">{note}</p>
      </div>
      <NetworkArt
        initials={initials(firstName, lastName)}
        className="pointer-events-none absolute right-8 top-0 hidden h-full lg:block"
      />
    </section>
  );
}
