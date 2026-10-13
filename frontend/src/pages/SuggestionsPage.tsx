import { CalendarDays, Clock3, MapPin, UsersRound, type LucideIcon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { getEvent, getSuggestions, sendConnectionRequest, type SuggestionView } from "@/api/store";
import { CURRENT_ATTENDEE_ID } from "@/mocks/data";
import { formatDate, formatTime } from "@/lib/format";
import { AppShell } from "@/components/linkup/AppShell";
import { EmptyState } from "@/components/linkup/EmptyState";
import { Button, buttonClasses } from "@/components/ui/button";
import { ConfirmDialog, DialogClose } from "@/components/ui/dialog";
import { useLayout, type Layout } from "@/lib/design";
import { BadgeGrid, BreakdownLayout, PodiumLayout, SpotlightLayout, type LayoutProps } from "./suggestions/CardLayouts";
import { BannerLayout, FiltersLayout, ListLayout, SplitLayout } from "./suggestions/ToolLayouts";

/** Temporary: the eight layouts to choose from (?layout=...). */
const LAYOUT_VIEWS: Record<Layout, (p: LayoutProps) => ReactNode> = {
  badges: BadgeGrid,
  spotlight: SpotlightLayout,
  podium: PodiumLayout,
  list: ListLayout,
  banner: BannerLayout,
  breakdown: BreakdownLayout,
  split: SplitLayout,
  filters: FiltersLayout,
};

function layoutNote(layout: Layout, n: number) {
  const ranked = `${n} attendees from this event, ranked by shared skills, interests and networking goals.`;
  switch (layout) {
    case "list":
      return `${ranked} The tags are what you share with each person.`;
    case "banner":
      return "Ranked by shared skills, interests and networking goals. Coloured tags are the ones you share with them.";
    case "breakdown":
      return `${n} attendees from this event. Each person gets a score for skills, interests and networking goals, and the match is the average of the three.`;
    case "split":
      return `${ranked} Select a person to see what you share.`;
    default:
      return `${ranked} Coloured tags are the ones you share with them.`;
  }
}

/** UC5 View Connection Suggestions, with UC6 Send Connection Request. */
export function SuggestionsPage() {
  const eventId = Number(useParams().eventId);
  const [params] = useSearchParams();
  const forced = params.get("state"); // "loading" | "empty" for review screenshots
  const event = getEvent(eventId);
  const layout = useLayout();
  const View = LAYOUT_VIEWS[layout];

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<SuggestionView[]>([]);
  const [target, setTarget] = useState<SuggestionView | null>(null);

  useEffect(() => {
    if (forced === "loading") return;
    const t = setTimeout(() => {
      setItems(forced === "empty" ? [] : getSuggestions(CURRENT_ATTENDEE_ID, eventId));
      setLoading(false);
    }, 450);
    return () => clearTimeout(t);
  }, [eventId, forced]);

  function confirmSend() {
    if (!target) return;
    sendConnectionRequest(target.suggestionId);
    setItems((list) =>
      list.map((s) =>
        s.suggestionId === target.suggestionId ? { ...s, action: { kind: "sent", status: "PENDING" } } : s,
      ),
    );
    toast.success("Request sent", {
      description: `${target.person.firstName} ${target.person.lastName} can now accept or reject it.`,
    });
    setTarget(null);
  }

  if (!event) return null;

  return (
    <AppShell
      role="ATTENDEE"
      header={{
        title: "Connection suggestions",
        back: { to: "/", label: "Home" },
        meta: layout === "banner" && !loading && items.length > 0 ? undefined : (
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-8 items-center rounded-full bg-pill-bg px-3 text-[14px] font-bold text-pill-fg ring-1 ring-inset ring-pill-line">
              {event.name}
            </span>
            <MetaPill icon={CalendarDays}>{formatDate(event.eventDate)}</MetaPill>
            <MetaPill icon={Clock3}>
              {formatTime(event.startTime)} to {formatTime(event.endTime)}
            </MetaPill>
            <MetaPill icon={MapPin}>{event.location}</MetaPill>
          </div>
        ),
        note: !loading && items.length > 0 ? layoutNote(layout, items.length) : undefined,
      }}
    >
      {loading ? (
        <LoadingBadges />
      ) : items.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          title="No relevant suggestions yet"
          action={
            <Link to="/profile" className={buttonClasses("primary", "md")}>
              Update profile
            </Link>
          }
        >
          Add more skills, interests or networking goals to your profile to improve future suggestions.
        </EmptyState>
      ) : (
        <View items={items} onSend={setTarget} event={event} />
      )}

      <ConfirmDialog
        open={!!target}
        onOpenChange={(o) => !o && setTarget(null)}
        title={target ? `Send a connection request to ${target.person.firstName} ${target.person.lastName}?` : ""}
        description={
          target
            ? `${target.person.firstName} will see your profile and can accept or reject the request. Your contact information is shared only if ${target.person.firstName} accepts.`
            : ""
        }
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Cancel</Button>
            </DialogClose>
            <Button onClick={confirmSend}>Send request</Button>
          </>
        }
      />
    </AppShell>
  );
}

function LoadingBadges() {
  return (
    <div>
      <p className="mb-4 rounded-xl bg-surface px-4 py-3 text-[14px] text-muted">Finding attendees with shared skills, interests and networking goals</p>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="overflow-hidden rounded-2xl border border-line bg-surface">
            <div className="h-12 animate-pulse bg-band" />
            <div className="space-y-4 p-5">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 animate-pulse rounded-full bg-chip" />
                <div className="h-5 w-40 animate-pulse rounded bg-chip" />
              </div>
              {[0, 1, 2].map((r) => (
                <div key={r} className="space-y-2">
                  <div className="h-3 w-16 animate-pulse rounded bg-chip" />
                  <div className="flex gap-1.5">
                    <div className="h-7 w-20 animate-pulse rounded-full bg-chip" />
                    <div className="h-7 w-24 animate-pulse rounded-full bg-chip" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MetaPill({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-pill-bg px-3 text-[14px] font-medium text-pill-fg ring-1 ring-inset ring-pill-line">
      <Icon size={15} className="text-pill-icon" aria-hidden />
      {children}
    </span>
  );
}
