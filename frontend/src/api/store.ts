// Mock API for the prototype. In Chapter 5 each function here calls the FastAPI
// backend instead, with the same name and return shape, so the pages don't change.

import type { ConnectionSuggestion, Event, RequestStatus, Role, Users } from "@/types";
import {
  connectionRequests,
  events,
  eventRegistrations,
  interests,
  networkingGoals,
  professionalProfiles,
  profileGoals,
  profileInterests,
  profileSkills,
  DEMO_ATTENDEE_ID,
  DEMO_PASSWORD,
  requestSeeds,
  skills,
  TODAY,
  users,
} from "@/mocks/data";
import { calculateSimilarity, generateRankedSuggestions, profileVectors } from "@/services/matching";

/* ---------- ConnectionSuggestion rows (Table 22) ---------- */

const connectionSuggestions: ConnectionSuggestion[] = [];
let nextSuggestionId = 1;
let nextRequestId = 1;

function upsertSuggestion(attendeeId: number, suggestedAttendeeId: number, eventId: number, similarityScore: number) {
  const existing = connectionSuggestions.find(
    (s) => s.attendeeId === attendeeId && s.suggestedAttendeeId === suggestedAttendeeId && s.eventId === eventId,
  );
  if (existing) {
    existing.similarityScore = similarityScore;
    return existing;
  }
  const row = { suggestionId: nextSuggestionId++, attendeeId, suggestedAttendeeId, eventId, similarityScore };
  connectionSuggestions.push(row);
  return row;
}

// Create the suggestion behind every seeded request, then the request itself.
for (const seed of requestSeeds) {
  const score = calculateSimilarity(profileVectors(seed.senderId), profileVectors(seed.recipientId));
  const suggestion = upsertSuggestion(seed.senderId, seed.recipientId, seed.eventId, score);
  connectionRequests.push({ requestId: nextRequestId++, suggestionId: suggestion.suggestionId, status: seed.status });
}

/* ---------- View helpers ---------- */

export interface PersonView {
  userId: number;
  firstName: string;
  lastName: string;
  skills: string[];
  interests: string[];
  networkingGoals: string[];
}

export function personView(userId: number): PersonView {
  const u = users.find((x) => x.userId === userId)!;
  const v = profileVectors(userId);
  return {
    userId,
    firstName: u.firstName,
    lastName: u.lastName,
    skills: v.skillIds.map((id) => skills.find((s) => s.skillId === id)!.skillName),
    interests: v.interestIds.map((id) => interests.find((s) => s.interestId === id)!.interestName),
    networkingGoals: v.goalIds.map((id) => networkingGoals.find((s) => s.goalId === id)!.goalName),
  };
}

/** A user's details as the pages may see them (Table 12 without passwordHash). */
export function getUser(userId: number): Users {
  return users.find((u) => u.userId === userId)!;
}

export function getEvent(eventId: number): Event | undefined {
  return events.find((e) => e.eventId === eventId);
}

export function registeredCount(eventId: number): number {
  return registrations().filter((r) => r.eventId === eventId).length;
}

export function getContactInformation(userId: number): string {
  return professionalProfiles.find((p) => p.userId === userId)?.contactInformation ?? "";
}

/* ---------- UC5: View Connection Suggestions ---------- */

export type SuggestionAction =
  | { kind: "none" }
  | { kind: "sent"; status: RequestStatus }
  | { kind: "received"; status: RequestStatus };

/** What the two profiles have in common, per category (shown in colour on the badge). */
export interface SharedItems {
  skills: string[];
  interests: string[];
  networkingGoals: string[];
  total: number;
}

export interface SuggestionView {
  suggestionId: number;
  rank: number;
  similarityScore: number;
  person: PersonView;
  shared: SharedItems;
  action: SuggestionAction;
}

function sharedItems(me: PersonView, other: PersonView): SharedItems {
  const both = (a: string[], b: string[]) => a.filter((x) => b.includes(x));
  const skills = both(other.skills, me.skills);
  const interests = both(other.interests, me.interests);
  const networkingGoals = both(other.networkingGoals, me.networkingGoals);
  return { skills, interests, networkingGoals, total: skills.length + interests.length + networkingGoals.length };
}

