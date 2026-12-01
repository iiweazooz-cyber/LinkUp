import type { Request, Response } from "express";
import type { PoolClient } from "pg";
import type { Event } from "../../frontend/src/types.ts";
import { pool } from "./db.ts";
import { id, requireLogIn, text } from "./auth.ts";
import { hasCompleteProfile } from "./profile.ts";

// Table 20: name VARCHAR(100), location VARCHAR(150), capacity INT (largest value 2147483647), link VARCHAR(255)
const MAX_NAME = 100;
const MAX_LOCATION = 150;
const MAX_CAPACITY = 2147483647;
const MAX_LINK = 255;
// Section 1.7.4: an attendee can be registered for up to three events that have not ended
const MAX_ACTIVE_EVENTS = 3;
// The categories the page offers (EVENT_CATEGORIES in store.ts)
const EVENT_CATEGORIES = ["Conference", "Workshop", "Meetup", "Exhibition"];
// The formats the page sends: only in these formats do dates and times compare correctly as text
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;
// Riyadh is UTC+3 all year (no daylight saving): 3 hours in milliseconds
const RIYADH_OFFSET = 3 * 60 * 60 * 1000;
// The Event columns as the pages expect them: PostgreSQL sends TIME as "HH:MM:SS", the pages show "HH:MM"
export const EVENT_COLUMNS = `"eventId", "organizerId", "name", "category", "eventDate",
  to_char("startTime", 'HH24:MI') AS "startTime", to_char("endTime", 'HH24:MI') AS "endTime",
  "location", "capacity", "published", "link"`;

interface EventForm {
  name: string;
  category: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  location: string;
  capacity: string;
  link: string;
}

// One event in the attendee's list (EventView in store.ts)
export interface EventView {
  event: Event;
  organizerName: string;
  registeredCount: number;
  isFull: boolean;
  isRegistered: boolean;
  hasReachedEventLimit: boolean;
}

// Now in Riyadh as "YYYY-MM-DD HH:MM": toISOString() gives UTC, so the 3 hours are added first
function nowInRiyadh() {
  const iso = new Date(Date.now() + RIYADH_OFFSET).toISOString();
  return iso.slice(0, 10) + " " + iso.slice(11, 16);
}

// Section 1.7.4: an event has ended once its date and end time are before now in Riyadh
export function hasEnded(event: Event) {
  return event.eventDate + " " + event.endTime < nowInRiyadh();
}

// The event's own web page: a whole address that starts with https:// or http://, so an event card opens
// nothing else (a javascript: link, for example)
function validLink(link: string) {
  if (!link.startsWith("https://") && !link.startsWith("http://")) return false;
  try {
    new URL(link); // throws when the rest is not an address, such as "https://" alone or a space in the host
    return true;
  } catch {
    return false;
  }
}

// Event.validateRequiredDetails() (Figure 20): the missing or wrong details in page order; none means complete
function validateRequiredDetails(form: EventForm) {
  // The first 10 characters are today's date, "YYYY-MM-DD"
  const today = nowInRiyadh().slice(0, 10);
  const errors: Partial<Record<keyof EventForm, string>> = {};
  if (!form.name) errors.name = "Add the event name.";
  else if (form.name.length > MAX_NAME) errors.name = `Use at most ${MAX_NAME} characters.`;
  if (!EVENT_CATEGORIES.includes(form.category)) errors.category = "Choose a category.";
  if (!DATE.test(form.eventDate)) errors.eventDate = "Choose the event date.";
  else if (form.eventDate <= today) errors.eventDate = "Choose a date after today.";
  if (!TIME.test(form.startTime)) errors.startTime = "Choose the start time.";
  // The end time is compared only with a start time in the right format
  if (!TIME.test(form.endTime)) errors.endTime = "Choose the end time.";
  else if (!errors.startTime && form.endTime <= form.startTime) errors.endTime = "The end time must be after the start time.";
  if (!form.location) errors.location = "Add the location.";
  else if (form.location.length > MAX_LOCATION) errors.location = `Use at most ${MAX_LOCATION} characters.`;
  const capacity = Number(form.capacity);
  if (!form.capacity) errors.capacity = "Add the capacity.";
  else if (!Number.isInteger(capacity) || capacity < 1) errors.capacity = "Capacity must be a whole number of at least 1.";
  else if (capacity > MAX_CAPACITY) errors.capacity = `Capacity must be at most ${MAX_CAPACITY}.`;
  // The link is optional; a filled one must be a web page address
  if (form.link.length > MAX_LINK) errors.link = `Use at most ${MAX_LINK} characters.`;
  else if (form.link && !validLink(form.link)) errors.link = "Enter a link that starts with https:// or http://.";
  return errors;
}

// Event.publish() (Figure 20): nothing is stored while a detail is missing or wrong
async function publish(organizerId: number, form: EventForm) {
  const errors = validateRequiredDetails(form);
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  const result = await pool.query(
    `INSERT INTO "Event"
       ("organizerId", "name", "category", "eventDate", "startTime", "endTime", "location", "capacity", "published", "link")
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE, $9)
     RETURNING ${EVENT_COLUMNS}`,
    [
      organizerId,
      form.name,
      form.category,
      form.eventDate,
      form.startTime,
      form.endTime,
      form.location,
      Number(form.capacity),
      form.link,
    ],
  );
  const event: Event = result.rows[0];
  return { ok: true, event };
}

