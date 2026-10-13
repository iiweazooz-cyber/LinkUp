// Mock API for the prototype. In Chapter 5 each function here calls the FastAPI
// backend instead, with the same name and return shape, so the pages don't change.

import type { ConnectionSuggestion, Event, RequestStatus } from "@/types";
import {
  connectionRequests,
  events,
  eventRegistrations,
  interests,
  networkingGoals,
  professionalProfiles,
  requestSeeds,
  skills,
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

export function getEvent(eventId: number): Event | undefined {
  return events.find((e) => e.eventId === eventId);
}

export function registeredCount(eventId: number): number {
  return eventRegistrations.filter((r) => r.eventId === eventId).length;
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

export function pendingIncomingCount(attendeeId: number): number {
  return connectionRequests.filter((r) => {
    const s = connectionSuggestions.find((x) => x.suggestionId === r.suggestionId);
    return s?.suggestedAttendeeId === attendeeId && r.status === "PENDING";
  }).length;
}

/* ---------- UC4: Register for Event ---------- */

export interface EventView {
  event: Event;
  organizerName: string;
  registeredCount: number;
  spotsLeft: number;
  isFull: boolean;
  isRegistered: boolean;
}

function isRegistered(attendeeId: number, eventId: number) {
  return eventRegistrations.some((r) => r.attendeeId === attendeeId && r.eventId === eventId && r.confirmed);
}

export function eventView(eventId: number, attendeeId: number): EventView {
  const event = getEvent(eventId)!;
  const organizer = users.find((u) => u.userId === event.organizerId)!;
  const count = registeredCount(eventId);
  return {
    event,
    organizerName: `${organizer.firstName} ${organizer.lastName}`,
    registeredCount: count,
    spotsLeft: Math.max(event.capacity - count, 0),
    isFull: count >= event.capacity,
    isRegistered: isRegistered(attendeeId, eventId),
  };
}

/** Published events, soonest first (UC4 step 1: the list of published events). */
export function getPublishedEvents(attendeeId: number): EventView[] {
  return events
    .filter((e) => e.published)
    .sort((a, b) => (a.eventDate + a.startTime).localeCompare(b.eventDate + b.startTime))
    .map((e) => eventView(e.eventId, attendeeId));
}

/** UC4 precondition: the profile has contact information and at least one skill, interest and goal. */
export function hasCompleteProfile(userId: number): boolean {
  const profile = professionalProfiles.find((p) => p.userId === userId);
  const v = profileVectors(userId);
  return !!profile?.contactInformation && v.skillIds.length > 0 && v.interestIds.length > 0 && v.goalIds.length > 0;
}

export type RegisterResult = "REGISTERED" | "FULL" | "ALREADY_REGISTERED" | "PROFILE_INCOMPLETE";

export function registerForEvent(attendeeId: number, eventId: number): RegisterResult {
  if (!hasCompleteProfile(attendeeId)) return "PROFILE_INCOMPLETE";
  if (isRegistered(attendeeId, eventId)) return "ALREADY_REGISTERED"; // UNIQUE (attendeeId, eventId)
  const view = eventView(eventId, attendeeId);
  if (view.isFull) return "FULL"; // UC4 alternative flow
  eventRegistrations.push({
    registrationId: Math.max(0, ...eventRegistrations.map((r) => r.registrationId)) + 1,
    attendeeId,
    eventId,
    confirmed: true,
  });
  return "REGISTERED";
}

/* ---------- Attendee home: your registered events ---------- */

export interface MyEventView extends EventView {
  suggestionCount: number;
  requestsToAnswer: number;
}

export function isRegisteredFor(attendeeId: number, eventId: number) {
  return isRegistered(attendeeId, eventId);
}

export function getMyEvents(attendeeId: number): MyEventView[] {
  return getPublishedEvents(attendeeId)
    .filter((v) => v.isRegistered)
    .map((v) => ({
      ...v,
      suggestionCount: generateRankedSuggestions(attendeeId, v.event.eventId).length,
      requestsToAnswer: connectionRequests.filter((r) => {
        const s = connectionSuggestions.find((x) => x.suggestionId === r.suggestionId);
        return s?.suggestedAttendeeId === attendeeId && s.eventId === v.event.eventId && r.status === "PENDING";
      }).length,
    }));
}
