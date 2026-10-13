// Layouts with tools: list with search and tabs, event banner with numbers,
// split view with a detail panel, and a filter panel. All filtering happens in
// the browser on the suggestions already loaded (UC5); nothing new is stored.

import { CalendarDays, Check, Clock3, Inbox, MapPin, Search, SlidersHorizontal, UsersRound, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { SuggestionView } from "@/api/store";
import { cn, dayOfMonth, formatDate, formatTime, monthShort, percent } from "@/lib/format";
import { Avatar, ChipList } from "@/components/linkup/bits";
import {
  applyView,
  Breakdown,
  CATEGORIES,
  MatchBar,
  NoResults,
  SearchBox,
  SortSelect,
  statusGroup,
  statusText,
  SuggestionActions,
  Tabs,
  whyText,
  type SortKey,
  type StatusGroup,
} from "@/components/linkup/suggestion-parts";
import { BadgeGrid, RowList, type LayoutProps } from "./CardLayouts";

const cardShadow = "shadow-[0_2px_6px_rgba(0,0,0,0.12)]";

/* ---------- 4. List: search, tabs, sort, one row per person ---------- */

export function ListLayout({ items, onSend }: LayoutProps) {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<"all" | StatusGroup>("all");
  const [sort, setSort] = useState<SortKey>("match");
  const shown = applyView(items, { query, tab, sort });

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <SearchBox value={query} onChange={setQuery} className="w-full sm:w-72" />
        <Tabs items={items} value={tab} onChange={setTab} />
        <div className="ml-auto">
          <SortSelect value={sort} onChange={setSort} />
        </div>
      </div>
      {shown.length ? (
        <RowList items={shown} onSend={onSend} />
      ) : (
        <NoResults
          onClear={() => {
            setQuery("");
            setTab("all");
          }}
        />
      )}
    </>
  );
}

/* ---------- 5. Event banner: the event as a ticket, your numbers, then the badges ---------- */

export function BannerLayout({ items, onSend, event }: LayoutProps) {
  const [tab, setTab] = useState<"all" | StatusGroup>("all");
  const [sort, setSort] = useState<SortKey>("match");
  const shown = applyView(items, { tab, sort });
  const countWhere = (f: (s: SuggestionView) => boolean) => items.filter(f).length;

  return (
    <>
      <section className={cn("overflow-hidden rounded-3xl bg-surface", cardShadow)}>
        <div className="flex flex-wrap items-center gap-6 p-6 lg:px-8">
          <div className="grid h-[88px] w-[80px] shrink-0 content-center justify-items-center rounded-2xl bg-rank-bg text-rank-fg">
            <span className="text-[15px] font-bold">{monthShort(event.eventDate)}</span>
            <span className="font-display text-[36px] font-bold leading-none">{dayOfMonth(event.eventDate)}</span>
          </div>
          <div className="min-w-0 flex-1">
            <span className="inline-flex h-7 items-center rounded-full bg-chip px-2.5 text-[13px] font-semibold text-chip-fg">
              {event.category}
            </span>
            <h2 className="mt-2 font-display text-[26px] font-bold leading-8 text-ink">{event.name}</h2>
            <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[14px] text-body">
              <Meta icon={CalendarDays}>{formatDate(event.eventDate)}</Meta>
              <Meta icon={Clock3}>
                {formatTime(event.startTime)} to {formatTime(event.endTime)}
              </Meta>
              <Meta icon={MapPin}>{event.location}</Meta>
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 border-t border-line md:grid-cols-4">
          <Stat icon={UsersRound} value={items.length} label="Suggestions for you" />
          <Stat
            icon={Inbox}
            value={countWhere((s) => s.action.kind === "received" && s.action.status === "PENDING")}
            label="Sent you a request"
          />
          <Stat
            icon={Clock3}
            value={countWhere((s) => s.action.kind === "sent" && s.action.status === "PENDING")}
            label="Waiting for a reply"
          />
          <Stat icon={Check} value={countWhere((s) => statusGroup(s.action) === "connected")} label="Accepted" />
        </div>
      </section>

      <div className="mb-5 mt-8 flex flex-wrap items-center gap-3">
        <Tabs items={items} value={tab} onChange={setTab} />
        <div className="ml-auto">
          <SortSelect value={sort} onChange={setSort} />
        </div>
      </div>
      {shown.length ? <BadgeGrid items={shown} onSend={onSend} /> : <NoResults onClear={() => setTab("all")} />}
    </>
  );
}

function Meta({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon size={16} className="text-brand-ink" aria-hidden />
      {children}
    </span>
  );
}

