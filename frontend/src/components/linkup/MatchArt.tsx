import { UserRound } from "lucide-react";
import { cn } from "@/lib/format";
import { Chip, type ChipTone } from "./bits";
import { cardClasses } from "./events";

/** The idea of LinkUp in one picture, for the log in and sign up pages: your badge next to another
 *  attendee's, in the same card style as the app, with the skills, interests and networking goals you
 *  share joined by a line in the category colour (the colours of the shared tags on the suggestions
 *  page). An illustration only: no real person and no score. The lines fill like the match bars do. */
const ROWS: { you: string; them: string; tone: ChipTone; shared: boolean }[] = [
  { you: "Python", them: "Python", tone: "skill", shared: true },
  { you: "Figma", them: "SQL", tone: "skill", shared: false },
  { you: "FinTech", them: "FinTech", tone: "interest", shared: true },
  { you: "Gaming", them: "Robotics", tone: "interest", shared: false },
  { you: "Mentorship", them: "Mentorship", tone: "goal", shared: true },
];
const LINE: Record<ChipTone, string> = { skill: "bg-skill-fg", interest: "bg-interest-fg", goal: "bg-goal-fg" };
const LEGEND: { tone: ChipTone; label: string }[] = [
  { tone: "skill", label: "Skills" },
  { tone: "interest", label: "Interests" },
  { tone: "goal", label: "Networking goals" },
];

export function MatchArt({ className }: { className?: string }) {
  let lit = 0;
  return (
    <div
      role="img"
      aria-label="Example: your badge and another attendee's, sharing a skill, an interest and a networking goal."
      className={className}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_52px_minmax(0,1fr)]">
        <Badge label="You" mine tags={ROWS.map((r) => ({ name: r.you, tone: r.tone, shared: r.shared }))} />

        {/* The lines between the badges, one per shared tag, drawn over the card edges */}
        <div className="relative z-10 flex flex-col gap-2 pt-[60px]">
          {ROWS.map((r) => (
            <div key={r.you + r.them} className="relative h-7">
              {r.shared && (
                <span
                  className={cn("meter-fill absolute -inset-x-3.5 top-[13px] h-0.5 rounded-full", LINE[r.tone])}
                  style={{ animationDelay: `${0.3 + lit++ * 0.25}s` }}
                />
              )}
            </div>
          ))}
        </div>

        <Badge label="Your match" tags={ROWS.map((r) => ({ name: r.them, tone: r.tone, shared: r.shared }))} />
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-hero-muted">
          {LEGEND.map((l) => (
            <li key={l.tone} className="flex items-center gap-1.5">
              <span className={cn("h-2 w-2 rounded-full", LINE[l.tone])} />
              {l.label}
            </li>
          ))}
        </ul>
        <span className="rounded-full bg-meter/15 px-2.5 py-1 text-[12px] font-bold text-band-fg">3 in common</span>
      </div>
    </div>
  );
}

/** One attendee badge, in the app's card style: a band with the person, then their tags,
 *  lined up against the inner edge so the lines can reach them. */
function Badge({ label, mine = false, tags }: { label: string; mine?: boolean; tags: { name: string; tone: ChipTone; shared: boolean }[] }) {
  return (
    <div className={cardClasses}>
      <div className="flex h-12 items-center gap-2.5 bg-band px-3.5">
        <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full", mine ? "bg-meter text-rank-fg" : "bg-chip text-band-fg")}>
          <UserRound size={16} />
        </span>
        <span className="truncate font-display text-[15px] font-bold text-ink">{label}</span>
      </div>
      <div className={cn("flex flex-col gap-2 py-3", mine ? "items-end pr-3.5 pl-2" : "items-start pl-3.5 pr-2")}>
        {tags.map((t) => (
          <Chip key={t.name} tone={t.tone} shared={t.shared}>
            {t.name}
          </Chip>
        ))}
      </div>
    </div>
  );
}
