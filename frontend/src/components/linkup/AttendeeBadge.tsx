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
  const bold = useDesign() === "c";
  const { person, rank, similarityScore, shared } = suggestion;
  const pct = percent(similarityScore);
  const top = rank === 1;

  return (
    // The top match gets a blue-to-cyan ring; the other badges have a plain border.
    <div className={top ? "rounded-[20px] bg-linear-to-br from-[#5c86ff] to-cyan p-[2px]" : "rounded-[18px]"}>
      <article
        className={cn(
          "flex h-full flex-col overflow-hidden rounded-[18px] shadow-[0_14px_34px_-22px_rgba(43,89,240,0.45)]",
          "bg-surface",
          !top && "border border-line",
        )}
      >
        {/* Badge band: rank, lanyard slot, match ring */}
        <div
          className={cn(
            "relative flex h-16 items-center justify-between px-5",
            bold ? "bg-linear-to-r from-[#3d6bff] to-[#13b5d8]" : "bg-linear-to-r from-band-from to-band-to",
          )}
        >
          <span aria-hidden className="absolute left-1/2 top-2 h-1.5 w-10 -translate-x-1/2 rounded-full bg-white/85" />
          <span
            className={cn(
              "grid h-7 min-w-10 place-items-center rounded-full px-2.5 font-display text-[15px] font-bold",
              bold ? "bg-white text-[#1d3fb8]" : "bg-linear-to-r from-brand to-azure text-white",
            )}
          >
            #{rank}
          </span>
          <MatchRing pct={pct} size={52} onColor={bold} />
        </div>

        <div className="flex-1 px-5 pb-5 pt-4">
          <div className="flex items-center gap-3">
            <Avatar firstName={person.firstName} lastName={person.lastName} size={48} />
            <div className="min-w-0">
              <h3 className="truncate font-display text-[20px] font-bold leading-[26px]">
                {person.firstName} {person.lastName}
              </h3>
              <p className="text-[14px] font-medium text-muted">{shared.total} in common with you</p>
            </div>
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
    </div>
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
  tone: Exclude<ChipTone, "more">;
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