function requestBetween(senderId: number, recipientId: number, eventId: number) {
  const s = connectionSuggestions.find(
    (x) => x.attendeeId === senderId && x.suggestedAttendeeId === recipientId && x.eventId === eventId,
  );
  return s ? connectionRequests.find((r) => r.suggestionId === s.suggestionId) : undefined;
}

export function getSuggestions(attendeeId: number, eventId: number): SuggestionView[] {
  const me = personView(attendeeId);
  return generateRankedSuggestions(attendeeId, eventId).map((m) => {
    const row = upsertSuggestion(attendeeId, m.suggestedAttendeeId, eventId, m.similarityScore);
    const sent = requestBetween(attendeeId, m.suggestedAttendeeId, eventId);
    const received = requestBetween(m.suggestedAttendeeId, attendeeId, eventId);
    const action: SuggestionAction = sent
      ? { kind: "sent", status: sent.status }
      : received
        ? { kind: "received", status: received.status }
        : { kind: "none" };
    return {
      suggestionId: row.suggestionId,
      rank: m.rank,
      similarityScore: row.similarityScore,
      person: personView(m.suggestedAttendeeId),
      shared: sharedItems(me, personView(m.suggestedAttendeeId)),
      action,
    };
  });
}

/* ---------- UC6: Send Connection Request ---------- */

export function sendConnectionRequest(suggestionId: number): RequestStatus {
  const existing = connectionRequests.find((r) => r.suggestionId === suggestionId);
  if (existing) return existing.status; // one request per suggestion (UNIQUE suggestionId)
  connectionRequests.push({ requestId: nextRequestId++, suggestionId, status: "PENDING" });
  return "PENDING";
}

/** ConnectionRequest rows, minus the ones at an event a review stage hides: before you register
 *  for an event, nobody there can have sent you a request (the menu badge and lists must agree). */
function requests() {
  return connectionRequests.filter((r) => {
    if (!hidden) return true;
    const s = connectionSuggestions.find((x) => x.suggestionId === r.suggestionId);
    const involved = s && (s.attendeeId === hidden.attendeeId || s.suggestedAttendeeId === hidden.attendeeId);
    return !(involved && hidden.eventIds.includes(s.eventId));
  });
}

export function pendingIncomingCount(attendeeId: number): number {
  if (reviewStage === "noprofile" && attendeeId === DEMO_ATTENDEE_ID) return 0; // a new attendee has no requests
  return requests().filter((r) => {
    const s = connectionSuggestions.find((x) => x.suggestionId === r.suggestionId);
    return s?.suggestedAttendeeId === attendeeId && r.status === "PENDING";
  }).length;
}

/* ---------- UC7: Respond to Connection Requests ---------- */

/** A request someone sent to this attendee. The contact information is only filled in
 *  once the request is ACCEPTED (UC7 step 4; data privacy, 3.5.2). */
export interface IncomingRequestView {
  requestId: number;
  status: RequestStatus;
  event: Event;
  similarityScore: number;
  person: PersonView;
  shared: SharedItems;
  contactInformation: string | null;
}

export function getIncomingRequests(attendeeId: number): IncomingRequestView[] {
  if (reviewStage === "noprofile" && attendeeId === DEMO_ATTENDEE_ID) return []; // a new attendee has no requests
  const me = personView(attendeeId);
  return requests().flatMap((r) => {
    const s = connectionSuggestions.find((x) => x.suggestionId === r.suggestionId);
    if (!s || s.suggestedAttendeeId !== attendeeId) return [];
    const person = personView(s.attendeeId);
    return [
      {
        requestId: r.requestId,
        status: r.status,
        event: getEvent(s.eventId)!,
        similarityScore: s.similarityScore,
        person,
        shared: sharedItems(me, person),
        contactInformation: r.status === "ACCEPTED" ? getContactInformation(s.attendeeId) : null,
      },
    ];
  });
}

