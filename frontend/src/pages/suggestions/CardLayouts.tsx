// Layouts built from cards: badges (current), spotlight, podium and score breakdown.

import { Crown, Trophy } from "lucide-react";
import type { SuggestionView } from "@/api/store";
import type { Event } from "@/types";
import { cn, percent } from "@/lib/format";
import { AttendeeBadge } from "@/components/linkup/AttendeeBadge";
import { Avatar, ChipList, type ChipTone } from "@/components/linkup/bits";
import {
  Breakdown,
  MatchBar,
  SectionTitle,
  SharedTags,
  SuggestionActions,
  whyText,
} from "@/components/linkup/suggestion-parts";

export interface LayoutProps {
  items: SuggestionView[];
  onSend: (s: SuggestionView) => void;
  event: Event;
}

const cardShadow = "shadow-[0_2px_6px_rgba(0,0,0,0.12)]";

/* ---------- 1. Badges (the current page) ---------- */

export function BadgeGrid({ items, onSend, cols = 3 }: { items: SuggestionView[]; onSend: LayoutProps["onSend"]; cols?: 2 | 3 }) {
  return (
    <div className={cn("grid grid-cols-1 gap-5 md:grid-cols-2", cols === 3 && "xl:grid-cols-3")}>
      {items.map((s) => (
        <AttendeeBadge key={s.suggestionId} suggestion={s} onSend={onSend} />
      ))}
    </div>
  );
}

/* ---------- 2. Spotlight: the best match first, large ---------- */

export function SpotlightLayout({ items, onSend }: LayoutProps) {
  const [top, ...rest] = items;
  const pct = percent(top.similarityScore);
  const p = top.person;

  return (
    <>
      <article className={cn("overflow-hidden rounded-3xl bg-surface lg:grid lg:grid-cols-[minmax(0,1fr)_360px]", cardShadow)}>
        <div className="p-6 sm:p-8">
          <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-rank-bg px-3 text-[14px] font-bold text-rank-fg">
            <Trophy size={16} aria-hidden /> Your best match
          </span>
          <div className="mt-5 flex items-center gap-4">
            <Avatar firstName={p.firstName} lastName={p.lastName} size={64} />
            <div className="min-w-0">
              <h2 className="font-display text-[30px] font-bold leading-9 text-ink">
                {p.firstName} {p.lastName}
              </h2>
              <p className="text-[14px] text-muted">
                Rank 1 of {items.length} at this event
              </p>
            </div>
          </div>
          <p className="mt-5 max-w-[62ch] text-[16px] leading-7 text-body">{whyText(top)}</p>
          <dl className="mt-6 grid gap-5 sm:grid-cols-3">
            <TagColumn label="Skills" items={p.skills} shared={top.shared.skills} tone="skill" />
            <TagColumn label="Interests" items={p.interests} shared={top.shared.interests} tone="interest" />
            <TagColumn label="Networking goals" items={p.networkingGoals} shared={top.shared.networkingGoals} tone="goal" />
          </dl>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <SuggestionActions suggestion={top} onSend={onSend} variant="hero" />
          </div>
        </div>
        <aside className="flex flex-col justify-center bg-band p-6 sm:p-8">
          <p className="text-[14px] font-semibold text-band-muted">Match score</p>
          <p className="mt-1 font-display text-[60px] font-bold leading-none tabular-nums text-band-fg">{pct}%</p>
          <MatchBar pct={pct} className="mt-4 h-2.5" />
          <div className="my-6 h-px bg-line" />
          <Breakdown suggestion={top} />
          <p className="mt-4 text-[13px] text-band-muted">The match score is the average of these three.</p>
        </aside>
      </article>

      {rest.length > 0 && (
        <section className="mt-10">
          <SectionTitle>More suggestions</SectionTitle>
          <BadgeGrid items={rest} onSend={onSend} />
        </section>
      )}
    </>
  );
}

function TagColumn({ label, items, shared, tone }: { label: string; items: string[]; shared: string[]; tone: ChipTone }) {
  return (
    <div>
      <dt className="mb-2 text-[13px] font-semibold text-muted">{label}</dt>
      <dd>
        <ChipList items={items} shared={shared} tone={tone} max={4} />
      </dd>
    </div>
  );
}

/* ---------- 3. Podium: the top three on steps, the rest as rows ---------- */

export function PodiumLayout({ items, onSend }: LayoutProps) {
  if (items.length < 3) return <RowList items={items} onSend={onSend} />;
  const [first, second, third, ...rest] = items;
  const spots: [SuggestionView, 1 | 2 | 3][] = [
    [second, 2],
    [first, 1],
    [third, 3],
  ];
  return (
    <>
      <div className="grid items-end gap-5 md:grid-cols-3">
        {spots.map(([s, place]) => (
          <PodiumSpot key={s.suggestionId} s={s} place={place} onSend={onSend} />
        ))}
      </div>
      {rest.length > 0 && (
        <section className="mt-10">
          <SectionTitle>Other suggestions</SectionTitle>
          <RowList items={rest} onSend={onSend} />
        </section>
      )}
    </>
  );
}

