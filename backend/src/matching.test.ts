import { test, after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { app } from "./app.ts";
import { pool } from "./db.ts";
import type { SuggestionView } from "./matching.ts";

const server = app.listen(0);
await once(server, "listening");
const { port } = server.address() as AddressInfo;

after(async () => {
  server.close();
  await pool.end();
});

function get(path: string, cookie = "") {
  return fetch(`http://localhost:${port}${path}`, { headers: { Cookie: cookie } });
}

// Sends a JSON body, as the pages do
function post(path: string, body: object, cookie = "") {
  return fetch(`http://localhost:${port}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify(body),
  });
}

// The part of Set-Cookie that a browser keeps and sends back: "session=<value>"
function sessionCookie(response: Response) {
  return response.headers.getSetCookie()[0].split(";")[0];
}

// Every sample account's password is linkup2026
async function logIn(email: string) {
  return sessionCookie(await post("/api/login", { email, password: "linkup2026" }));
}

// Contact information with only an email, as seed.sql and the tests' saved profiles have
function onlyEmail(contactEmail: string) {
  return { contactEmail, phoneNumber: "" };
}

// The parts of each suggestion that the test vectors give
function vectors(suggestions: SuggestionView[]) {
  return suggestions.map((suggestion) => ({
    rank: suggestion.rank,
    firstName: suggestion.person.firstName,
    similarityScore: suggestion.similarityScore,
    action: suggestion.action,
  }));
}

function suggestionIds(suggestions: SuggestionView[]) {
  return suggestions.map((suggestion) => suggestion.suggestionId);
}

const faisalCookie = await logIn("faisal.alotaibi@example.com");
const reemCookie = await logIn("reem.aldosari@example.com");
const nasserCookie = await logIn("nasser.alfaraj@example.com");

const dataAndAiCareerForum = {
  eventId: 1,
  organizerId: 268,
  name: "Data & AI Career Forum",
  category: "Conference",
  eventDate: "2026-12-29",
  startTime: "09:00",
  endTime: "14:00",
  location: "IMSIU Conference Hall, Riyadh",
  capacity: 120,
  published: true,
  link: "",
};

const noSuggestionsForUnknownEvent = {
  event: null,
  ended: false,
  registered: false,
  registeredCount: 0,
  suggestions: [],
};

test("Faisal at event 1 gets the six test vectors, highest first, and nobody else", async () => {
  const response = await get("/api/events/1/suggestions", faisalCookie);
  assert.equal(response.status, 200);
  const answer = await response.json();
  assert.deepEqual(answer.event, dataAndAiCareerForum);
  assert.equal(answer.ended, false);
  assert.equal(answer.registered, true);
  assert.equal(answer.registeredCount, 78);
  assert.deepEqual(vectors(answer.suggestions), [
    { rank: 1, firstName: "Reem", similarityScore: 0.8056, action: { kind: "sent", status: "ACCEPTED" } },
    { rank: 2, firstName: "Omar", similarityScore: 0.5813, action: { kind: "received", status: "PENDING" } },
    { rank: 3, firstName: "Sara", similarityScore: 0.5556, action: { kind: "sent", status: "PENDING" } },
    { rank: 4, firstName: "Lama", similarityScore: 0.3740, action: { kind: "received", status: "PENDING" } },
    { rank: 5, firstName: "Khalid", similarityScore: 0.2629, action: { kind: "received", status: "PENDING" } },
    { rank: 6, firstName: "Noura", similarityScore: 0.1111, action: { kind: "none" } },
  ]);

  // Reem's whole badge: her names in ID order, the ones she shares with Faisal, and his accepted request
  assert.deepEqual(answer.suggestions[0], {
    // seed.sql: suggestion 2 is Faisal's suggestion of Reem, behind his accepted request
    suggestionId: 2,
    rank: 1,
    similarityScore: 0.8056,
    person: {
      userId: 6,
      firstName: "Reem",
      lastName: "Aldosari",
      skills: ["Python", "Data Analysis", "Machine Learning", "Deep Learning"],
      interests: ["Artificial Intelligence", "Healthcare Technology", "Robotics"],
      networkingGoals: ["Career opportunities", "Research collaboration"],
    },
    shared: {
      skills: ["Python", "Data Analysis", "Machine Learning"],
      interests: ["Artificial Intelligence", "Healthcare Technology"],
      networkingGoals: ["Career opportunities", "Research collaboration"],
      total: 7,
    },
    action: { kind: "sent", status: "ACCEPTED" },
    contactInformation: onlyEmail("reem.aldosari@example.com"),
  });
});

test("the contact information comes only with an accepted request, sent or received (3.5.2)", async () => {
  // Faisal sent the request that Reem accepted; his other requests are pending, and Noura has none
  const faisal = await (await get("/api/events/1/suggestions", faisalCookie)).json();
  assert.deepEqual(
    faisal.suggestions.map((suggestion: SuggestionView) => [suggestion.person.firstName, suggestion.contactInformation]),
    [
      ["Reem", onlyEmail("reem.aldosari@example.com")],
      ["Omar", null],
      ["Sara", null],
      ["Lama", null],
      ["Khalid", null],
      ["Noura", null],
    ],
  );
  // Reem received it: Faisal's badge on her page shows his contact information
  const reem = await (await get("/api/events/1/suggestions", reemCookie)).json();
  const faisalBadge = reem.suggestions.find((suggestion: SuggestionView) => suggestion.person.userId === 1);
  assert.deepEqual(faisalBadge.action, { kind: "received", status: "ACCEPTED" });
  assert.deepEqual(faisalBadge.contactInformation, onlyEmail("faisal.alotaibi@example.com"));
});

test("reading the suggestions again gives the same suggestionIds, and the six rows are stored with their scores", async () => {
  const first = await (await get("/api/events/1/suggestions", faisalCookie)).json();
  const second = await (await get("/api/events/1/suggestions", faisalCookie)).json();
  const ids = suggestionIds(first.suggestions);
  assert.deepEqual(suggestionIds(second.suggestions), ids);

  // Table 22: DECIMAL(7,4) comes back as text, with its four decimal places
  const stored = await pool.query(
    `SELECT "suggestionId", "suggestedAttendeeId", "similarityScore" FROM "ConnectionSuggestion"
     WHERE "attendeeId" = $1 AND "eventId" = $2
     ORDER BY "similarityScore" DESC`,
    [1, 1],
  );
  assert.deepEqual(stored.rows, [
    { suggestionId: ids[0], suggestedAttendeeId: 6, similarityScore: "0.8056" },
    { suggestionId: ids[1], suggestedAttendeeId: 3, similarityScore: "0.5813" },
    { suggestionId: ids[2], suggestedAttendeeId: 2, similarityScore: "0.5556" },
    { suggestionId: ids[3], suggestedAttendeeId: 8, similarityScore: "0.3740" },
    { suggestionId: ids[4], suggestedAttendeeId: 5, similarityScore: "0.2629" },
    { suggestionId: ids[5], suggestedAttendeeId: 4, similarityScore: "0.1111" },
  ]);
});

test("events 3 (ended), 4 (not registered) and 999999 (unknown) give no suggestions", async () => {
  // Faisal went to event 3, which has ended
  const ended = await get("/api/events/3/suggestions", faisalCookie);
  assert.equal(ended.status, 200);
  assert.deepEqual(await ended.json(), {
    event: {
      eventId: 3,
      organizerId: 269,
      name: "Cybersecurity Meetup",
      category: "Meetup",
      eventDate: "2026-09-23",
      startTime: "18:00",
      endTime: "21:00",
      location: "Riyadh Tech Hub",
      capacity: 60,
      published: true,
      link: "",
    },
    ended: true,
    registered: true,
    registeredCount: 35,
    suggestions: [],
  });

  const notRegistered = await get("/api/events/4/suggestions", faisalCookie);
  assert.equal(notRegistered.status, 200);
  assert.deepEqual(await notRegistered.json(), {
    event: {
      eventId: 4,
      organizerId: 270,
      name: "Startup Pitch Exhibition",
      category: "Exhibition",
      eventDate: "2027-01-24",
      startTime: "10:00",
      endTime: "17:00",
      location: "Riyadh Exhibition Centre, Hall C",
      capacity: 200,
      published: true,
      link: "",
    },
    ended: false,
    registered: false,
    registeredCount: 12,
    suggestions: [],
  });

  const unknown = await get("/api/events/999999/suggestions", faisalCookie);
  assert.equal(unknown.status, 200);
  assert.deepEqual(await unknown.json(), noSuggestionsForUnknownEvent);
});

test("paths that are not an INT from 1 to 2147483647 name no event, instead of a PostgreSQL error", async () => {
  // id() in auth.ts turns them into 0, which matches no row
  for (const path of ["abc", "1.5", "2147483648"]) {
    const response = await get(`/api/events/${path}/suggestions`, faisalCookie);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), noSuggestionsForUnknownEvent);
  }
});

test("the suggestions give 401 without logging in", async () => {
  const response = await get("/api/events/1/suggestions");
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { ok: false, invalid: true });
});

test("the suggestions give 403 to Nasser, an event organizer", async () => {
  const response = await get("/api/events/1/suggestions", nasserCookie);
  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), { ok: false });
});
