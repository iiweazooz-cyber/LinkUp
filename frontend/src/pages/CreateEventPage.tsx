import { ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  createEvent,
  EMPTY_EVENT_FORM,
  EVENT_CATEGORIES,
  tomorrowInRiyadh,
  validateRequiredDetails,
  type EventField,
  type EventForm,
} from "@/api/store";
import { cn } from "@/lib/format";
import { AppShell } from "@/components/linkup/AppShell";
import { FieldError, fieldClasses, FormRow, lightButtonClasses, sheetClasses } from "@/components/linkup/form";
import { pageButtonClasses } from "@/components/linkup/page-controls";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, DialogClose } from "@/components/ui/dialog";

/** Fields in page order, and the id of each one's input (a failed publish moves to the first error). */
const FIELD_ID: Record<EventField, string> = {
  name: "event-name",
  category: "event-category",
  eventDate: "event-date",
  startTime: "event-start",
  endTime: "event-end",
  location: "event-location",
  capacity: "event-capacity",
  link: "event-link",
};
const FIELD_ORDER = Object.keys(FIELD_ID) as EventField[];

/** UC3 Create and Publish Event: the organizer sets the event details (name, category, date,
 *  start and end time, location, capacity and an optional link: Table 20) and publishes the event (steps 2 to 5).
 *  Missing details stop publishing and are marked on the form (alternative flow). */
export function CreateEventPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState<EventForm>(EMPTY_EVENT_FORM);
  // After the first try, each field's message shows until it is fixed.
  const [tried, setTried] = useState(false);
  // True while the event is being published, so it can't be published twice
  const [sending, setSending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [jumpTo, setJumpTo] = useState<{ field: EventField } | null>(null);
  useEffect(() => {
    if (!jumpTo) return;
    const el = document.getElementById(FIELD_ID[jumpTo.field]);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [jumpTo]);

  const errors = tried ? validateRequiredDetails(form) : {};
  const set = (field: EventField) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [field]: e.target.value }));
  /** The props every field shares: id, value, red edge and the message under it. */
  const field = (name: EventField, className?: string) => ({
    id: FIELD_ID[name],
    value: form[name],
    onChange: set(name),
    "aria-invalid": !!errors[name],
    "aria-describedby": errors[name] ? `${FIELD_ID[name]}-error` : undefined,
    className: fieldClasses(!!errors[name], className),
  });
  const error = (name: EventField) =>
    errors[name] && (
      <p className="mt-2 text-[13px]">
        <FieldError id={`${FIELD_ID[name]}-error`}>{errors[name]}</FieldError>
      </p>
    );

  function publish() {
    const found = validateRequiredDetails(form);
    const first = FIELD_ORDER.find((f) => found[f]);
    if (first) {
      // UC3 alternative flow: no banner, take the organizer straight to the first field to complete.
      setTried(true);
      setJumpTo({ field: first });
      return;
    }
    setConfirming(true);
  }

  async function confirmPublish() {
    setConfirming(false);
    setSending(true);
    const result = await createEvent(form);
    setSending(false);
    if (!result.ok) return;
    toast.success("Event published", { description: `Attendees can now register for ${result.event.name}.` });
    navigate("/organizer");
  }

  return (
    <AppShell
      role="EVENT_ORGANIZER"
      narrow
      header={{
        title: "Create event",
        note: "Set the event details, then publish it. All fields are required except the event link.",
      }}
    >
      <form
        noValidate
        className={sheetClasses}
        onSubmit={(e) => {
          e.preventDefault();
          publish();
        }}
      >
        <div className="space-y-7 px-8 py-7">
          <FormRow title="Event name" htmlFor={FIELD_ID.name}>
            <input {...field("name")} maxLength={100} placeholder="For example, Cloud Computing Meetup" />
            {error("name")}
          </FormRow>

          <FormRow title="Category" htmlFor={FIELD_ID.category}>
            <div className="relative">
              <select {...field("category", cn("appearance-none pr-10", !form.category && "text-placeholder"))}>
                <option value="" disabled>
                  Choose a category
                </option>
                {EVENT_CATEGORIES.map((c) => (
                  <option key={c} value={c} className="text-page-ink">
                    {c}
                  </option>
                ))}
              </select>
              <ChevronDown size={18} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-pill-icon" aria-hidden />
            </div>
            {error("category")}
          </FormRow>

          {/* Date and time on one row: eventDate, startTime, endTime (end after start: Table 20 CHECK) */}
          <div className="grid gap-x-4 gap-y-7 sm:grid-cols-3">
            <FormRow title="Date" htmlFor={FIELD_ID.eventDate}>
              <input type="date" min={tomorrowInRiyadh()} {...field("eventDate")} />
              {error("eventDate")}
            </FormRow>
            <FormRow title="Start time" htmlFor={FIELD_ID.startTime}>
              <input type="time" {...field("startTime")} />
              {error("startTime")}
            </FormRow>
            <FormRow title="End time" htmlFor={FIELD_ID.endTime}>
              <input type="time" {...field("endTime")} />
              {error("endTime")}
            </FormRow>
          </div>

          <FormRow title="Location" htmlFor={FIELD_ID.location}>
            <input {...field("location")} maxLength={150} placeholder="For example, IMSIU Conference Hall, Riyadh" />
            {error("location")}
          </FormRow>

          <FormRow title="Capacity" htmlFor={FIELD_ID.capacity}>
            {/* As wide as the date field above, so the edges line up */}
            <div className="grid gap-x-4 sm:grid-cols-3">
              <input type="number" inputMode="numeric" min={1} step={1} {...field("capacity")} />
            </div>
            {error("capacity")}
          </FormRow>

          <FormRow title="Event link (optional)" hint="The event's own web page, for example with its schedule and prices." htmlFor={FIELD_ID.link}>
            <input type="url" {...field("link")} maxLength={255} placeholder="For example, https://example.com/cloud-computing-meetup" />
            {error("link")}
          </FormRow>
        </div>

        <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-pill-line bg-pill-bg px-8 py-4">
          <Link to="/organizer" className={lightButtonClasses()}>
            Cancel
          </Link>
          <button type="submit" disabled={sending} className={pageButtonClasses("min-w-[140px]")}>
            Publish event
          </button>
        </footer>
      </form>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Publish ${form.name.trim()}?`}
        description="You can't change the details after publishing."
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Cancel</Button>
            </DialogClose>
            <Button onClick={confirmPublish}>Publish event</Button>
          </>
        }
      />
    </AppShell>
  );
}