/** Accept or reject a PENDING request sent to this attendee. Answers are final. */
export function respondToRequest(attendeeId: number, requestId: number, answer: "ACCEPTED" | "REJECTED"): RequestStatus | null {
  const r = connectionRequests.find((x) => x.requestId === requestId);
  const s = r && connectionSuggestions.find((x) => x.suggestionId === r.suggestionId);
  if (!r || !s || s.suggestedAttendeeId !== attendeeId) return null; // only the recipient can answer
  if (r.status !== "PENDING") return r.status;
  r.status = answer;
  return answer;
}

/* ---------- Review stages (only for screenshots and the click-through) ----------
   "before":    the attendee before registering for their current event (UC4 figure),
   "noprofile": a first-time attendee: no profile and no registrations yet. */

export type ReviewStage = "normal" | "before" | "noprofile";
let reviewStage: ReviewStage = "normal";
let hidden: { attendeeId: number; eventIds: number[] } | null = null;
/** "noprofile": the attendee's profile reads as empty until they save it on My Profile. */
let profileHidden = false;

export function setReviewStage(stage: ReviewStage) {
  if (stage === reviewStage) return;
  reviewStage = stage;
  hidden = null;
  profileHidden = stage === "noprofile";
  if (stage === "before") {
    const current = activeRegistration(DEMO_ATTENDEE_ID);
    if (current) hidden = { attendeeId: DEMO_ATTENDEE_ID, eventIds: [current.eventId] };
  }
  if (stage === "noprofile") {
    hidden = {
      attendeeId: DEMO_ATTENDEE_ID,
      eventIds: eventRegistrations.filter((r) => r.attendeeId === DEMO_ATTENDEE_ID).map((r) => r.eventId),
    };
  }
}

/** EventRegistration rows, minus the ones a review stage hides. */
function registrations() {
  return eventRegistrations.filter((r) => !(hidden && r.attendeeId === hidden.attendeeId && hidden.eventIds.includes(r.eventId)));
}

/* ---------- UC4: Register for Event ---------- */

/** An event is over once its date has passed (the prototype's today is fixed in the sample data). */
export function hasEnded(event: Event) {
  return event.eventDate < TODAY;
}

/** The attendee's current event: the one registration whose event has not ended (scope 1.7.4). */
export function activeRegistration(attendeeId: number) {
  return registrations().find((r) => r.attendeeId === attendeeId && r.confirmed && !hasEnded(getEvent(r.eventId)!));
}

export interface EventView {
  event: Event;
  organizerName: string;
  /** EventRegistration rows for the event (computed, not stored). */
  registeredCount: number;
  spotsLeft: number;
  isFull: boolean;
  isRegistered: boolean;
  /** Registered for another event that has not ended yet: one active event at a time. */
  hasOtherActiveEvent: boolean;
}

function isRegistered(attendeeId: number, eventId: number) {
  return registrations().some((r) => r.attendeeId === attendeeId && r.eventId === eventId && r.confirmed);
}

export function eventView(eventId: number, attendeeId: number): EventView {
  const event = getEvent(eventId)!;
  const organizer = users.find((u) => u.userId === event.organizerId)!;
  const count = registeredCount(eventId);
  const active = activeRegistration(attendeeId);
  return {
    event,
    organizerName: `${organizer.firstName} ${organizer.lastName}`,
    registeredCount: count,
    spotsLeft: Math.max(event.capacity - count, 0),
    isFull: count >= event.capacity,
    isRegistered: isRegistered(attendeeId, eventId),
    hasOtherActiveEvent: !!active && active.eventId !== eventId,
  };
}

/** Published events that have not ended, soonest first (UC4 step 1: the list of published events). */
export function getPublishedEvents(attendeeId: number): EventView[] {
  return events
    .filter((e) => e.published && !hasEnded(e))
    .sort((a, b) => (a.eventDate + a.startTime).localeCompare(b.eventDate + b.startTime))
    .map((e) => eventView(e.eventId, attendeeId));
}

