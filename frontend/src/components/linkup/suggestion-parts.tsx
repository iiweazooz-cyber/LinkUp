// Small pieces shared by the Suggestions page layouts. Everything here is computed from
// the same data as the badge (suggestion, shared items, score); nothing new is stored.

import { Search, UserPlus } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link } from "react-router-dom";
import type { SuggestionAction, SuggestionView } from "@/api/store";
import { cn, percent } from "@/lib/format";
import { Button, buttonClasses } from "@/components/ui/button";
import { Chip, StatusPill, type ChipTone } from "./bits";

/* ---------- Match bar ---------- */

export function MatchBar({ pct, className, fill = "bg-meter" }: { pct: number; className?: string; fill?: string }) {
  return (
    <div
      className={cn("h-1.5 overflow-hidden rounded-full bg-track", className)}
      role="meter"
      aria-label={`Match score ${pct} percent`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
    >
      <div className={cn("meter-fill h-full rounded-full", fill)} style={{ width: `${pct}%` }} />
    </div>
  );
}

/* ---------- Score per category ---------- */

export const CATEGORIES = [
  { key: "skills", label: "Skills", fill: "bg-skill-fg", tone: "skill" },
  { key: "interests", label: "Interests", fill: "bg-interest-fg", tone: "interest" },
  { key: "goals", label: "Networking goals", fill: "bg-goal-fg", tone: "goal" },
] as const;

/** Three bars, one per category. The match score is their average (equal weights). */
export function Breakdown({ suggestion, className }: { suggestion: SuggestionView; className?: string }) {
  return (
    <div className={cn("space-y-2.5", className)}>
      {CATEGORIES.map((c) => {
        const pct = percent(suggestion.breakdown[c.key]);
        return (
          <div key={c.key}>
            <div className="flex items-baseline justify-between text-[13px] leading-5">
              <span className="font-semibold text-muted">{c.label}</span>
              <span className="font-bold tabular-nums text-ink">{pct}%</span>
            </div>
            <MatchBar pct={pct} fill={c.fill} className="mt-1 h-2" />
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Why you match, in plain words ---------- */

function joinWords(words: string[]) {
  return words.length <= 1 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

function shorten(words: string[], max: number, noun: string) {
  if (words.length <= max) return joinWords(words);
  const rest = words.length - max;
  return `${words.slice(0, max).join(", ")} and ${rest} more ${noun}${rest > 1 ? "s" : ""}`;
}

/** "You both know Python and SQL, are interested in FinTech, and want career opportunities." */
export function whyText(s: SuggestionView, max = 99): string {
  const { skills, interests, networkingGoals } = s.shared;
  const parts: string[] = [];
  if (skills.length) parts.push(`know ${shorten(skills, max, "skill")}`);
  if (interests.length) parts.push(`are interested in ${shorten(interests, max, "interest")}`);
  if (networkingGoals.length) parts.push(`want ${shorten(networkingGoals.map((g) => g.toLowerCase()), max, "goal")}`);
  if (parts.length === 0) return "";
  // A comma before the last part only when a part already has "and" in it (easier to read).
  const glue = parts.length > 2 || parts.some((x) => x.includes(" and ")) ? ", and " : " and ";
  const body = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")}${glue}${parts[parts.length - 1]}`;
  return body.startsWith("are ") ? `You are both ${body.slice(4)}.` : `You both ${body}.`;
}

/* ---------- Shared tags only, in their category colour ---------- */

export function SharedTags({ suggestion, max = 4, className }: { suggestion: SuggestionView; max?: number; className?: string }) {
  const { shared } = suggestion;
  const all: { t: string; tone: ChipTone }[] = [
    ...shared.skills.map((t) => ({ t, tone: "skill" as const })),
    ...shared.interests.map((t) => ({ t, tone: "interest" as const })),
    ...shared.networkingGoals.map((t) => ({ t, tone: "goal" as const })),
  ];
  const shown = all.slice(0, max);
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {shown.map(({ t, tone }) => (
        <Chip key={tone + t} tone={tone} shared>
          {t}
        </Chip>
      ))}
      {all.length > max && <Chip>+{all.length - max}</Chip>}
    </div>
  );
}

/* ---------- Request state ---------- */

export type StatusGroup = "new" | "pending" | "connected" | "closed";

export function statusGroup(a: SuggestionAction): StatusGroup {
  if (a.kind === "none") return "new";
  if (a.status === "PENDING") return "pending";
  return a.status === "ACCEPTED" ? "connected" : "closed";
}

export const STATUS_TABS: { key: "all" | StatusGroup; label: string }[] = [
  { key: "all", label: "All" },
  { key: "new", label: "Not contacted" },
  { key: "pending", label: "Pending" },
  { key: "connected", label: "Accepted" },
];

/** What the person can do next. "footer" fills a card footer, "inline" fits a row,
 *  "hero" is the larger version for the spotlight and detail panels. */
export function SuggestionActions({
  suggestion,
  onSend,
  variant = "footer",
}: {
  suggestion: SuggestionView;
  onSend: (s: SuggestionView) => void;
  variant?: "footer" | "inline" | "hero";
}) {
  const { action, person } = suggestion;
  const inline = variant === "inline";

  if (action.kind === "none") {
    return (
      <Button
        className={variant === "footer" ? "w-full" : undefined}
        size={inline ? "sm" : variant === "hero" ? "lg" : "md"}
        onClick={() => onSend(suggestion)}
      >
        <UserPlus size={inline ? 16 : 18} aria-hidden />
        Send request
      </Button>
    );
  }

  if (action.kind === "received" && action.status === "PENDING") {
    return (
      <>
        {inline ? (
          <span className="text-[13px] text-muted">Sent you a request</span>
        ) : (
          <span className="text-[14px] text-body">
            <span className="font-semibold text-ink">{person.firstName}</span> sent you a request
          </span>
        )}
        <Link to="/requests" className={buttonClasses("primary", variant === "hero" ? "md" : "sm")}>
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
      {note && !inline && <span className="text-[13px] text-muted">{note}</span>}
      {action.status === "ACCEPTED" && (
        <Link to={action.kind === "sent" ? "/summary" : "/requests"} className={buttonClasses("soft", "sm")}>
          View contact
        </Link>
      )}
    </>
  );
}

/** One short line about the request, for compact lists. */
export function statusText(a: SuggestionAction): string {
  if (a.kind === "none") return "Not contacted";
  if (a.kind === "received" && a.status === "PENDING") return "Sent you a request";
  if (a.status === "PENDING") return "Request pending";
  return a.status === "ACCEPTED" ? "Accepted" : "Request closed";
}

/* ---------- Toolbar on the page: search, tabs and sort ---------- */

export type SortKey = "match" | "name";

export function applyView(
  items: SuggestionView[],
  { query = "", tab = "all", sort = "match" }: { query?: string; tab?: "all" | StatusGroup; sort?: SortKey },
) {
  const q = query.trim().toLowerCase();
  const out = items.filter(
    (s) =>
      (tab === "all" || statusGroup(s.action) === tab) &&
      (!q || `${s.person.firstName} ${s.person.lastName}`.toLowerCase().includes(q)),
  );
  return sort === "name"
    ? [...out].sort((a, b) => a.person.firstName.localeCompare(b.person.firstName))
    : [...out].sort((a, b) => a.rank - b.rank);
}

export function Tabs({
  items,
  value,
  onChange,
}: {
  items: SuggestionView[];
  value: "all" | StatusGroup;
  onChange: (v: "all" | StatusGroup) => void;
}) {
  return (
    <div role="tablist" aria-label="Request status" className="flex flex-wrap gap-1 rounded-xl bg-pill-bg p-1 ring-1 ring-inset ring-pill-line">
      {STATUS_TABS.map((t) => {
        const n = t.key === "all" ? items.length : items.filter((s) => statusGroup(s.action) === t.key).length;
        const active = value === t.key;
        return (
          <button
            key={t.key}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.key)}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-lg px-3 text-[14px] font-semibold transition-colors",
              active ? "bg-bar text-nav-fg" : "text-page-muted hover:text-page-ink",
            )}
          >
            {t.label}
            <span
              className={cn(
                "grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[12px] font-bold leading-none tabular-nums",
                active ? "bg-nav-accent text-on-nav-accent" : "bg-canvas text-page-muted",
              )}
            >
              {n}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function SearchBox({ value, onChange, className }: { value: string; onChange: (v: string) => void; className?: string }) {
  return (
    <label className={cn("relative block", className)}>
      <span className="sr-only">Search by name</span>
      <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-pill-icon" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search by name"
        className="h-11 w-full rounded-xl bg-pill-bg pl-9 pr-3 text-[14px] text-pill-fg ring-1 ring-inset ring-pill-line placeholder:text-page-muted focus:outline-none focus:ring-2 focus:ring-pill-icon"
      />
    </label>
  );
}

export function SortSelect({ value, onChange }: { value: SortKey; onChange: (v: SortKey) => void }) {
  return (
    <label className="inline-flex h-11 items-center gap-2 rounded-xl bg-pill-bg pl-3 pr-1 text-[14px] text-page-muted ring-1 ring-inset ring-pill-line">
      Sort by
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as SortKey)}
        className="h-9 rounded-lg bg-transparent pr-1 font-semibold text-pill-fg focus:outline-none"
      >
        <option value="match">Best match</option>
        <option value="name">Name</option>
      </select>
    </label>
  );
}

/** Shown when filters hide everyone. */
export function NoResults({ onClear }: { onClear: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-pill-line px-6 py-12 text-center">
      <p className="font-display text-[18px] font-bold text-page-ink">No one matches these filters</p>
      <p className="mt-1 text-[14px] text-page-muted">Clear the filters to see all suggestions again.</p>
      <PageButton onClick={onClear} className="mt-4">
        Clear filters
      </PageButton>
    </div>
  );
}

/** A button that sits on the page itself (not on a card): navy like the menu bar. */
export function PageButton({ className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-bar px-3.5 text-[14px] font-bold text-nav-fg transition-colors hover:brightness-125",
        className,
      )}
      {...rest}
    />
  );
}

/** A heading on the page (outside the cards). */
export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <h2 className="font-display text-[20px] font-bold leading-7 text-page-ink">{children}</h2>
      {aside}
    </div>
  );
}