// EventOrganizer.createEvent() (Figure 20): the organizer is the logged-in user, never a field of the form
export async function createEvent(request: Request, response: Response) {
  const user = await requireLogIn(request, response, "EVENT_ORGANIZER");
  if (!user) return;
  // Express 5 leaves body undefined when the request has no JSON body
  const body = request.body ?? {};
  const form: EventForm = {
    name: text(body.name).trim(),
    category: text(body.category),
    eventDate: text(body.eventDate),
    startTime: text(body.startTime),
    endTime: text(body.endTime),
    location: text(body.location).trim(),
    capacity: text(body.capacity).trim(),
    link: text(body.link).trim(),
  };
  const result = await publish(user.userId, form);
  if (!result.ok) {
    response.status(400).json(result);
    return;
  }
  response.json(result);
}

// The event management section (UC3 step 1): upcoming events soonest first, past events latest first
export async function getOrganizerEvents(request: Request, response: Response) {
  const user = await requireLogIn(request, response, "EVENT_ORGANIZER");
  if (!user) return;
  const result = await pool.query(
    `SELECT ${EVENT_COLUMNS},
       (SELECT COUNT(*)::int FROM "EventRegistration"
        WHERE "EventRegistration"."eventId" = "Event"."eventId") AS "registeredCount"
     FROM "Event"
     WHERE "organizerId" = $1
     ORDER BY "eventDate", "startTime"`,
    [user.userId],
  );
  const views = result.rows.map((row) => {
    // registeredCount is counted, not stored; the other columns are the event
    const { registeredCount, ...event } = row;
    return { event, registeredCount };
  });
  response.json({
    upcoming: views.filter((view) => !hasEnded(view.event)),
    // The rows come soonest first, so the past events are reversed to show the latest first
    past: views.filter((view) => hasEnded(view.event)).reverse(),
  });
}

// UC4 step 1: the published events that have not ended, soonest first, as this attendee sees them
async function readPublishedEvents(attendeeId: number): Promise<EventView[]> {
  const result = await pool.query(
    `SELECT ${EVENT_COLUMNS},
       "Users"."firstName" || ' ' || "Users"."lastName" AS "organizerName",
       (SELECT COUNT(*)::int FROM "EventRegistration"
        WHERE "EventRegistration"."eventId" = "Event"."eventId") AS "registeredCount",
       EXISTS (SELECT 1 FROM "EventRegistration"
               WHERE "EventRegistration"."eventId" = "Event"."eventId"
                 AND "attendeeId" = $1 AND "confirmed" = TRUE) AS "isRegistered"
     FROM "Event" JOIN "Users" ON "Users"."userId" = "Event"."organizerId"
     WHERE "published" = TRUE
     ORDER BY "eventDate", "startTime"`,
    [attendeeId],
  );
  // hasEnded() is the only clock, so the events that have ended are left out here, not in the SQL
  const rows = result.rows.filter((row) => !hasEnded(row));
  // The events in this list have not ended, so these are the attendee's current registrations (1.7.4)
  const activeEventCount = rows.filter((row) => row.isRegistered).length;
  return rows.map((row) => {
    // organizerName, registeredCount and isRegistered are not columns of Event; the other columns are the event
    const { organizerName, registeredCount, isRegistered, ...event } = row;
    return {
      event,
      organizerName,
      registeredCount,
      isFull: registeredCount >= event.capacity,
      isRegistered,
      // Section 1.7.4: registered for three events in this list (up to three at a time, until one ends)
      hasReachedEventLimit: activeEventCount >= MAX_ACTIVE_EVENTS,
    };
  });
}

// UC4 step 1: the list of published events (getPublishedEvents() in store.ts)
export async function getPublishedEvents(request: Request, response: Response) {
  const user = await requireLogIn(request, response, "ATTENDEE");
  if (!user) return;
  response.json(await readPublishedEvents(user.userId));
}

// Event.hasAvailableCapacity() (Figure 21), on the client of the transaction that holds the lock
async function hasAvailableCapacity(client: PoolClient, event: Event) {
  // Its own query after the lock, so it also counts a registration committed while this request waited
  const result = await client.query(
    'SELECT COUNT(*)::int AS "registeredCount" FROM "EventRegistration" WHERE "eventId" = $1',
    [event.eventId],
  );
  return result.rows[0].registeredCount < event.capacity;
}

// Attendee.registerForEvent() (Figure 21)
export async function registerForEvent(request: Request, response: Response) {
  const user = await requireLogIn(request, response, "ATTENDEE");
  if (!user) return;
  // Table 7 precondition: a complete professional profile
  if (!(await hasCompleteProfile(user.userId))) {
    response.json("PROFILE_INCOMPLETE");
    return;
  }
  const eventId = id(request.params.eventId);
  const views = await readPublishedEvents(user.userId);
  const view = views.find((item) => item.event.eventId === eventId);
  // Only an event in the attendee's list: not one that does not exist, is not published or has ended
  if (!view) {
    response.status(404).json({ ok: false });
    return;
  }
  if (view.isRegistered) {
    response.json("ALREADY_REGISTERED");
    return;
  }
  if (view.hasReachedEventLimit) {
    response.json("EVENT_LIMIT_REACHED");
    return;
  }
  let capacityAvailable = false;
  // A transaction needs one client: the pool could run each query on a different connection
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // Locks the event row until COMMIT, so two attendees cannot take the last place at the same time (3.5.4)
    await client.query('SELECT "eventId" FROM "Event" WHERE "eventId" = $1 FOR UPDATE', [eventId]);
    capacityAvailable = await hasAvailableCapacity(client, view.event);
    // Figure 21: the EventRegistration is created and confirmed
    if (capacityAvailable) {
      await client.query(
        'INSERT INTO "EventRegistration" ("attendeeId", "eventId", "confirmed") VALUES ($1, $2, TRUE)',
        [user.userId, eventId],
      );
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  // UC4 alternative flow: the event has reached its capacity
  response.json(capacityAvailable ? "REGISTERED" : "FULL");
}