/** UC4 precondition: the profile has contact information and at least one skill, interest and goal. */
export function hasCompleteProfile(userId: number): boolean {
  if (profileHidden && userId === DEMO_ATTENDEE_ID) return false;
  const profile = professionalProfiles.find((p) => p.userId === userId);
  const v = profileVectors(userId);
  return !!profile?.contactInformation && v.skillIds.length > 0 && v.interestIds.length > 0 && v.goalIds.length > 0;
}

export type RegisterResult = "REGISTERED" | "FULL" | "ALREADY_REGISTERED" | "HAS_ACTIVE_EVENT" | "PROFILE_INCOMPLETE";

export function registerForEvent(attendeeId: number, eventId: number): RegisterResult {
  if (!hasCompleteProfile(attendeeId)) return "PROFILE_INCOMPLETE";
  if (isRegistered(attendeeId, eventId)) return "ALREADY_REGISTERED"; // UNIQUE (attendeeId, eventId)
  const view = eventView(eventId, attendeeId);
  if (view.hasOtherActiveEvent) return "HAS_ACTIVE_EVENT"; // one active event at a time (1.7.4)
  if (view.isFull) return "FULL"; // UC4 alternative flow
  if (hidden && hidden.attendeeId === attendeeId && hidden.eventIds.includes(eventId)) {
    hidden.eventIds = hidden.eventIds.filter((id) => id !== eventId); // review stage: the hidden row comes back
    return "REGISTERED";
  }
  eventRegistrations.push({
    registrationId: Math.max(0, ...eventRegistrations.map((r) => r.registrationId)) + 1,
    attendeeId,
    eventId,
    confirmed: true,
  });
  return "REGISTERED";
}

/** The attendee's current event for Home, or null when there is none. */
export function getCurrentEvent(attendeeId: number): EventView | null {
  const active = activeRegistration(attendeeId);
  return active ? eventView(active.eventId, attendeeId) : null;
}

export function isRegisteredFor(attendeeId: number, eventId: number) {
  return isRegistered(attendeeId, eventId);
}

/* ---------- UC2: Manage Professional Profile ---------- */

export interface Option {
  id: number;
  name: string;
}

/** The seeded lists the attendee chooses from (Tables 14 to 16). */
export function profileOptions() {
  return {
    skills: skills.map((x) => ({ id: x.skillId, name: x.skillName })),
    interests: interests.map((x) => ({ id: x.interestId, name: x.interestName })),
    goals: networkingGoals.map((x) => ({ id: x.goalId, name: x.goalName })),
  };
}

export interface ProfileForm {
  contactInformation: string;
  skillIds: number[];
  interestIds: number[];
  goalIds: number[];
}

export type ProfileField = keyof ProfileForm;

export function getProfileForm(userId: number): ProfileForm {
  if (profileHidden && userId === DEMO_ATTENDEE_ID) return { contactInformation: "", skillIds: [], interestIds: [], goalIds: [] };
  const v = profileVectors(userId);
  return {
    contactInformation: professionalProfiles.find((p) => p.userId === userId)?.contactInformation ?? "",
    skillIds: v.skillIds,
    interestIds: v.interestIds,
    goalIds: v.goalIds,
  };
}

/** Required fields (UC2 alternative flow): contact information (VARCHAR(255)) and at least one
 *  skill, interest and networking goal, since the matching compares all three. */
export function missingProfileFields(form: ProfileForm): ProfileField[] {
  const missing: ProfileField[] = [];
  const contact = form.contactInformation.trim();
  if (!contact || contact.length > 255) missing.push("contactInformation");
  if (form.skillIds.length === 0) missing.push("skillIds");
  if (form.interestIds.length === 0) missing.push("interestIds");
  if (form.goalIds.length === 0) missing.push("goalIds");
  return missing;
}

export type SaveProfileResult = { ok: true; wasComplete: boolean } | { ok: false; missing: ProfileField[] };

