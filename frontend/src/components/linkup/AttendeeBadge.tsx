import { UserPlus } from "lucide-react";
import { Link } from "react-router-dom";
import type { SuggestionView } from "@/api/store";
import { percent } from "@/lib/format";
import { Button, buttonClasses } from "@/components/ui/button";
import { Avatar, ChipList, StatusPill, type ChipTone } from "./bits";

interface Props {
  suggestion: SuggestionView;
  onSend: (s: SuggestionView) => void;
}

/** The LinkUp signature element: each suggested attendee is shown as a conference name badge. */
export function AttendeeBadge({ suggestion, onSend }: Props) {
  const { person, rank, similarityScore, shared } = suggestion;
  const pct = percent(similarityScore);

  return (
    <article className="relative flex h-full flex-col rounded-2xl bg-surface shadow-[0_1px_3px_rgba(0,0,0,0.08)] transition-shadow hover:shadow-[0_14px_30px_-14px_rgba(0,0,0,0.35)]">
      {/* Lanyard hole */}
      <span aria-hidden className="absolute left-1/2 top-2.5 h-1.5 w-10 -translate-x-1/2 rounded-full bg-canvas" />

      {/* Rank and match score, then the match bar (fills from left to right) */}
      <div className="px-5 pt-5">
        <div className="flex items-center justify-between">
          <span className="grid h-7 min-w-10 place-items-center rounded-full bg-brand px-2.5 font-display text-[15px] font-bold text-on-brand">
            #{rank}
          </span>
          <span className="text-[16px] font-bold tabular-nums text-brand-ink">
            {pct}% <span className="text-[13px] font-medium text-muted">match</span>
          </span>
        </div>
        <div
          className="mt-3 h-2 overflow-hidden rounded-full bg-track"
          role="meter"
          aria-label={`Match score ${pct} percent`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          <div className="h-full rounded-full bg-meter" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="flex-1 px-5 pb-5 pt-5">
        <div className="flex items-center gap-3">
          <Avatar firstName={person.firstName} lastName={person.lastName} size={48} />
          <h3 className="min-w-0 truncate font-display text-[20px] font-bold leading-[26px]">
            {person.firstName} {person.lastName}
          </h3>
        </div>
        <dl className="mt-4 space-y-3">
          <Row label="Skills" items={person.skills} shared={shared.skills} tone="skill" />
          <Row label="Interests" items={person.interests} shared={shared.interests} tone="interest" />
          <Row label="Networking goals" items={person.networkingGoals} shared={shared.networkingGoals} tone="goal" />
        </dl>
      </div>

      <footer className="flex h-[72px] items-center justify-between gap-3 border-t border-line px-5">
        <Footer suggestion={suggestion} onSend={onSend} />
      </footer>
    </article>
  );
}

function Row({ label, items, shared, tone }: { label: string; items: string[]; shared: string[]; tone: ChipTone }) {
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
      <Button className="w-full" onClick={() => onSend(suggestion)}>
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
        <Link to={action.kind === "sent" ? "/summary" : "/requests"} className={buttonClasses("soft", "sm")}>
          View contact
        </Link>
      )}
    </>
  );
}
