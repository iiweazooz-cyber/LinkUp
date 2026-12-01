// The pages' calls to the LinkUp server (backend/src/app.ts): each function sends one page action to its
// /api endpoint and gives back the answer. The server takes the user from the session cookie, never from what
// the page sends.

import { toast } from "sonner";
import type { Event, RequestStatus, Role, Users } from "@/types";

/** Sends one request to the server and gives back its answer (JSON). */
async function request(method: string, path: string, body?: unknown) {
  let response: Response | undefined;
  try {
    response = await fetch(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    // No answer at all: the server is off or the internet connection dropped
  }
  // 200: the answer; 400: what to correct on a form; from Log In, 401: a wrong email or password, and
  // 403: an email that is not confirmed yet
  const logInAnswer = path === "/api/login" && (response?.status === 401 || response?.status === 403);
  if (response && (response.ok || response.status === 400 || logInAnswer)) {
    return response.json();
  }
  if (response && (response.status === 401 || response.status === 403)) {
    // Not logged in or the 8-hour session has ended (401), or a page of the other role (403): Log in opens (3.5.2)
    window.location.hash = "#/login";
  } else {
    // 3.5.3 Error Messages: no answer, a server error, or a 404 (it changed since the page was opened).
    // The id keeps it to one message when several requests fail at once
    toast.error("Something went wrong", { id: "request-failed", description: "Reload the page and try again." });
  }
  // The page stops where it is: this request is left unfinished, so the code waiting for it never runs
  return new Promise(() => {});
}

/* ---------- UC5: View Connection Suggestions ---------- */

export interface PersonView {
  userId: number;
  firstName: string;
  lastName: string;
  skills: string[];
  interests: string[];
  networkingGoals: string[];
}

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
  /** Filled in only once the request between you is ACCEPTED, sent or received (data privacy, 3.5.2). */
  contactInformation: ContactInformation | null;
}

/** The Suggestions page in one answer: the event (null when it doesn't exist), whether it has ended, whether
 *  you are registered for it, how many attendees are, and the ranked suggestions (only for an event you are
 *  registered for that has not ended: UC5 precondition, 1.7.4). */
export interface SuggestionsPageView {
  event: Event | null;
  ended: boolean;
  registered: boolean;
  registeredCount: number;
  suggestions: SuggestionView[];
}

export async function getSuggestions(eventId: number): Promise<SuggestionsPageView> {
  return request("GET", `/api/events/${eventId}/suggestions`);
}

/* ---------- UC6: Send Connection Request ---------- */

/** One request per suggestion (UNIQUE suggestionId): the answer is the request's status, PENDING when it is new. */
export async function sendConnectionRequest(suggestionId: number): Promise<RequestStatus> {
  return request("POST", `/api/suggestions/${suggestionId}/request`);
}

/** The number on the Requests menu item: the requests sent to you that wait for your answer. */
export async function pendingIncomingCount(): Promise<number> {
  return request("GET", "/api/requests/pending-count");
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
  contactInformation: ContactInformation | null;
}

/** The requests sent to you, oldest first. */
export async function getIncomingRequests(): Promise<IncomingRequestView[]> {
  return request("GET", "/api/requests");
}

/** Accept or reject a PENDING request sent to you. Answers are final: the answer is the stored status. */
export async function respondToRequest(requestId: number, answer: "ACCEPTED" | "REJECTED"): Promise<RequestStatus> {
  const action = answer === "ACCEPTED" ? "accept" : "reject";
  return request("POST", `/api/requests/${requestId}/${action}`);
}

/* ---------- UC4: Register for Event ---------- */

export interface EventView {
  event: Event;
  organizerName: string;
  /** EventRegistration rows for the event (computed, not stored). */
  registeredCount: number;
  isFull: boolean;
  isRegistered: boolean;
  /** Registered for three events that have not ended yet: up to three active events at a time. */
  hasReachedEventLimit: boolean;
}

/** Published events that have not ended, soonest first (UC4 step 1: the list of published events). */
export async function getPublishedEvents(): Promise<EventView[]> {
  return request("GET", "/api/events");
}

/** The attendee's current events for Home: the events in the list they are registered for (1.7.4), soonest first. */
export async function getCurrentEvents(): Promise<EventView[]> {
  const events = await getPublishedEvents();
  return events.filter((view) => view.isRegistered);
}

