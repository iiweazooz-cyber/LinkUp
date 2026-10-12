import { UserPlus } from "lucide-react";
import { Link } from "react-router-dom";
import type { SuggestionView } from "@/api/store";
import { cn, percent } from "@/lib/format";
import { Button, buttonClasses } from "@/components/ui/button";
import { Avatar, ChipList, StatusPill, type ChipTone } from "./bits";

interface Props {
  suggestion: SuggestionView;
  onSend: (s: SuggestionView) => void;
}

/** The LinkUp signature element: each suggested attendee is shown as a conference name badge. */
export function AttendeeBadge({ suggestion, onSend }: Props) {
  const { person, rank, similarityScore } = suggestion;
  const pct = percent(similarityScore);

  const top = rank === 1;

  return (
    // The top match gets a 2 px blue-to-cyan ring; the other badges have a plain border.
    <div className={top ? "rounded-[18px] bg-linear-to-br from-bar-from to-bar-to p-[2px]" : "rounded-2xl"}>
      <article
        className={cn(
          "flex h-full flex-col overflow-hidden rounded-2xl bg-surface transition-shadow hover:shadow-[0_16px_40px_-16px_rgba(43,89,240,0.35)]",
          !top && "border border-line",
        )}
      >
        {/* Badge band: rank, lanyard slot, match score */}
        <div className="relative flex h-11 items-center justify-between bg-linear-to-r from-band-from to-band-to px-5">
          <span aria-hidden className="absolute left-1/2 top-2 h-1.5 w-9 -translate-x-1/2 rounded-full bg-white/90" />
          <span className="grid h-7 min-w-9 place-items-center rounded-full bg-linear-to-r from-bar-from to-bar-to px-2 font-display text-[14px] font-bold text-white">
            #{rank}
          </span>
          <span className="text-[15px] font-bold tabular-nums text-brand-dark">
            {pct}% <span className="text-[13px] font-medium text-muted">match</span>
          </span>
        </div>
        <div
          className="h-1 bg-chip"
          role="meter"
          aria-label={`Match score ${pct} percent`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          <div className="h-full rounded-r-full bg-linear-to-r from-bar-from to-bar-to" style={{ width: `${pct}%` }} />
        </div>

        <div className="flex-1 px-5 pb-5 pt-4">
          <div className="flex items-center gap-3">
            <Avatar firstName={person.firstName} lastName={person.lastName} />
            <h3 className="font-display text-[20px] font-bold leading-[26px]">
              {person.firstName} {person.lastName}
            </h3>
          </div>
          <dl className="mt-4 space-y-2.5">
            <Row label="Skills" items={person.skills} tone="skill" />
            <Row label="Interests" items={person.interests} tone="interest" />
            <Row label="Networking goals" items={person.networkingGoals} tone="goal" />
          </dl>
        </div>

        <footer className="flex h-[73px] items-center justify-between gap-3 border-t border-line px-5">
          <Footer suggestion={suggestion} onSend={onSend} />
        </footer>
      </article>
    </div>
  );
}

function Row({ label, items, tone }: { label: string; items: string[]; tone: ChipTone }) {
  return (
    <div>
      <dt className="mb-1 text-[13px] font-semibold text-muted">{label}</dt>
      <dd>
        <ChipList items={items} tone={tone} />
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
        <Link to="/requests" className={buttonClasses("secondary", "sm")}>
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
