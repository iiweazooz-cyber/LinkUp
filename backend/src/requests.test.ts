import { test, after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { app } from "./app.ts";
import { pool } from "./db.ts";
import type { IncomingRequestView } from "./requests.ts";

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

// A new account (UC1): sign up, mark its email as confirmed (auth.test.ts tests the emailed link), then log in
async function signUpAndLogIn(form: Record<string, string>) {
  await post("/api/signup", form);
  await pool.query('UPDATE "Users" SET "emailVerified" = TRUE WHERE "email" = $1', [form.email]);
  return post("/api/login", { email: form.email, password: form.password });
}

// Contact information with only an email, as seed.sql and the tests' saved profiles have
function onlyEmail(contactEmail: string) {
  return { contactEmail, phoneNumber: "" };
}

function sendRequest(suggestionId: number | string, cookie = "") {
  return post(`/api/suggestions/${suggestionId}/request`, {}, cookie);
}

// UC7: answer is "accept" or "reject"
function answerRequest(requestId: number | string, answer: string, cookie = "") {
  return post(`/api/requests/${requestId}/${answer}`, {}, cookie);
}

// The parts of each incoming request that the test vectors give
function incomingVectors(requests: IncomingRequestView[]) {
  return requests.map((item) => ({
    requestId: item.requestId,
    status: item.status,
    firstName: item.person.firstName,
    eventId: item.event.eventId,
    similarityScore: item.similarityScore,
  }));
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
const organizerLogIn = await signUpAndLogIn({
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
  sessionCookie(organizerLogIn),
);
const testEvent = (await created.json()).event;

// New attendees send the new requests: Faisal's requests are the UC7 and UC8 test vectors
async function signUpAndRegister(firstName: string, email: string) {
  const newAttendee = await signUpAndLogIn({
    role: "ATTENDEE",
    firstName,
    lastName: "Tester",
    email,
    password: "a new password",
  });
  const cookie = sessionCookie(newAttendee);
  const user = (await newAttendee.json()).user;
  await put("/api/profile", { contactEmail: email, skillIds: [1], interestIds: [1], goalIds: [1] }, cookie);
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
        contactInformation: null,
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
      contactInformation: null,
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

// UC7: Faisal's incoming requests are test vectors, so these tests answer only the new attendees' requests

test("Faisal's incoming requests: Omar, Lama and Khalid pending, Hessa and Majed accepted, Turki rejected", async () => {
  const response = await get("/api/requests", faisalCookie);
  assert.equal(response.status, 200);
  const answer: IncomingRequestView[] = await response.json();
  assert.deepEqual(incomingVectors(answer), [
    { requestId: 4, status: "PENDING", firstName: "Omar", eventId: 1, similarityScore: 0.5813 },
    { requestId: 5, status: "PENDING", firstName: "Lama", eventId: 1, similarityScore: 0.374 },
    { requestId: 6, status: "PENDING", firstName: "Khalid", eventId: 1, similarityScore: 0.2629 },
    { requestId: 7, status: "ACCEPTED", firstName: "Hessa", eventId: 3, similarityScore: 0.374 },
    { requestId: 8, status: "ACCEPTED", firstName: "Majed", eventId: 3, similarityScore: 0.2629 },
    { requestId: 9, status: "REJECTED", firstName: "Turki", eventId: 3, similarityScore: 0.1667 },
  ]);
  // Contact information only for the accepted requests (3.5.2)
  assert.deepEqual(
    answer.map((item) => item.contactInformation),
    [null, null, null, onlyEmail("hessa.alrashid@example.com"), onlyEmail("majed.alanazi@example.com"), null],
  );
  // Omar's card: his names in ID order, and the ones he shares with Faisal
  assert.deepEqual(answer[0].person, {
    userId: 3,
    firstName: "Omar",
    lastName: "Alharbi",
    skills: ["SQL", "Data Analysis", "Power BI"],
    interests: ["Artificial Intelligence", "FinTech", "Startups"],
    networkingGoals: ["Career opportunities", "Industry networking"],
  });
  assert.deepEqual(answer[0].shared, {
    skills: ["SQL", "Data Analysis"],
    interests: ["Artificial Intelligence", "Startups"],
    networkingGoals: ["Career opportunities"],
    total: 5,
  });
});

test("Faisal has 3 pending requests: the number on the Requests menu item", async () => {
  const response = await get("/api/requests/pending-count", faisalCookie);
  assert.equal(response.status, 200);
  assert.equal(await response.json(), 3);
});

test("the second accepts the first's request, and both see each other's contact information", async () => {
  const before: IncomingRequestView[] = await (await get("/api/requests", second.cookie)).json();
  assert.deepEqual(incomingVectors(before), [
    {
      requestId: before[0].requestId,
      status: "PENDING",
      firstName: "First",
      eventId: testEvent.eventId,
      similarityScore: 1,
    },
  ]);
  assert.equal(before[0].contactInformation, null);
  assert.equal(await (await get("/api/requests/pending-count", second.cookie)).json(), 1);

  // The first also adds a phone number, so both ways to contact are shown
  await put(
    "/api/profile",
    { contactEmail: first.user.email, phoneNumber: "+966 50 123 4567", skillIds: [1], interestIds: [1], goalIds: [1] },
    first.cookie,
  );
  const accepted = await answerRequest(before[0].requestId, "accept", second.cookie);
  assert.equal(accepted.status, 200);
  assert.equal(await accepted.json(), "ACCEPTED");

  // Figure 24: the second sees the first's contact information on the Requests page
  const after: IncomingRequestView[] = await (await get("/api/requests", second.cookie)).json();
  assert.equal(after[0].status, "ACCEPTED");
  assert.deepEqual(after[0].contactInformation, {
    contactEmail: "first.request.tester@example.com",
    phoneNumber: "+966 50 123 4567",
  });
  assert.equal(await (await get("/api/requests/pending-count", second.cookie)).json(), 0);
  // and the first sees the second's in the networking summary (UC8)
  const summary = await (await get("/api/summary", first.cookie)).json();
  assert.equal(summary.acceptedConnections.length, 1);
  assert.equal(summary.acceptedConnections[0].person.firstName, "Second");
  assert.deepEqual(summary.acceptedConnections[0].contactInformation, onlyEmail("second.request.tester@example.com"));
});

test("an answer is final: rejecting the accepted request answers ACCEPTED and changes nothing", async () => {
  const requests: IncomingRequestView[] = await (await get("/api/requests", second.cookie)).json();
  const again = await answerRequest(requests[0].requestId, "reject", second.cookie);
  assert.equal(again.status, 200);
  assert.equal(await again.json(), "ACCEPTED");
  const after: IncomingRequestView[] = await (await get("/api/requests", second.cookie)).json();
  assert.equal(after[0].status, "ACCEPTED");
});

test("the second rejects a third attendee's request: REJECTED is recorded, with no contact information", async () => {
  const third = await signUpAndRegister("Third", "third.request.tester@example.com");
  // Reading the suggestions stores them; the first and the second both score 1, the lower userId first
  const page = await (await get(`/api/events/${testEvent.eventId}/suggestions`, third.cookie)).json();
  assert.equal(page.suggestions[1].person.firstName, "Second");
  await sendRequest(page.suggestions[1].suggestionId, third.cookie);

  const requests: IncomingRequestView[] = await (await get("/api/requests", second.cookie)).json();
  assert.equal(requests[1].person.firstName, "Third");
  const rejected = await answerRequest(requests[1].requestId, "reject", second.cookie);
  assert.equal(rejected.status, 200);
  assert.equal(await rejected.json(), "REJECTED");

  const after: IncomingRequestView[] = await (await get("/api/requests", second.cookie)).json();
  assert.equal(after[1].status, "REJECTED");
  assert.equal(after[1].contactInformation, null);
  // Accepting it afterwards changes nothing
  assert.equal(await (await answerRequest(requests[1].requestId, "accept", second.cookie)).json(), "REJECTED");
});

test("only the recipient can answer: the sender, someone else, 999999 and abc give 404", async () => {
  const requests: IncomingRequestView[] = await (await get("/api/requests", second.cookie)).json();
  const sentByFirst = requests[0].requestId;
  // The first sent it; Faisal neither sent nor received it; Faisal sent request 1, so only Sara can answer it
  const tries = [
    { requestId: sentByFirst, cookie: first.cookie },
    { requestId: sentByFirst, cookie: faisalCookie },
    { requestId: 1, cookie: faisalCookie },
    { requestId: 999999, cookie: faisalCookie },
    { requestId: "abc", cookie: faisalCookie },
  ];
  for (const { requestId, cookie } of tries) {
    const response = await answerRequest(requestId, "reject", cookie);
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { ok: false });
  }
  // Request 1 is still the one in seed.sql
  assert.deepEqual(await storedRequests(1), [{ requestId: 1, status: "PENDING" }]);
});

test("the UC7 routes give 401 without logging in and 403 to Nasser, an event organizer", async () => {
  for (const path of ["/api/requests", "/api/requests/pending-count"]) {
    assert.equal((await get(path)).status, 401);
    assert.equal((await get(path, nasserCookie)).status, 403);
  }
  for (const answer of ["accept", "reject"]) {
    assert.equal((await answerRequest(4, answer)).status, 401);
    assert.equal((await answerRequest(4, answer, nasserCookie)).status, 403);
  }
});