export function saveProfile(userId: number, form: ProfileForm): SaveProfileResult {
  const missing = missingProfileFields(form);
  if (missing.length) return { ok: false, missing }; // nothing is saved
  const wasComplete = hasCompleteProfile(userId);
  let profile = professionalProfiles.find((p) => p.userId === userId);
  if (!profile) {
    profile = { profileId: Math.max(0, ...professionalProfiles.map((p) => p.profileId)) + 1, userId, contactInformation: "" };
    professionalProfiles.push(profile);
  }
  profile.contactInformation = form.contactInformation.trim();
  const id = profile.profileId;
  const replace = <T extends { profileId: number }>(rows: T[], next: T[]) => {
    for (let i = rows.length - 1; i >= 0; i--) if (rows[i].profileId === id) rows.splice(i, 1);
    rows.push(...next);
  };
  replace(profileSkills, form.skillIds.map((skillId) => ({ profileId: id, skillId })));
  replace(profileInterests, form.interestIds.map((interestId) => ({ profileId: id, interestId })));
  replace(profileGoals, form.goalIds.map((goalId) => ({ profileId: id, goalId })));
  if (userId === DEMO_ATTENDEE_ID) profileHidden = false;
  return { ok: true, wasComplete };
}

/* ---------- UC8: View Networking Summary ----------
   Calculated from EventRegistration and ConnectionRequest records (4.2.1); nothing is stored. */

export interface SummaryEvent {
  event: Event;
  organizerName: string;
  ended: boolean;
}
export interface SummaryRequest {
  requestId: number;
  status: RequestStatus;
  event: Event;
  person: PersonView;
}
export interface SummaryConnection {
  requestId: number;
  event: Event;
  person: PersonView;
  contactInformation: string;
}
export interface NetworkingSummaryView {
  registeredEvents: SummaryEvent[];
  sentRequests: SummaryRequest[];
  acceptedConnections: SummaryConnection[];
  /** UC8 alternative flow: no networking activity yet. */
  isEmpty: boolean;
}

export function getNetworkingSummary(attendeeId: number): NetworkingSummaryView {
  const noActivity = reviewStage === "noprofile" && attendeeId === DEMO_ATTENDEE_ID; // a new attendee
  const registeredEvents: SummaryEvent[] = noActivity
    ? []
    : registrations()
        .filter((r) => r.attendeeId === attendeeId)
        .map((r) => {
          const event = getEvent(r.eventId)!;
          const o = users.find((u) => u.userId === event.organizerId)!;
          return { event, organizerName: `${o.firstName} ${o.lastName}`, ended: hasEnded(event) };
        })
        // the current event first, then past events, latest first
        .sort((a, b) => Number(a.ended) - Number(b.ended) || b.event.eventDate.localeCompare(a.event.eventDate));

  const rows = noActivity
    ? []
    : requests().flatMap((r) => {
        const s = connectionSuggestions.find((x) => x.suggestionId === r.suggestionId);
        if (!s || (s.attendeeId !== attendeeId && s.suggestedAttendeeId !== attendeeId)) return [];
        const otherId = s.attendeeId === attendeeId ? s.suggestedAttendeeId : s.attendeeId;
        return [{ r, s, sent: s.attendeeId === attendeeId, event: getEvent(s.eventId)!, person: personView(otherId), otherId }];
      });

  const eventOrder = (e: Event) => registeredEvents.findIndex((x) => x.event.eventId === e.eventId);
  const sentRequests = rows
    .filter((x) => x.sent)
    .map((x) => ({ requestId: x.r.requestId, status: x.r.status, event: x.event, person: x.person }));
  // Accepted connections: accepted requests in both directions (requests you sent and requests you accepted)
  const acceptedConnections = rows
    .filter((x) => x.r.status === "ACCEPTED")
    .map((x) => ({ requestId: x.r.requestId, event: x.event, person: x.person, contactInformation: getContactInformation(x.otherId) }))
    .sort((a, b) => eventOrder(a.event) - eventOrder(b.event));

  return {
    registeredEvents,
    sentRequests,
    acceptedConnections,
    isEmpty: registeredEvents.length === 0 && sentRequests.length === 0 && acceptedConnections.length === 0,
  };
}

/* ---------- UC3: Create and Publish Event ----------
   An organizer can create and publish several events (EventOrganizer 1 creates 0..* Event,
   Figure 16). The one-event-at-a-time limit (1.7.4) is on attendees' registrations only. */