function Stat({ icon: Icon, value, label }: { icon: LucideIcon; value: number; label: string }) {
  return (
    <div className="flex items-center gap-3 border-line px-6 py-4 max-md:[&:nth-child(n+3)]:border-t md:[&:not(:first-child)]:border-l max-md:[&:nth-child(even)]:border-l">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-tint text-brand-ink">
        <Icon size={19} aria-hidden />
      </span>
      <span>
        <span className="block font-display text-[26px] font-bold leading-7 tabular-nums text-ink">{value}</span>
        <span className="block text-[13px] text-muted">{label}</span>
      </span>
    </div>
  );
}

/* ---------- 7. Split view: list on the left, the selected person on the right ---------- */

export function SplitLayout({ items, onSend }: LayoutProps) {
  const [selectedId, setSelectedId] = useState(items[0].suggestionId);
  const sel = items.find((s) => s.suggestionId === selectedId) ?? items[0];

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:items-start">
      <div className={cn("overflow-hidden rounded-2xl bg-surface", cardShadow)} role="listbox" aria-label="Suggestions">
        {items.map((s) => {
          const active = s.suggestionId === sel.suggestionId;
          const pct = percent(s.similarityScore);
          return (
            <button
              key={s.suggestionId}
              role="option"
              aria-selected={active}
              onClick={() => setSelectedId(s.suggestionId)}
              className={cn(
                "relative flex w-full items-center gap-3 border-t border-line px-4 py-3.5 text-left transition-colors first:border-t-0",
                active ? "bg-band" : "hover:bg-band/50",
              )}
            >
              {active && <span aria-hidden className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-meter" />}
              <span className="w-8 shrink-0 text-center font-display text-[15px] font-bold tabular-nums text-muted">#{s.rank}</span>
              <Avatar firstName={s.person.firstName} lastName={s.person.lastName} size={40} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-bold text-ink">
                  {s.person.firstName} {s.person.lastName}
                </span>
                <span className="block text-[13px] text-muted">{statusText(s.action)}</span>
              </span>
              <span className="w-16 shrink-0">
                <span className="block text-right text-[15px] font-bold tabular-nums text-band-fg">{pct}%</span>
                <MatchBar pct={pct} className="mt-1" />
              </span>
            </button>
          );
        })}
      </div>

      <DetailPanel key={sel.suggestionId} s={sel} total={items.length} onSend={onSend} />
    </div>
  );
}

