import { Link2, Send, UserRound } from "lucide-react";
import type { CSSProperties } from "react";
import type { PersonView, SharedItems } from "@/api/store";
import { cn } from "@/lib/format";
import { ProfileRows } from "./AttendeeBadge";
import { type ChipTone } from "./bits";
import { cardClasses } from "./events";
import { buttonClasses } from "@/components/ui/button";

/** The picture on the log in and sign up pages: a fan of connection suggestions, drawn with the
 *  same cards as the suggestions page (rank and match bar in the band, shared tags in colour,
 *  Send request), with a note of why the first one is on top: three tags in common. An
 *  illustration only: no real person, no name and no score. The cards fan out once when the page opens. */
const EXAMPLE: PersonView = {
  userId: 0,
  firstName: "",
  lastName: "",
  skills: ["Python", "SQL"],
  interests: ["FinTech", "Startups"],
  networkingGoals: ["Mentorship"],
};
const EXAMPLE_SHARED: SharedItems = { skills: ["Python"], interests: ["FinTech"], networkingGoals: ["Mentorship"], total: 3 };

export function AuthArt({ className }: { className?: string }) {
  return (
    <div
      role="img"
      aria-label="Example: your connection suggestions at an event, ranked by the skills, interests and networking goals you share."
      className={cn("relative h-[452px]", className)}
    >
      <BackCard rank={3} style={{ left: "0%", top: 46, ["--r" as string]: "-9deg", ["--o" as string]: 0.55, animationDelay: "0.15s" }} />
      <BackCard rank={2} style={{ right: "0%", top: 14, ["--r" as string]: "8deg", ["--o" as string]: 0.75, animationDelay: "0.05s" }} />

      {/* Your top suggestion, in front */}
      <div className="fan-in absolute inset-x-[15%] top-[34px]" style={{ ["--r" as string]: "0deg", ["--o" as string]: 1 } as CSSProperties}>
        <div className={cn(cardClasses, "shadow-[0_40px_70px_-24px_rgba(0,0,0,0.75)]")}>
          <div className="flex h-11 items-center justify-between bg-band px-4">
            <span className="grid h-7 min-w-7 place-items-center rounded-full bg-rank-bg px-2 text-[13px] font-bold text-rank-fg">#1</span>
            <span className="text-[13px] font-semibold text-band-fg">Top match</span>
          </div>
          <div className="h-1.5 bg-track">
            <div className="meter-fill h-full w-[84%] rounded-r-full bg-meter" style={{ animationDelay: "0.5s" }} />
          </div>
          <div className="px-4 pb-4 pt-3.5">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-meter text-rank-fg">
                <UserRound size={18} />
              </span>
              <div className="min-w-0">
                <p className="font-display text-[16px] font-bold leading-5 text-ink">Your best match</p>
                <p className="text-[12px] text-muted">Registered at your event</p>
              </div>
            </div>
            {/* The same rows as on the suggestions page; the shared tags are in colour */}
            <ProfileRows person={EXAMPLE} shared={EXAMPLE_SHARED} />
          </div>
          <div className="border-t border-line px-4 py-3">
            <span className={buttonClasses("primary", "sm", "pointer-events-none w-full")}>
              <Send size={15} />
              Send request
            </span>
          </div>
        </div>
      </div>

      {/* Why it is the top match: the three tags they share */}
      <div className="fan-in absolute right-[3%] top-[124px]" style={{ ["--r" as string]: "-4deg", ["--o" as string]: 1, animationDelay: "0.7s" } as CSSProperties}>
        <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#173352] px-3 text-[14px] font-bold text-band-fg shadow-[0_14px_30px_-10px_rgba(0,0,0,0.6)] ring-1 ring-meter/40">
          <Link2 size={15} strokeWidth={2.75} />
          {EXAMPLE_SHARED.total} in common
        </span>
      </div>
    </div>
  );
}

/** A suggestion further down the list (rank 2 or 3): the same card, its content only hinted. */
function BackCard({ rank, style }: { rank: number; style: CSSProperties }) {
  return (
    <div className="fan-in absolute w-[56%]" style={style}>
      <div className={cn(cardClasses, "shadow-[0_24px_50px_-20px_rgba(0,0,0,0.6)]")}>
        <div className="flex h-11 items-center justify-between bg-band px-4">
          <span className="h-7 w-7 rounded-full bg-white/15" />
          <span className="h-2 w-16 rounded-full bg-white/15" />
        </div>
        <div className="h-1.5 bg-track">
          <div className="h-full rounded-r-full bg-meter/60" style={{ width: rank === 2 ? "68%" : "55%" }} />
        </div>
        <div className="space-y-3 px-4 pb-6 pt-4">
          <div className="flex items-center gap-3">
            <span className="h-10 w-10 rounded-full bg-chip" />
            <span className="h-2.5 w-28 rounded-full bg-white/15" />
          </div>
          {(["skill", "interest", "goal"] as ChipTone[]).map((t) => (
            <div key={t} className="flex gap-1.5">
              <span className="h-6 w-16 rounded-full bg-white/10" />
              <span className="h-6 w-12 rounded-full bg-white/10" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