/** Event categories (Table 20 category). A fixed list, so the category filter on the event
 *  list page always matches (free text would give "Conference" and "conference"). */
export const EVENT_CATEGORIES = ["Conference", "Workshop", "Meetup", "Exhibition"];

/** The prototype's today (fixed), so the date field can't offer a day that has passed. */
export const TODAY_DATE = TODAY;

export interface OrganizerEventView {
  event: Event;
  /** EventRegistration rows for the event (computed, not stored). */
  registeredCount: number;
}

/** The event management section (UC3 step 1): upcoming events soonest first, past events latest first. */
export function getOrganizerEvents(organizerId: number): { upcoming: OrganizerEventView[]; past: OrganizerEventView[] } {
  const rows = events
    .filter((e) => e.organizerId === organizerId)
    .map((event) => ({ event, registeredCount: registeredCount(event.eventId) }));
  const when = (v: OrganizerEventView) => v.event.eventDate + v.event.startTime;
  return {
    upcoming: rows.filter((r) => !hasEnded(r.event)).sort((a, b) => when(a).localeCompare(when(b))),
    past: rows.filter((r) => hasEnded(r.event)).sort((a, b) => when(b).localeCompare(when(a))),
  };
}

/** The event details the organizer sets (UC3 step 3), as typed in the form. */
export interface EventForm {
  name: string;
  category: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  location: string;
  capacity: string;
}
export type EventField = keyof EventForm;
export type EventFormErrors = Partial<Record<EventField, string>>;

export const EMPTY_EVENT_FORM: EventForm = { name: "", category: "", eventDate: "", startTime: "", endTime: "", location: "", capacity: "" };

/** Event.validateRequiredDetails() (Figure 16): what is missing or wrong, field by field, in page
 *  order; the details are valid when it is empty. Missing details are the UC3 alternative flow;
 *  the end time and capacity rules are Table 20's CHECK constraints. The backend repeats every check. */
export function validateRequiredDetails(form: EventForm): EventFormErrors {
  const e: EventFormErrors = {};
  if (!form.name.trim()) e.name = "Add the event name.";
  if (!form.category) e.category = "Choose a category.";
  if (!form.eventDate) e.eventDate = "Choose the event date.";
  else if (form.eventDate < TODAY) e.eventDate = "Choose a date that hasn't passed.";
  if (!form.startTime) e.startTime = "Choose the start time.";
  if (!form.endTime) e.endTime = "Choose the end time.";
  else if (form.startTime && form.endTime <= form.startTime) e.endTime = "The end time must be after the start time.";
  if (!form.location.trim()) e.location = "Add the location.";
  const capacity = Number(form.capacity);
  if (!form.capacity.trim()) e.capacity = "Add the capacity.";
  else if (!Number.isInteger(capacity) || capacity < 1) e.capacity = "Capacity must be a whole number of at least 1.";
  return e;
}

export type PublishResult = { ok: true; event: Event } | { ok: false; errors: EventFormErrors };

/** UC3 steps 4 and 5, as in Figure 20: EventOrganizer.createEvent(name, category, eventDate,
 *  startTime, endTime, location, capacity) creates the Event, Event.publish() calls
 *  validateRequiredDetails(); only complete details are stored and made available for registration.
 *  In the backend: one POST that takes the organizer from the login session, never from the form. */
export function createEvent(organizerId: number, form: EventForm): PublishResult {
  const errors = validateRequiredDetails(form);
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  const event: Event = {
    eventId: Math.max(...events.map((x) => x.eventId)) + 1,
    organizerId,
    name: form.name.trim(),
    category: form.category,
    eventDate: form.eventDate,
    startTime: form.startTime,
    endTime: form.endTime,
    location: form.location.trim(),
    capacity: Number(form.capacity),
    published: true,
  };
  events.push(event);
  return { ok: true, event };
}

/* ---------- UC1: Sign Up and Log In ----------
   Figure 17: valid and complete account information creates an Attendee or an EventOrganizer
   according to the selected role. Figure 18: the account is found by email, then
   User.authenticate(password) checks the password. Either way the user goes to their role's home. */