function PodiumSpot({ s, place, onSend }: { s: SuggestionView; place: 1 | 2 | 3; onSend: LayoutProps["onSend"] }) {
  const pct = percent(s.similarityScore);
  const step = { 1: "h-24 text-[34px]", 2: "h-16 text-[28px]", 3: "h-10 text-[22px]" }[place];
  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl",
        cardShadow,
        place === 1 && "order-first ring-2 ring-meter md:order-none",
      )}
    >
      <article className="flex flex-col items-center bg-surface px-5 pb-6 pt-6 text-center">
        {place === 1 && (
          <span className="mb-4 inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full bg-rank-bg px-3 text-[13px] font-bold text-rank-fg">
            <Crown size={15} aria-hidden /> Top match
          </span>
        )}
        <Avatar firstName={s.person.firstName} lastName={s.person.lastName} size={place === 1 ? 64 : 48} />
        <h3 className="mt-3 max-w-full truncate font-display text-[20px] font-bold leading-[26px] text-ink">
          {s.person.firstName} {s.person.lastName}
        </h3>
        <p className="mt-2 font-display font-bold leading-none tabular-nums text-band-fg">
          <span className={place === 1 ? "text-[40px]" : "text-[32px]"}>{pct}%</span>
          <span className="ml-1 font-sans text-[14px] font-medium text-band-muted">match</span>
        </p>
        <MatchBar pct={pct} className="mt-3 h-2 w-full max-w-[220px]" />
        <SharedTags suggestion={s} max={2} className="mt-4 justify-center" />
        <div className="mt-5 flex min-h-10 flex-wrap items-center justify-center gap-2">
          <SuggestionActions suggestion={s} onSend={onSend} variant="inline" />
        </div>
      </article>
      <div
        aria-hidden
        className={cn("grid place-items-center border-t border-line bg-band font-display font-bold text-band-fg", step)}
      >
        {place}
      </div>
    </div>
  );
}

/* ---------- Rows: one line per person (used by the podium and the list) ---------- */

const rowCols = "md:grid-cols-[52px_minmax(0,1fr)_minmax(0,1.5fr)_132px_236px]";

export function RowList({ items, onSend }: { items: SuggestionView[]; onSend: LayoutProps["onSend"] }) {
  return (
    <div className={cn("overflow-hidden rounded-2xl bg-surface", cardShadow)}>
      <div className={cn("hidden gap-4 bg-band px-5 py-2.5 text-[13px] font-semibold text-band-muted md:grid", rowCols)}>
        <span>Rank</span>
        <span>Attendee</span>
        <span>What you share</span>
        <span>Match</span>
        <span className="text-right">Request</span>
      </div>
      <ul>
        {items.map((s) => {
          const pct = percent(s.similarityScore);
          return (
            <li
              key={s.suggestionId}
              className={cn(
                "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 border-t border-line px-5 py-4 transition-colors first:border-t-0 hover:bg-band/50 md:gap-4",
                rowCols,
              )}
            >
              <span className="grid h-7 w-11 place-items-center rounded-full bg-rank-bg font-display text-[14px] font-bold text-rank-fg">
                #{s.rank}
              </span>
              <div className="flex min-w-0 items-center gap-3">
                <Avatar firstName={s.person.firstName} lastName={s.person.lastName} size={40} />
                <span className="truncate font-display text-[17px] font-bold text-ink">
                  {s.person.firstName} {s.person.lastName}
                </span>
              </div>
              <SharedTags suggestion={s} max={4} className="col-span-2 md:col-span-1" />
              <div className="col-span-2 md:col-span-1">
                <span className="text-[16px] font-bold tabular-nums text-band-fg">{pct}%</span>
                <MatchBar pct={pct} className="mt-1.5" />
              </div>
              <div className="col-span-2 flex flex-wrap items-center gap-2 md:col-span-1 md:justify-end">
                <SuggestionActions suggestion={s} onSend={onSend} variant="inline" />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ---------- 6. Score breakdown: one bar per category on every card ---------- */

export function BreakdownLayout({ items, onSend }: LayoutProps) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {items.map((s) => {
        const pct = percent(s.similarityScore);
        return (
          <article key={s.suggestionId} className={cn("flex h-full flex-col rounded-2xl bg-surface", cardShadow)}>
            <div className="flex items-start gap-3 px-5 pt-5">
              <Avatar firstName={s.person.firstName} lastName={s.person.lastName} size={48} />
              <div className="min-w-0 flex-1">
                <h3 className="truncate font-display text-[19px] font-bold leading-6 text-ink">
                  {s.person.firstName} {s.person.lastName}
                </h3>
                <span className="text-[13px] font-semibold text-muted">Rank #{s.rank}</span>
              </div>
              <div className="text-right">
                <span className="font-display text-[30px] font-bold leading-none tabular-nums text-band-fg">{pct}%</span>
                <span className="block text-[12px] text-muted">match</span>
              </div>
            </div>
            <MatchBar pct={pct} className="mx-5 mt-4 h-2" />
            <Breakdown suggestion={s} className="mx-5 mt-5 rounded-xl bg-band p-4" />
            <p className="mx-5 mt-4 flex-1 text-[14px] leading-[22px] text-body">{whyText(s, 2)}</p>
            <footer className="mt-5 flex h-[72px] items-center justify-between gap-3 border-t border-line px-5">
              <SuggestionActions suggestion={s} onSend={onSend} />
            </footer>
          </article>
        );
      })}
    </div>
  );
}