/** UC4 precondition: the profile has contact information and at least one skill, interest and goal. */
export async function hasCompleteProfile(): Promise<boolean> {
  const form = await getProfileForm();
  return missingProfileFields(form).length === 0;
}

export type RegisterResult = "REGISTERED" | "FULL" | "ALREADY_REGISTERED" | "EVENT_LIMIT_REACHED" | "PROFILE_INCOMPLETE";

export async function registerForEvent(eventId: number): Promise<RegisterResult> {
  return request("POST", `/api/events/${eventId}/register`);
}

/* ---------- UC2: Manage Professional Profile ---------- */

export interface Option {
  id: number;
  name: string;
}

/** The seeded lists the attendee chooses from (Tables 14 to 16). */
export interface ProfileOptions {
  skills: Option[];
  interests: Option[];
  goals: Option[];
}

export async function profileOptions(): Promise<ProfileOptions> {
  return request("GET", "/api/profile/options");
}

export interface ProfileForm {
  contactEmail: string;
  phoneNumber: string;
  skillIds: number[];
  interestIds: number[];
  goalIds: number[];
}

export type ProfileField = keyof ProfileForm;

export const EMPTY_PROFILE_FORM: ProfileForm = {
  contactEmail: "",
  phoneNumber: "",
  skillIds: [],
  interestIds: [],
  goalIds: [],
};

/** An attendee's ways to contact (Table 13). The other attendee sees them only once a request between them is
 *  accepted (3.5.2), and only the filled ones. */
export interface ContactInformation {
  contactEmail: string;
  phoneNumber: string;
}

/** Table 13: contactEmail VARCHAR(100) and phoneNumber VARCHAR(20). */
export const MAX_CONTACT_EMAIL = 100;
export const MAX_PHONE = 20;
// Digits, spaces and hyphens, with a + only at the start
const PHONE = /^\+?[0-9 -]+$/;

/** A phone number has 7 to 15 digits (an international number has at most 15). */
function validPhoneNumber(phone: string) {
  const digits = phone.replace(/[^0-9]/g, "").length;
  return PHONE.test(phone) && digits >= 7 && digits <= 15 && phone.length <= MAX_PHONE;
}

/** The saved profile (an empty form for an attendee who has not saved one yet). */
export async function getProfileForm(): Promise<ProfileForm> {
  return request("GET", "/api/profile");
}

/** What is missing or wrong, in page order (UC2 alternative flow): at least one way to contact, and a filled one
 *  must be valid; at least one skill, interest and networking goal, since the matching compares all three. */
export function missingProfileFields(form: ProfileForm): ProfileField[] {
  const missing: ProfileField[] = [];
  const email = form.contactEmail.trim();
  const phone = form.phoneNumber.trim();
  const noContact = !email && !phone;
  if (noContact || (email && !(EMAIL.test(email) && email.length <= MAX_CONTACT_EMAIL))) missing.push("contactEmail");
  if (noContact || (phone && !validPhoneNumber(phone))) missing.push("phoneNumber");
  if (form.skillIds.length === 0) missing.push("skillIds");
  if (form.interestIds.length === 0) missing.push("interestIds");
  if (form.goalIds.length === 0) missing.push("goalIds");
  return missing;
}

export type SaveProfileResult = { ok: true; wasComplete: boolean } | { ok: false; missing: ProfileField[] };

/** Missing fields are answered on the page; a complete profile goes to the server, which checks it again. */
export async function saveProfile(form: ProfileForm): Promise<SaveProfileResult> {
  const missing = missingProfileFields(form);
  if (missing.length) return { ok: false, missing }; // nothing is saved
  return request("PUT", "/api/profile", form);
}

/* ---------- UC8: View Networking Summary ----------
   Calculated by the server from EventRegistration and ConnectionRequest records (4.2.1); nothing is stored. */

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
  contactInformation: ContactInformation;
}
export interface NetworkingSummaryView {
  registeredEvents: SummaryEvent[];
  sentRequests: SummaryRequest[];
  acceptedConnections: SummaryConnection[];
  /** UC8 alternative flow: no networking activity yet. */
  isEmpty: boolean;
}

export async function getNetworkingSummary(): Promise<NetworkingSummaryView> {
  return request("GET", "/api/summary");
}