function DetailPanel({ s, total, onSend }: { s: SuggestionView; total: number; onSend: LayoutProps["onSend"] }) {
  const pct = percent(s.similarityScore);
  const p = s.person;
  return (
    <article className={cn("detail-in overflow-hidden rounded-2xl bg-surface lg:sticky lg:top-6", cardShadow)} aria-live="polite">
      <div className="flex flex-wrap items-center gap-4 bg-band px-6 py-5">
        <Avatar firstName={p.firstName} lastName={p.lastName} size={64} />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-[26px] font-bold leading-8 text-ink">
            {p.firstName} {p.lastName}
          </h2>
          <p className="mt-0.5 text-[14px] text-band-muted">
            Rank {s.rank} of {total} at this event
          </p>
        </div>
        <div className="text-right">
          <span className="font-display text-[42px] font-bold leading-none tabular-nums text-band-fg">{pct}%</span>
          <span className="block text-[13px] text-band-muted">match</span>
        </div>
      </div>
      <MatchBar pct={pct} className="h-1.5 rounded-none" />
      <div className="grid gap-6 p-6 md:grid-cols-[minmax(0,1fr)_230px]">
        <div>
          <p className="text-[15px] leading-6 text-body">{whyText(s)}</p>
          <dl className="mt-5 space-y-4">
            {CATEGORIES.map((c) => (
              <div key={c.key}>
                <dt className="mb-1.5 text-[13px] font-semibold text-muted">{c.label}</dt>
                <dd>
                  <ChipList
                    items={c.key === "goals" ? p.networkingGoals : p[c.key]}
                    shared={c.key === "goals" ? s.shared.networkingGoals : s.shared[c.key]}
                    tone={c.tone}
                    max={8}
                  />
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="self-start rounded-xl bg-band p-4">
          <p className="mb-3 text-[13px] font-semibold text-band-muted">Score by category</p>
          <Breakdown suggestion={s} />
        </div>
      </div>
      <footer className="flex min-h-[72px] flex-wrap items-center gap-3 border-t border-line px-6 py-3">
        <SuggestionActions suggestion={s} onSend={onSend} variant="hero" />
      </footer>
    </article>
  );
}

/* ---------- 8. Filter panel on the left, badges on the right ---------- */

type StatusKey = "new" | "incoming" | "waiting" | "accepted";
const STATUS_FILTERS: { key: StatusKey; label: string; test: (s: SuggestionView) => boolean }[] = [
  { key: "new", label: "Not contacted", test: (s) => s.action.kind === "none" },
  { key: "incoming", label: "Sent you a request", test: (s) => s.action.kind === "received" && s.action.status === "PENDING" },
  { key: "waiting", label: "Waiting for a reply", test: (s) => s.action.kind === "sent" && s.action.status === "PENDING" },
  { key: "accepted", label: "Accepted", test: (s) => s.action.kind !== "none" && s.action.status === "ACCEPTED" },
];
type CatKey = (typeof CATEGORIES)[number]["key"];
const sharedIn = (s: SuggestionView, c: CatKey) =>
  (c === "goals" ? s.shared.networkingGoals : s.shared[c]).length > 0;

export function FiltersLayout({ items, onSend }: LayoutProps) {
  const [query, setQuery] = useState("");
  const [statuses, setStatuses] = useState<StatusKey[]>([]);
  const [cats, setCats] = useState<CatKey[]>([]);
  const [min, setMin] = useState(0);
  const [sort, setSort] = useState<SortKey>("match");

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const any = query !== "" || statuses.length > 0 || cats.length > 0 || min > 0;
  const clear = () => {
    setQuery("");
    setStatuses([]);
    setCats([]);
    setMin(0);
  };

  const shown = applyView(
    items.filter(
      (s) =>
        (statuses.length === 0 || STATUS_FILTERS.some((f) => statuses.includes(f.key) && f.test(s))) &&
        cats.every((c) => sharedIn(s, c)) &&
        percent(s.similarityScore) >= min,
    ),
    { query, sort },
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[264px_minmax(0,1fr)] lg:items-start">
      <aside className={cn("rounded-2xl bg-surface p-5 lg:sticky lg:top-6", cardShadow)} aria-label="Filters">
        <div className="flex h-8 items-center justify-between">
          <h2 className="inline-flex items-center gap-2 font-display text-[18px] font-bold text-ink">
            <SlidersHorizontal size={18} className="text-brand-ink" aria-hidden /> Filters
          </h2>
          {any && (
            <button onClick={clear} className="rounded-lg px-2 py-1 text-[13px] font-bold text-brand-ink hover:bg-brand-tint">
              Clear all
            </button>
          )}
        </div>

        <label className="relative mt-4 block">
          <span className="sr-only">Search by name</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name"
            className="h-10 w-full rounded-xl bg-track pl-9 pr-3 text-[14px] text-ink ring-1 ring-inset ring-line placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-meter"
          />
        </label>

        <Group title="Request status">
          {STATUS_FILTERS.map((f) => (
            <CheckRow
              key={f.key}
              checked={statuses.includes(f.key)}
              onChange={() => setStatuses((l) => toggle(l, f.key))}
              label={f.label}
              count={items.filter(f.test).length}
            />
          ))}
        </Group>

        <Group title="You share at least one">
          {CATEGORIES.map((c) => (
            <CheckRow
              key={c.key}
              checked={cats.includes(c.key)}
              onChange={() => setCats((l) => toggle(l, c.key))}
              label={c.label}
              dot={c.fill}
              count={items.filter((s) => sharedIn(s, c.key)).length}
            />
          ))}
        </Group>

        <Group title="Minimum match">
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={90}
              step={10}
              value={min}
              onChange={(e) => setMin(Number(e.target.value))}
              aria-label="Minimum match"
              className="range flex-1"
              style={{ background: `linear-gradient(to right, var(--color-meter) ${(min / 90) * 100}%, var(--color-track) ${(min / 90) * 100}%)` }}
            />
            <span className="w-11 text-right text-[14px] font-bold tabular-nums text-ink">{min}%</span>
          </div>
        </Group>
      </aside>

      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[15px] text-page-muted">
            Showing <span className="font-bold text-page-ink">{shown.length}</span> of {items.length} suggestions
          </p>
          <SortSelect value={sort} onChange={setSort} />
        </div>
        {shown.length ? <BadgeGrid items={shown} onSend={onSend} cols={2} /> : <NoResults onClear={clear} />}
      </div>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="mt-5 border-t border-line pt-4">
      <legend className="sr-only">{title}</legend>
      <p aria-hidden className="mb-2 text-[13px] font-semibold text-muted">
        {title}
      </p>
      <div className="space-y-1">{children}</div>
    </fieldset>
  );
}

function CheckRow({
  checked,
  onChange,
  label,
  count,
  dot,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  count: number;
  dot?: string;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1.5 py-1.5 hover:bg-band">
      <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
      <span
        aria-hidden
        className={cn(
          "grid h-5 w-5 shrink-0 place-items-center rounded-md border-[1.5px] transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand",
          checked ? "border-meter bg-meter text-on-brand" : "border-muted",
        )}
      >
        {checked && <Check size={14} strokeWidth={3} />}
      </span>
      {dot && <span aria-hidden className={cn("h-2.5 w-2.5 shrink-0 rounded-full", dot)} />}
      <span className="flex-1 text-[14px] font-medium text-body">{label}</span>
      <span className="text-[13px] tabular-nums text-muted">{count}</span>
    </label>
  );
}
