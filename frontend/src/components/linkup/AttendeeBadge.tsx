import { Contact, UserPlus } from "lucide-react";
import { Link } from "react-router-dom";
import type { SuggestionView } from "@/api/store";
import { cn, percent } from "@/lib/format";
import { Button, buttonClasses } from "@/components/ui/button";
import { Avatar, ChipList, StatusPill, type ChipTone } from "./bits";

interface Props {
  suggestion: SuggestionView;
  onSend: (s: SuggestionView) => void;
  className?: string;
}

/** A suggested attendee, shown as a conference name badge. */
export function AttendeeBadge({ suggestion, onSend, className }: Props) {
  const { person, rank, similarityScore, shared, contactInformation } = suggestion;
  const pct = percent(similarityScore);

  return (
    <article
      className={cn(
        "flex h-full flex-col overflow-hidden rounded-2xl border border-card-edge bg-surface shadow-[0_2px_6px_rgba(0,0,0,0.12)] transition-shadow hover:shadow-[0_18px_36px_-14px_rgba(0,0,0,0.45)]",
        className,
      )}
    >
      {/* Badge band: rank and match score */}
      <div className="relative flex h-12 items-center justify-between bg-band px-5">
        <span className="grid h-7 min-w-10 place-items-center rounded-full bg-rank-bg px-2.5 font-display text-[15px] font-bold text-rank-fg">
          #{rank}
        </span>
        <span className="text-[16px] font-bold tabular-nums text-band-fg">
          {pct}% <span className="text-[13px] font-medium text-band-muted">match</span>
        </span>
      </div>

      {/* Match bar: fills from left to right */}
      <div
        className="h-1.5 bg-track"
        role="meter"
        aria-label={`Match score ${pct} percent`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div className="meter-fill h-full rounded-r-full bg-meter" style={{ width: `${pct}%` }} />
      </div>

      <div className="flex-1 px-5 pb-5 pt-4">
        <div className="flex items-center gap-3">
          <Avatar firstName={person.firstName} lastName={person.lastName} size={48} />
          <h3 className="min-w-0 truncate font-display text-[20px] font-bold leading-[26px]">
            {person.firstName} {person.lastName}
          </h3>
        </div>
        <ProfileRows person={person} shared={shared} />
        {/* Once the request is accepted, sent or received, the contact information appears here (3.5.2) */}
        {contactInformation && <ContactBox contactInformation={contactInformation} />}
      </div>

      <footer className="flex h-[72px] items-center justify-between gap-3 border-t border-line px-5">
        <Footer suggestion={suggestion} onSend={onSend} />
      </footer>
    </article>
  );
}

/** Skills, interests and goals, with the ones you share in colour. Used on suggestions and requests. */
export function ProfileRows({ person, shared }: { person: SuggestionView["person"]; shared: SuggestionView["shared"] }) {
  return (
    <dl className="mt-4 space-y-3">
      <Row label="Skills" items={person.skills} shared={shared.skills} tone="skill" />
      <Row label="Interests" items={person.interests} shared={shared.interests} tone="interest" />
      <Row label="Networking goals" items={person.networkingGoals} shared={shared.networkingGoals} tone="goal" />
    </dl>
  );
}

/** The contact information of an accepted request, in a green box. Used on suggestions and requests. */
export function ContactBox({ contactInformation }: { contactInformation: string }) {
  return (
    <div className="mt-5 rounded-xl bg-accepted-bg px-4 py-3">
      <p className="flex items-center gap-2 text-[13px] font-semibold text-accepted-fg">
        <Contact size={15} aria-hidden />
        Contact information
      </p>
      <p className="mt-1 break-words text-[15px] font-semibold text-ink">{contactInformation}</p>
    </div>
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
    </>
  );
}