/** Prototype only: passwords of accounts created in this session (sample accounts use DEMO_PASSWORD).
 *  The backend never keeps a password: it stores an Argon2id hash in Users.passwordHash (3.5.2). */
const newPasswords = new Map<number, string>();

/** OWASP ASVS 5.0, 6.2.1 and 6.2.5 (Level 1): at least 8 characters; no rules about character types. */
export const MIN_PASSWORD = 8;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function findByEmail(email: string) {
  const e = email.trim().toLowerCase();
  return users.find((u) => u.email.toLowerCase() === e);
}

/** User.authenticate(password) in Figure 16. */
function authenticate(user: Users, password: string) {
  return (newPasswords.get(user.userId) ?? DEMO_PASSWORD) === password;
}

export interface LogInForm { email: string; password: string }
export type LogInField = keyof LogInForm;
export type LogInResult =
  | { ok: true; user: Users }
  | { ok: false; errors: Partial<Record<LogInField, string>> }
  | { ok: false; invalid: true };

/** What is missing in the log in form (UC1 alternative flow: "incomplete"). */
export function logInFormErrors(form: LogInForm): Partial<Record<LogInField, string>> {
  const e: Partial<Record<LogInField, string>> = {};
  if (!form.email.trim()) e.email = "Enter your email.";
  else if (!EMAIL.test(form.email.trim())) e.email = "Enter an email address like name@example.com.";
  if (!form.password) e.password = "Enter your password.";
  return e;
}

/** UC1 Log In. Wrong email and wrong password give the same answer, so the page can't be used
 *  to find out who has an account (OWASP Authentication Cheat Sheet). */
export function logIn(form: LogInForm): LogInResult {
  const errors = logInFormErrors(form);
  if (Object.keys(errors).length) return { ok: false, errors };
  const user = findByEmail(form.email);
  if (!user || !authenticate(user, form.password)) return { ok: false, invalid: true };
  return { ok: true, user };
}

export interface SignUpForm { role: Role | ""; firstName: string; lastName: string; email: string; password: string }
export type SignUpField = keyof SignUpForm;
export type SignUpErrors = Partial<Record<SignUpField, string>>;
export const EMPTY_SIGN_UP: SignUpForm = { role: "", firstName: "", lastName: "", email: "", password: "" };

/** What is missing or wrong in the sign up form, field by field, in page order (UC1 alternative flow).
 *  Lengths follow Table 12: firstName and lastName VARCHAR(50), email VARCHAR(100) UNIQUE. */
export function signUpFormErrors(form: SignUpForm): SignUpErrors {
  const e: SignUpErrors = {};
  if (!form.role) e.role = "Choose Attendee or Event Organizer.";
  if (!form.firstName.trim()) e.firstName = "Add your first name.";
  if (!form.lastName.trim()) e.lastName = "Add your last name.";
  if (!form.email.trim()) e.email = "Add your email.";
  else if (!EMAIL.test(form.email.trim())) e.email = "Enter an email address like name@example.com.";
  else if (findByEmail(form.email)) e.email = "An account with this email already exists. Log in instead.";
  if (!form.password) e.password = "Add a password.";
  else if (form.password.length < MIN_PASSWORD) e.password = `Use at least ${MIN_PASSWORD} characters.`;
  return e;
}

export type SignUpResult = { ok: true; user: Users } | { ok: false; errors: SignUpErrors };

/** UC1 Sign Up: creates the Users row (an Attendee or an EventOrganizer). A new attendee has no
 *  professional profile yet; Home and Events ask them to complete it (UC2, UC4 precondition). */
export function signUp(form: SignUpForm): SignUpResult {
  const errors = signUpFormErrors(form);
  if (Object.keys(errors).length) return { ok: false, errors };
  const user: Users = {
    userId: Math.max(...users.map((u) => u.userId)) + 1,
    firstName: form.firstName.trim(),
    lastName: form.lastName.trim(),
    email: form.email.trim().toLowerCase(),
    role: form.role as Role,
  };
  users.push(user);
  newPasswords.set(user.userId, form.password);
  return { ok: true, user };
}
