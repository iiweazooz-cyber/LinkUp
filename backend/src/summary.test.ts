import { test, after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { app } from "./app.ts";
import { pool } from "./db.ts";
import type { SummaryConnection, SummaryEvent, SummaryRequest } from "./summary.ts";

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

// The parts of the summary that the test vectors give
function eventVectors(events: SummaryEvent[]) {
  return events.map((view) => ({
    eventId: view.event.eventId,
    name: view.event.name,
    organizerName: view.organizerName,
    ended: view.ended,
  }));
}

function requestVectors(requests: SummaryRequest[]) {
  return requests.map((item) => ({
    requestId: item.requestId,
    status: item.status,
    firstName: item.person.firstName,
    eventId: item.event.eventId,
  }));
}

function connectionVectors(connections: SummaryConnection[]) {
  return connections.map((item) => ({
    requestId: item.requestId,
    firstName: item.person.firstName,
    eventId: item.event.eventId,
    contactInformation: item.contactInformation,
  }));
}

const faisalCookie = await logIn("faisal.alotaibi@example.com");
const nasserCookie = await logIn("nasser.alfaraj@example.com");

test("Faisal's summary: 2 registered events, 3 sent requests and 3 accepted connections", async () => {
  const response = await get("/api/summary", faisalCookie);
  assert.equal(response.status, 200);
  const answer = await response.json();
  // The current event first, then the past events
  assert.deepEqual(eventVectors(answer.registeredEvents), [
    { eventId: 1, name: "Data & AI Career Forum", organizerName: "Nasser Alfaraj", ended: false },
    { eventId: 3, name: "Cybersecurity Meetup", organizerName: "Mona Alqarni", ended: true },
  ]);
  assert.deepEqual(requestVectors(answer.sentRequests), [
    { requestId: 1, status: "PENDING", firstName: "Sara", eventId: 1 },
    { requestId: 2, status: "ACCEPTED", firstName: "Reem", eventId: 1 },
    { requestId: 3, status: "REJECTED", firstName: "Abeer", eventId: 3 },
  ]);
  // Accepted in both directions: Reem accepted Faisal's request, Faisal accepted Hessa's and Majed's
  assert.deepEqual(connectionVectors(answer.acceptedConnections), [
    { requestId: 2, firstName: "Reem", eventId: 1, contactInformation: onlyEmail("reem.aldosari@example.com") },
    { requestId: 7, firstName: "Hessa", eventId: 3, contactInformation: onlyEmail("hessa.alrashid@example.com") },
    { requestId: 8, firstName: "Majed", eventId: 3, contactInformation: onlyEmail("majed.alanazi@example.com") },
  ]);
  assert.equal(answer.isEmpty, false);
});

test("Sara's pending request is in the summary without her contact information (3.5.2)", async () => {
  const answer = await (await get("/api/summary", faisalCookie)).json();
  assert.deepEqual(answer.sentRequests[0], {
    requestId: 1,
    status: "PENDING",
    event: {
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
    },
    person: {
      userId: 2,
      firstName: "Sara",
      lastName: "Alqahtani",
      skills: ["Python", "Machine Learning", "Statistics", "Research Writing"],
      interests: ["Artificial Intelligence", "Healthcare Technology", "Data Privacy"],
      networkingGoals: ["Research collaboration", "Knowledge exchange"],
    },
  });
});

test("a new attendee's summary is empty (UC8 alternative flow)", async () => {
  const newAttendee = await signUpAndLogIn({
    role: "ATTENDEE",
    firstName: "Summary",
    lastName: "Tester",
    email: "summary.tester@example.com",
    password: "a new password",
  });
  const response = await get("/api/summary", sessionCookie(newAttendee));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    registeredEvents: [],
    sentRequests: [],
    acceptedConnections: [],
    isEmpty: true,
  });
});

test("the summary gives 401 without logging in and 403 to Nasser, an event organizer", async () => {
  const noLogIn = await get("/api/summary");
  assert.equal(noLogIn.status, 401);
  assert.deepEqual(await noLogIn.json(), { ok: false, invalid: true });
  const organizer = await get("/api/summary", nasserCookie);
  assert.equal(organizer.status, 403);
  assert.deepEqual(await organizer.json(), { ok: false });
});
