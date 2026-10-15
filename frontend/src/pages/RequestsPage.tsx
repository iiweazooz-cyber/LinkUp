import { Contact, Inbox } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { getCurrentEvent, getIncomingRequests, respondToRequest, type IncomingRequestView } from "@/api/store";
import { CURRENT_ATTENDEE_ID } from "@/mocks/data";
import { percent } from "@/lib/format";
import { useReviewStage } from "@/lib/review";
import { AppShell } from "@/components/linkup/AppShell";
import { ProfileRows } from "@/components/linkup/AttendeeBadge";
import { Avatar, StatusPill } from "@/components/linkup/bits";
import { EmptyState } from "@/components/linkup/EmptyState";
import { cardClasses, CategoryChip } from "@/components/linkup/events";
import { SectionTitle } from "@/components/linkup/page-controls";
import { Button, buttonClasses } from "@/components/ui/button";
import { ConfirmDialog, DialogClose } from "@/components/ui/dialog";

/** UC7 Respond to Connection Requests: requests other attendees sent to you.
 *  (Requests you sent are part of the networking summary, UC8.) */
export function RequestsPage() {
  const [params] = useSearchParams();
  return <RequestsPageContent key={params.get("state") ?? ""} />;
}

function RequestsPageContent() {
  useReviewStage(); // "noprofile": a new attendee with no requests
  const [items, setItems] = useState(() => getIncomingRequests(CURRENT_ATTENDEE_ID));
  // An answer can't be undone, so it is confirmed once (like Register and Send request).
  const [pending, setPending] = useState<{ request: IncomingRequestView; status: "ACCEPTED" | "REJECTED" } | null>(null);
  const waiting = items.filter((r) => r.status === "PENDING");
  const answered = items.filter((r) => r.status !== "PENDING");

  function answer() {
    if (!pending) return;
    const { request: r, status } = pending;
    setPending(null);
    respondToRequest(CURRENT_ATTENDEE_ID, r.requestId, status);
    setItems(getIncomingRequests(CURRENT_ATTENDEE_ID));
    const name = `${r.person.firstName} ${r.person.lastName}`;
    if (status === "ACCEPTED") {
      toast.success("Request accepted", { description: `You and ${name} can now see each other's contact information.` });
    } else {
      toast.success("Request rejected", { description: `${name} won't see your contact information.` });
    }
  }

  return (
    <AppShell
      role="ATTENDEE"
      header={{
        title: "Connection requests",
        note: "People at your events who want to connect with you. If you accept, you both see each other's contact information.",
      }}
    >
      {items.length === 0 ? (
        <NoRequests />
      ) : (
        <>
          <section aria-labelledby="waiting-title">
            <SectionTitle>
              <span id="waiting-title">Waiting for your answer</span>
            </SectionTitle>
            {waiting.length > 0 ? (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {waiting.map((r) => (
                  <RequestCard key={r.requestId} request={r} onAnswer={(request, status) => setPending({ request, status })} />
                ))}
              </div>
            ) : (
              <p className="rounded-2xl border border-dashed border-pill-line px-6 py-5 text-[15px] text-page-muted">
                No requests are waiting for your answer.
              </p>
            )}
          </section>

          {answered.length > 0 && (
            <section aria-labelledby="answered-title" className="mt-10">
              <SectionTitle>
                <span id="answered-title">Answered</span>
              </SectionTitle>
              <ul className={cardClasses}>
                {answered.map((r) => (
                  <AnsweredRow key={r.requestId} request={r} />
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      <ConfirmDialog
        open={!!pending}
        onOpenChange={(o) => !o && setPending(null)}
        title={
          pending
            ? `${pending.status === "ACCEPTED" ? "Accept" : "Reject"} ${pending.request.person.firstName} ${pending.request.person.lastName}'s request?`
            : ""
        }
        description={
          pending?.status === "ACCEPTED" ? "You'll both see each other's contact information." : "You can't undo this."
        }
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Cancel</Button>
            </DialogClose>
            <Button onClick={answer}>{pending?.status === "REJECTED" ? "Reject" : "Accept"}</Button>
          </>
        }
      />
    </AppShell>
  );
}

/** A request waiting for an answer: the same badge as a suggestion, so you can review the person (UC7 step 2). */
function RequestCard({
  request,
  onAnswer,
}: {
  request: IncomingRequestView;
  onAnswer: (r: IncomingRequestView, status: "ACCEPTED" | "REJECTED") => void;
}) {
  const { person, shared, event } = request;
  const pct = percent(request.similarityScore);
  return (
    <article className={`flex h-full flex-col ${cardClasses}`}>
      {/* Band: the event the request comes from, and how well you match */}
      <div className="flex h-12 items-center justify-between gap-3 bg-band px-5">
        <span className="min-w-0 truncate">
          <CategoryChip>{event.name}</CategoryChip>
        </span>
        <span className="shrink-0 text-[16px] font-bold tabular-nums text-band-fg">
          {pct}% <span className="text-[13px] font-medium text-band-muted">match</span>
        </span>
      </div>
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
      </div>

      <footer className="flex h-[72px] items-center gap-3 border-t border-line px-5">
        <Button
          variant="secondary"
          className="flex-1"
          onClick={() => onAnswer(request, "REJECTED")}
          aria-label={`Reject ${person.firstName} ${person.lastName}`}
        >
          Reject
        </Button>
        <Button className="flex-1" onClick={() => onAnswer(request, "ACCEPTED")} aria-label={`Accept ${person.firstName} ${person.lastName}`}>
          Accept
        </Button>
      </footer>
    </article>
  );
}

/** An answered request: who, which event, the answer, and the contact information if accepted (UC7 step 4). */
function AnsweredRow({ request }: { request: IncomingRequestView }) {
  const { person, event, status, contactInformation } = request;
  return (
    <li className="grid items-center gap-x-6 gap-y-3 border-t border-line px-5 py-4 first:border-t-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto]">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar firstName={person.firstName} lastName={person.lastName} size={40} />
        <div className="min-w-0">
          <p className="truncate font-display text-[16px] font-bold leading-6 text-ink">
            {person.firstName} {person.lastName}
          </p>
          <p className="truncate text-[13px] text-muted">{event.name}</p>
        </div>
      </div>
      {status === "ACCEPTED" && contactInformation ? (
        <p className="flex min-w-0 items-center gap-2.5 text-[14px] text-body">
          <Contact size={17} className="shrink-0 text-brand-ink" aria-hidden />
          <span className="sr-only">Contact information: </span>
          <span className="min-w-0 break-words font-semibold text-ink">{contactInformation}</span>
        </p>
      ) : (
        <p className="text-[14px] text-muted">Request closed</p>
      )}
      <div className="md:justify-self-end">
        <StatusPill status={status} />
      </div>
    </li>
  );
}

/** UC7 precondition not met yet: nobody has sent a request. */
function NoRequests() {
  const current = getCurrentEvent(CURRENT_ATTENDEE_ID);
  return (
    <EmptyState
      icon={Inbox}
      title="No connection requests yet"
      action={
        current ? (
          <Link to={`/events/${current.event.eventId}/suggestions`} className={buttonClasses("primary", "md")}>
            View suggestions
          </Link>
        ) : (
          <Link to="/events" className={buttonClasses("primary", "md")}>
            Browse events
          </Link>
        )
      }
    >
      When someone at your event sends you a request, it appears here.
    </EmptyState>
  );
}
