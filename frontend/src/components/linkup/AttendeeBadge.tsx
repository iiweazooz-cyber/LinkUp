import { UserPlus } from "lucide-react";
import { Link } from "react-router-dom";
import type { SuggestionView } from "@/api/store";
import { cn, percent } from "@/lib/format";
import { useDesign } from "@/lib/design";
import { Button, buttonClasses } from "@/components/ui/button";
import { Avatar, ChipList, MatchRing, StatusPill, type ChipTone } from "./bits";

interface Props {
  suggestion: SuggestionView;
  onSend: (s: SuggestionView) => void;
}

/** The LinkUp signature element: each suggested attendee is shown as a conference name badge. */
export function AttendeeBadge({ suggestion, onSend }: Props) {
  const design = useDesign();
  const { person, rank, similarityScore, shared } = suggestion;
  const pct = percent(similarityScore);
  const top = rank === 1;
  const inCommon = `${shared.total} in common with you`;

  return (
    // The top match gets a colour ring; the other badges have a plain border.
    <div className={top ? "rounded-[24px] bg-linear-to-br from-sky via-violet to-pink p-[2px]" : "rounded-[22px]"}>
      <article
        className={cn(
          "flex h-full flex-col overflow-hidden rounded-[22px] shadow-[0_16px_36px_-24px_rgba(76,60,160,0.45)]",
          design === "b" ? "bg-linear-to-br from-[#edf9ff] via-white to-[#fff0f7]" : "bg-surface",
          !top && "border border-line",
        )}
      >
        {design === "c" ? (
          <>
            {/* Colour band with the lanyard slot, rank and match ring */}
            <div className="relative flex h-[84px] items-center justify-end bg-linear-to-r from-sky via-violet to-pink px-5">
              <span aria-hidden className="absolute left-1/2 top-2.5 h-1.5 w-10 -translate-x-1/2 rounded-full bg-white/80" />
              <span className="absolute left-5 top-4">
                <RankPill rank={rank} light />
              </span>
              <MatchRing pct={pct} size={58} onColor />
            </div>
            <div className="px-5 pt-0">
              <div className="relative -mt-7 w-fit rounded-full bg-surface p-1">
                <Avatar firstName={person.firstName} lastName={person.lastName} size={48} />
              </div>
              <h3 className="mt-2 font-display text-[21px] font-bold leading-[26px] tracking-[-0.01em]">
                {person.firstName} {person.lastName}
              </h3>
              <p className="mt-0.5 text-[14px] font-medium text-muted">{inCommon}</p>
            </div>
          </>
        ) : (
          <>
            {design === "a" && <div aria-hidden className="h-1.5 bg-linear-to-r from-sky via-violet to-pink" />}
            <div className="flex items-center gap-3 px-5 pt-5">
              <Avatar firstName={person.firstName} lastName={person.lastName} size={48} />
              <div className="min-w-0 flex-1">
                <h3 className="truncate font-display text-[21px] font-bold leading-[26px] tracking-[-0.01em]">
                  {person.firstName} {person.lastName}
                </h3>
                <div className="mt-1 flex items-center gap-2">
                  <RankPill rank={rank} />
                  <span className="text-[14px] font-medium text-muted">{inCommon}</span>
                </div>
              </div>
              <MatchRing pct={pct} />
            </div>
          </>
        )}

        <dl className="flex-1 space-y-3 px-5 pb-5 pt-4">
          <Row label="Skills" items={person.skills} shared={shared.skills} tone="skill" />
          <Row label="Interests" items={person.interests} shared={shared.interests} tone="interest" />
          <Row label="Networking goals" items={person.networkingGoals} shared={shared.networkingGoals} tone="goal" />
        </dl>

        <footer className="flex h-[72px] items-center justify-between gap-3 border-t border-line px-5">
          <Footer suggestion={suggestion} onSend={onSend} />
        </footer>
      </article>
    </div>
  );
}

function RankPill({ rank, light = false }: { rank: number; light?: boolean }) {
  return (
    <span
      className={cn(
        "grid h-6 min-w-9 place-items-center rounded-full px-2 font-display text-[13px] font-bold",
        light ? "bg-white text-brand-dark" : "bg-linear-to-r from-sky via-violet to-pink text-white",
      )}
    >
      #{rank}
    </span>
  );
}

function Row({
  label,
  items,
  shared,
  tone,
}: {
  label: string;
  items: string[];
  shared: string[];
  tone: Exclude<ChipTone, "plain">;
}) {
  return (
    <div>
      <dt className="mb-1.5 text-[13px] font-semibold text-muted">{label}</dt>
      <dd>
        <ChipList items={items} shared={shared} tone={tone} />
      </dd>
    </div>
  );
}

function Footer({ suggestion, onSend }: Props) {
  const { action, person } = suggestion;

  if (action.kind === "none") {
    return (
      <Button variant="outline" className="w-full" onClick={() => onSend(suggestion)}>
        <UserPlus size={18} aria-hidden />
        Send request
      </Button>
    );
  }

  if (action.kind === "received" && action.status === "PENDING") {
    return (
      <>
        <span className="text-[14px] text-body">
          <span className="font-semibold text-ink">{person.firstName}</span> sent you a request
        </span>
        <Link to="/requests" className={buttonClasses("primary", "sm")}>
          Respond
        </Link>
      </>
    );
  }

  const note =
    action.status === "PENDING"
      ? `Waiting for ${person.firstName}'s response`
      : action.status === "REJECTED"
        ? "Request closed"
        : null;

  return (
    <>
      <StatusPill status={action.status} />
      {note && <span className="text-[13px] text-muted">{note}</span>}
      {action.status === "ACCEPTED" && (
        <Link
          to={action.kind === "sent" ? "/summary" : "/requests"}
          className="text-[14px] font-semibold text-brand hover:text-brand-dark"
        >
          View contact
        </Link>
      )}
    </>
  );
}
