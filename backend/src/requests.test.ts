import { test, after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { app } from "./app.ts";
import { pool } from "./db.ts";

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

// Sends a JSON body, as the pages will
function post(path: string, body: object, cookie = "") {
  return fetch(`http://localhost:${port}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify(body),
  });
}

function put(path: string, body: object, cookie = "") {
  return fetch(`http://localhost:${port}${path}`, {
    method: "PUT",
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

function sendRequest(suggestionId: number | string, cookie = "") {
  return post(`/api/suggestions/${suggestionId}/request`, {}, cookie);
}

// The ConnectionRequest rows of a suggestion: UNIQUE suggestionId allows at most one
async function storedRequests(suggestionId: number) {
  const result = await pool.query(
    'SELECT "requestId", "status" FROM "ConnectionRequest" WHERE "suggestionId" = $1',
    [suggestionId],
  );
  return result.rows;
}

const faisalCookie = await logIn("faisal.alotaibi@example.com");
const nasserCookie = await logIn("nasser.alfaraj@example.com");

// A new organizer's event: Nasser's events are test vectors in events.test.ts
const organizerSignUp = await post("/api/signup", {
  role: "EVENT_ORGANIZER",
  firstName: "Request",
  lastName: "Tester",
  email: "request.tester@example.com",
  password: "a new password",
});
const created = await post(
  "/api/events",
  {
    name: "Request Tester Meetup",
    category: "Meetup",
    eventDate: "2030-03-10",
    startTime: "18:00",
    endTime: "21:00",
    location: "Riyadh Tech Hub",
    capacity: "40",
  },
  sessionCookie(organizerSignUp),
);
const testEvent = (await created.json()).event;

// New attendees send the new requests: Faisal's requests are the UC7 and UC8 test vectors
async function signUpAndRegister(firstName: string, email: string) {
  const signUp = await post("/api/signup", {
    role: "ATTENDEE",
    firstName,
    lastName: "Tester",
    email,
    password: "a new password",
  });
  const cookie = sessionCookie(signUp);
  const user = (await signUp.json()).user;
  await put("/api/profile", { contactInformation: email, skillIds: [1], interestIds: [1], goalIds: [1] }, cookie);
  await post(`/api/events/${testEvent.eventId}/register`, {}, cookie);
  return { cookie, user };
}

const first = await signUpAndRegister("First", "first.request.tester@example.com");
const second = await signUpAndRegister("Second", "second.request.tester@example.com");

// Both saved skill 1, interest 1 and goal 1, so they share everything: score 1
const sameProfile = {
  skills: ["Python"],
  interests: ["Artificial Intelligence"],
  networkingGoals: ["Career opportunities"],
};
const sharedEverything = { ...sameProfile, total: 3 };

test("Faisal's suggestions 1 and 2 already have requests: he gets PENDING and ACCEPTED, and nothing changes", async () => {
  // seed.sql: suggestion 1 is Faisal's suggestion of Sara (request 1), suggestion 2 his suggestion of Reem (request 2)
  const sara = await sendRequest(1, faisalCookie);
  assert.equal(sara.status, 200);
  assert.equal(await sara.json(), "PENDING");

  const reem = await sendRequest(2, faisalCookie);
  assert.equal(reem.status, 200);
  assert.equal(await reem.json(), "ACCEPTED");

  assert.deepEqual(await storedRequests(1), [{ requestId: 1, status: "PENDING" }]);
  assert.deepEqual(await storedRequests(2), [{ requestId: 2, status: "ACCEPTED" }]);
});

test("suggestion 3 (event 3 has ended), 4 (Omar's), 999999 and abc give 404", async () => {
  for (const suggestionId of [3, 4, 999999, "abc"]) {
    const response = await sendRequest(suggestionId, faisalCookie);
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { ok: false });
  }
  // The requests of suggestions 3 and 4 are still the ones in seed.sql
  assert.deepEqual(await storedRequests(3), [{ requestId: 3, status: "REJECTED" }]);
  assert.deepEqual(await storedRequests(4), [{ requestId: 4, status: "PENDING" }]);
});

test("the first new attendee sees the second with score 1 and action none", async () => {
  const response = await get(`/api/events/${testEvent.eventId}/suggestions`, first.cookie);
  assert.equal(response.status, 200);
  const answer = await response.json();
  assert.deepEqual(answer, {
    event: testEvent,
    ended: false,
    registered: true,
    registeredCount: 2,
    suggestions: [
      {
        // The suggestionId comes from the database
        suggestionId: answer.suggestions[0].suggestionId,
        rank: 1,
        similarityScore: 1,
        person: { userId: second.user.userId, firstName: "Second", lastName: "Tester", ...sameProfile },
        shared: sharedEverything,
        action: { kind: "none" },
      },
    ],
  });
});

test("the first sends a request and gets PENDING; sending again gives PENDING, and there is still one request", async () => {
  const answer = await (await get(`/api/events/${testEvent.eventId}/suggestions`, first.cookie)).json();
  const suggestionId = answer.suggestions[0].suggestionId;

  const sent = await sendRequest(suggestionId, first.cookie);
  assert.equal(sent.status, 200);
  assert.equal(await sent.json(), "PENDING");

  const again = await sendRequest(suggestionId, first.cookie);
  assert.equal(again.status, 200);
  assert.equal(await again.json(), "PENDING");

  const requests = await storedRequests(suggestionId);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].status, "PENDING");
});

test("the second now sees the first with action received, PENDING", async () => {
  const response = await get(`/api/events/${testEvent.eventId}/suggestions`, second.cookie);
  assert.equal(response.status, 200);
  const answer = await response.json();
  assert.deepEqual(answer.suggestions, [
    {
      suggestionId: answer.suggestions[0].suggestionId,
      rank: 1,
      similarityScore: 1,
      person: { userId: first.user.userId, firstName: "First", lastName: "Tester", ...sameProfile },
      shared: sharedEverything,
      action: { kind: "received", status: "PENDING" },
    },
  ]);
});

test("sending a request gives 401 without logging in", async () => {
  const response = await sendRequest(1);
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { ok: false, invalid: true });
});

test("sending a request gives 403 to Nasser, an event organizer", async () => {
  const response = await sendRequest(1, nasserCookie);
  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), { ok: false });
});