/* ---------- UC3: Create and Publish Event ----------
   An organizer can create and publish several events (EventOrganizer 1 creates 0..* Event,
   Figure 16). The limit of three events at a time (1.7.4) is on attendees' registrations only. */

/** Event categories (Table 20 category). A fixed list, so the category filter on the event
 *  list page always matches (free text would give "Conference" and "conference"). */
export const EVENT_CATEGORIES = ["Conference", "Workshop", "Meetup", "Exhibition"];

// Riyadh is UTC+3 all year (no daylight saving): 3 hours in milliseconds
const RIYADH_OFFSET = 3 * 60 * 60 * 1000;

/** Tomorrow in Riyadh as "YYYY-MM-DD": events start from tomorrow, so the date field can't offer today or a past day
 *  (the server checks it again with its own clock). toISOString() gives UTC, so 3 hours and 1 day are added first. */
export function tomorrowInRiyadh() {
  return new Date(Date.now() + RIYADH_OFFSET + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export interface OrganizerEventView {
  event: Event;
  /** EventRegistration rows for the event (computed, not stored). */
  registeredCount: number;
}

export interface OrganizerEvents {
  upcoming: OrganizerEventView[];
  past: OrganizerEventView[];
}

/** The event management section (UC3 step 1): upcoming events soonest first, past events latest first. */
export async function getOrganizerEvents(): Promise<OrganizerEvents> {
  return request("GET", "/api/organizer/events");
}

/** The event details the organizer sets (UC3 step 3), as typed in the form; the link is optional. */
export interface EventForm {
  name: string;
  category: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  location: string;
  capacity: string;
  link: string;
}
export type EventField = keyof EventForm;
export type EventFormErrors = Partial<Record<EventField, string>>;

export const EMPTY_EVENT_FORM: EventForm = { name: "", category: "", eventDate: "", startTime: "", endTime: "", location: "", capacity: "", link: "" };

// Table 20: capacity is an INT, whose largest value is 2147483647
const MAX_CAPACITY = 2147483647;

/** The event's own web page: a whole address that starts with https:// or http://, so an event
 *  card opens nothing else (a javascript: link, for example). The backend has the same check. */
function validLink(link: string) {
  if (!link.startsWith("https://") && !link.startsWith("http://")) return false;
  try {
    new URL(link); // throws when the rest is not an address, such as "https://" alone or a space in the host
    return true;
  } catch {
    return false;
  }
}

/** Event.validateRequiredDetails() (Figure 16): what is missing or wrong, field by field, in page
 *  order; the details are valid when it is empty. Missing details are the UC3 alternative flow;
 *  the end time and capacity rules are Table 20's CHECK constraints. The backend repeats every check. */
export function validateRequiredDetails(form: EventForm): EventFormErrors {
  const errors: EventFormErrors = {};
  if (!form.name.trim()) errors.name = "Add the event name.";
  if (!form.category) errors.category = "Choose a category.";
  if (!form.eventDate) errors.eventDate = "Choose the event date.";
  else if (form.eventDate < tomorrowInRiyadh()) errors.eventDate = "Choose a date after today.";
  if (!form.startTime) errors.startTime = "Choose the start time.";
  if (!form.endTime) errors.endTime = "Choose the end time.";
  else if (form.startTime && form.endTime <= form.startTime) errors.endTime = "The end time must be after the start time.";
  if (!form.location.trim()) errors.location = "Add the location.";
  const capacity = Number(form.capacity);
  if (!form.capacity.trim()) errors.capacity = "Add the capacity.";
  else if (!Number.isInteger(capacity) || capacity < 1) errors.capacity = "Capacity must be a whole number of at least 1.";
  else if (capacity > MAX_CAPACITY) errors.capacity = `Capacity must be at most ${MAX_CAPACITY}.`;
  // The link is optional; a filled one must be a web page address (the input stops at 255 characters)
  const link = form.link.trim();
  if (link && !validLink(link)) errors.link = "Enter a link that starts with https:// or http://.";
  return errors;
}

export type PublishResult = { ok: true; event: Event } | { ok: false; errors: EventFormErrors };

/** UC3 steps 4 and 5, as in Figure 20: EventOrganizer.createEvent(name, category, eventDate,
 *  startTime, endTime, location, capacity, link) creates the Event, Event.publish() calls
 *  validateRequiredDetails(); only complete details are stored and made available for registration.
 *  The server takes the organizer from the login session, never from the form, and repeats every check. */
export async function createEvent(form: EventForm): Promise<PublishResult> {
  return request("POST", "/api/events", form);
}

/* ---------- UC1: Sign Up and Log In ----------
   Figure 17: valid and complete account information creates an Attendee or an EventOrganizer
   according to the selected role, and a link to confirm the email is emailed. Figure 18: the account
   is found by email, then User.authenticate(password) checks the password, and the user goes to
   their role's home. */

/** OWASP ASVS 5.0, 6.2.1 and 6.2.5 (Level 1): at least 8 characters; no rules about character types. */
export const MIN_PASSWORD = 8;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_TAKEN = "An account with this email already exists. Log in instead.";

export interface LogInForm { email: string; password: string }
export type LogInField = keyof LogInForm;
export type LogInResult =
  | { ok: true; user: Users }
  | { ok: false; errors: Partial<Record<LogInField, string>> }
  | { ok: false; invalid: true }
  | { ok: false; unconfirmed: true };

/** What is missing in the log in form (UC1 alternative flow: "incomplete"). */
export function logInFormErrors(form: LogInForm): Partial<Record<LogInField, string>> {
  const errors: Partial<Record<LogInField, string>> = {};
  if (!form.email.trim()) errors.email = "Enter your email.";
  else if (!EMAIL.test(form.email.trim())) errors.email = "Enter an email address like name@example.com.";
  if (!form.password) errors.password = "Enter your password.";
  return errors;
}

/** UC1 Log In. Incomplete details are answered on the page; the server answers a wrong email and a wrong
 *  password the same way, so the page can't be used to find out who has an account (OWASP Authentication
 *  Cheat Sheet). token comes from the link in the confirmation email: the first log in with it confirms the
 *  email; without it, an email that is not confirmed yet gets a new link (3.5.2). */
export async function logIn(form: LogInForm, token: string | null): Promise<LogInResult> {
  const errors = logInFormErrors(form);
  if (Object.keys(errors).length) return { ok: false, errors };
  return request("POST", "/api/login", { ...form, token });
}

export interface SignUpForm { role: Role | ""; firstName: string; lastName: string; email: string; password: string }
export type SignUpField = keyof SignUpForm;
export type SignUpErrors = Partial<Record<SignUpField, string>>;
export const EMPTY_SIGN_UP: SignUpForm = { role: "", firstName: "", lastName: "", email: "", password: "" };

/** Emails the server said already have an account: the page can't read the Users table, so it remembers them. */
const takenEmails = new Set<string>();

/** What is missing or wrong in the sign up form, field by field, in page order (UC1 alternative flow).
 *  The fields' maxLength keeps them within Table 12: firstName and lastName VARCHAR(50), email VARCHAR(100). */
export function signUpFormErrors(form: SignUpForm): SignUpErrors {
  const errors: SignUpErrors = {};
  if (!form.role) errors.role = "Choose Attendee or Event Organizer.";
  if (!form.firstName.trim()) errors.firstName = "Add your first name.";
  if (!form.lastName.trim()) errors.lastName = "Add your last name.";
  if (!form.email.trim()) errors.email = "Add your email.";
  else if (!EMAIL.test(form.email.trim())) errors.email = "Enter an email address like name@example.com.";
  else if (takenEmails.has(form.email.trim().toLowerCase())) errors.email = EMAIL_TAKEN;
  if (!form.password) errors.password = "Add a password.";
  else if (form.password.length < MIN_PASSWORD) errors.password = `Use at least ${MIN_PASSWORD} characters.`;
  return errors;
}

export type SignUpResult = { ok: true } | { ok: false; errors: SignUpErrors };

/** UC1 Sign Up: the server creates the Users row (an Attendee or an EventOrganizer) and emails a link; the
 *  user opens it and logs in, which confirms the email (3.5.2). A new attendee has no professional profile
 *  yet; Home and Events ask them to complete it (UC2, UC4 precondition). */
export async function signUp(form: SignUpForm): Promise<SignUpResult> {
  const errors = signUpFormErrors(form);
  if (Object.keys(errors).length) return { ok: false, errors };
  const result: SignUpResult = await request("POST", "/api/signup", form);
  if (!result.ok && result.errors.email === EMAIL_TAKEN) takenEmails.add(form.email.trim().toLowerCase());
  return result;
}
