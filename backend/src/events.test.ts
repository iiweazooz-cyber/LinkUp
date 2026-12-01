import { test, after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { app } from "./app.ts";
import { pool } from "./db.ts";
import type { EventView } from "./events.ts";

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

const faisalCookie = await logIn("faisal.alotaibi@example.com");
const nasserCookie = await logIn("nasser.alfaraj@example.com");

// Only this new organizer creates events: the sample events and registrations are the test vectors
const testerLogIn = await signUpAndLogIn({
  role: "EVENT_ORGANIZER",
  firstName: "Event",
  lastName: "Tester",
  email: "event.tester@example.com",
  password: "a new password",
});
const testerCookie = sessionCookie(testerLogIn);
const tester = (await testerLogIn.json()).user;

// Today and yesterday from PostgreSQL's clock in Riyadh, a second clock that checks nowInRiyadh()
const days = await pool.query(
  `SELECT (now() AT TIME ZONE 'Asia/Riyadh')::date AS "today",
          (now() AT TIME ZONE 'Asia/Riyadh')::date - 1 AS "yesterday"`,
);
const { today, yesterday } = days.rows[0];

// Every detail right; each test changes only the details it checks
const goodForm = {
  name: "Event Tester Meetup",
  category: "Meetup",
  eventDate: "2030-03-10",
  startTime: "18:00",
  endTime: "21:00",
  location: "Riyadh Tech Hub",
  capacity: "40",
};

const allMissing = {
  ok: false,
  errors: {
    name: "Add the event name.",
    category: "Choose a category.",
    eventDate: "Choose the event date.",
    startTime: "Choose the start time.",
    endTime: "Choose the end time.",
    location: "Add the location.",
    capacity: "Add the capacity.",
  },
};

test("Nasser's upcoming and past events come with their registered counts (Figure 31)", async () => {
  const response = await get("/api/organizer/events", nasserCookie);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    upcoming: [
      {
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
        registeredCount: 78,
      },
    ],
    past: [
      {
        event: {
          eventId: 7,
          organizerId: 268,
          name: "Machine Learning Bootcamp",
          category: "Workshop",
          eventDate: "2026-09-08",
          startTime: "10:00",
          endTime: "15:00",
          location: "IMSIU Conference Hall, Riyadh",
          capacity: 50,
          published: true,
          link: "",
        },
        registeredCount: 46,
      },
    ],
  });
});

test("the two routes give 401 without logging in", async () => {
  const create = await post("/api/events", goodForm);
  assert.equal(create.status, 401);
  assert.deepEqual(await create.json(), { ok: false, invalid: true });

  const list = await get("/api/organizer/events");
  assert.equal(list.status, 401);
  assert.deepEqual(await list.json(), { ok: false, invalid: true });
});

test("the two routes give 403 to Faisal, an attendee, even with a good form", async () => {
  const create = await post("/api/events", goodForm, faisalCookie);
  assert.equal(create.status, 403);
  assert.deepEqual(await create.json(), { ok: false });

  const list = await get("/api/organizer/events", faisalCookie);
  assert.equal(list.status, 403);
  assert.deepEqual(await list.json(), { ok: false });
});

test("an empty form and a request with no body both give all seven messages", async () => {
  // Spaces only count as no name, location, capacity or link; the link is optional, so it has no message
  const empty = await post(
    "/api/events",
    { name: "   ", category: "", eventDate: "", startTime: "", endTime: "", location: "   ", capacity: "   ", link: "   " },
    testerCookie,
  );
  assert.equal(empty.status, 400);
  assert.deepEqual(await empty.json(), allMissing);

  // No body at all, as curl or Postman could send
  const noBody = await fetch(`http://localhost:${port}/api/events`, {
    method: "POST",
    headers: { Cookie: testerCookie },
  });
  assert.equal(noBody.status, 400);
  assert.deepEqual(await noBody.json(), allMissing);
});

test("wrong values give a message for every wrong detail", async () => {
  const response = await post(
    "/api/events",
    {
      name: "E".repeat(101),
      category: "Party",
      eventDate: yesterday,
      startTime: "18:00",
      endTime: "09:00",
      location: "L".repeat(151),
      capacity: "0",
      link: "www.example.com",
    },
    testerCookie,
  );
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    ok: false,
    errors: {
      name: "Use at most 100 characters.",
      category: "Choose a category.",
      eventDate: "Choose a date after today.",
      endTime: "The end time must be after the start time.",
      location: "Use at most 150 characters.",
      capacity: "Capacity must be a whole number of at least 1.",
      link: "Enter a link that starts with https:// or http://.",
    },
  });
});

test("a date, times and capacity in the wrong format get their messages", async () => {
  const response = await post(
    "/api/events",
    { ...goodForm, eventDate: "10/03/2030", startTime: "9:00", endTime: "9 PM", capacity: "1.5" },
    testerCookie,
  );
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    ok: false,
    errors: {
      eventDate: "Choose the event date.",
      startTime: "Choose the start time.",
      endTime: "Choose the end time.",
      capacity: "Capacity must be a whole number of at least 1.",
    },
  });
});

test("a capacity above 2147483647, the largest INT, is refused", async () => {
  const response = await post("/api/events", { ...goodForm, capacity: "2147483648" }, testerCookie);
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    ok: false,
    errors: { capacity: "Capacity must be at most 2147483647." },
  });
});

test("a link that is not a web page address, or is longer than 255 characters, is refused", async () => {
  // A card would open these: a script, another kind of address, no address at all
  for (const link of ["javascript:alert(1)", "ftp://example.com/event", "https://"]) {
    const response = await post("/api/events", { ...goodForm, link }, testerCookie);
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
      ok: false,
      errors: { link: "Enter a link that starts with https:// or http://." },
    });
  }

  // 256 characters, one more than Table 20's VARCHAR(255)
  const response = await post("/api/events", { ...goodForm, link: "https://example.com/" + "a".repeat(236) }, testerCookie);
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    ok: false,
    errors: { link: "Use at most 255 characters." },
  });
});

test("none of the refused events was stored", async () => {
  const stored = await pool.query('SELECT "eventId" FROM "Event" WHERE "organizerId" = $1', [tester.userId]);
  assert.equal(stored.rows.length, 0);
});

test("two good events are stored trimmed and published, and listed soonest first", async () => {
  // The later event is sent first, so the list has to put them in order
  const later = await post(
    "/api/events",
    {
      name: "  Event Tester Summit  ",
      category: "Conference",
      eventDate: "2030-06-15",
      startTime: "09:30",
      endTime: "16:00",
      location: "  King Fahad Cultural Centre, Riyadh  ",
      capacity: " 300 ",
      link: "  https://example.com/event-tester-summit  ",
    },
    testerCookie,
  );
  assert.equal(later.status, 200);
  const laterAnswer = await later.json();
  // The eventId comes from the database
  const laterEvent = {
    eventId: laterAnswer.event.eventId,
    organizerId: tester.userId,
    name: "Event Tester Summit",
    category: "Conference",
    eventDate: "2030-06-15",
    startTime: "09:30",
    endTime: "16:00",
    location: "King Fahad Cultural Centre, Riyadh",
    capacity: 300,
    published: true,
    link: "https://example.com/event-tester-summit",
  };
  assert.deepEqual(laterAnswer, { ok: true, event: laterEvent });

  // goodForm has no link, so this event has none
  const sooner = await post("/api/events", goodForm, testerCookie);
  assert.equal(sooner.status, 200);
  const soonerAnswer = await sooner.json();
  const soonerEvent = {
    eventId: soonerAnswer.event.eventId,
    organizerId: tester.userId,
    name: "Event Tester Meetup",
    category: "Meetup",
    eventDate: "2030-03-10",
    startTime: "18:00",
    endTime: "21:00",
    location: "Riyadh Tech Hub",
    capacity: 40,
    published: true,
    link: "",
  };
  assert.deepEqual(soonerAnswer, { ok: true, event: soonerEvent });

  const list = await get("/api/organizer/events", testerCookie);
  assert.equal(list.status, 200);
  assert.deepEqual(await list.json(), {
    upcoming: [
      { event: soonerEvent, registeredCount: 0 },
      { event: laterEvent, registeredCount: 0 },
    ],
    past: [],
  });
});

test("an event today or yesterday is refused", async () => {
  const todayEvent = await post(
    "/api/events",
    { ...goodForm, eventDate: today, startTime: "00:00", endTime: "23:59" },
    testerCookie,
  );
  assert.equal(todayEvent.status, 400);
  assert.deepEqual((await todayEvent.json()).errors, { eventDate: "Choose a date after today." });

  const yesterdayEvent = await post("/api/events", { ...goodForm, eventDate: yesterday }, testerCookie);
  assert.equal(yesterdayEvent.status, 400);
  assert.deepEqual(await yesterdayEvent.json(), {
    ok: false,
    errors: { eventDate: "Choose a date after today." },
  });
});

function put(path: string, body: object, cookie = "") {
  return fetch(`http://localhost:${port}${path}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify(body),
  });
}

function registerFor(eventId: number, cookie = "") {
  return post(`/api/events/${eventId}/register`, {}, cookie);
}

// New attendees, so the tests never change the sample registrations
async function signUpAttendee(email: string) {
  const response = await signUpAndLogIn({
    role: "ATTENDEE",
    firstName: "Registration",
    lastName: "Tester",
    email,
    password: "a new password",
  });
  return sessionCookie(response);
}

// The UC4 precondition: contact information and at least one skill, interest and networking goal
async function signUpWithProfile(email: string) {
  const cookie = await signUpAttendee(email);
  await put("/api/profile", { contactEmail: email, skillIds: [1], interestIds: [1], goalIds: [1] }, cookie);
  return cookie;
}

// New attendees register only for the test organizer's events
async function createTesterEvent(capacity: string) {
  const response = await post("/api/events", { ...goodForm, capacity }, testerCookie);
  return (await response.json()).event.eventId;
}

async function registrationCount(eventId: number) {
  const result = await pool.query(
    'SELECT COUNT(*)::int AS "registeredCount" FROM "EventRegistration" WHERE "eventId" = $1',
    [eventId],
  );
  return result.rows[0].registeredCount;
}

test("Faisal's list holds the sample events 1, 2, 4, 5 and 6 soonest first: 3 and 7 have ended", async () => {
  const response = await get("/api/events", faisalCookie);
  assert.equal(response.status, 200);
  const list: EventView[] = await response.json();
  // Only the sample events 1 to 7: the test files add events of their own at the same time
  const sample = list.filter((view) => view.event.eventId <= 7);
  assert.deepEqual(
    sample.map((view) => view.event.eventId),
    [1, 2, 4, 5, 6],
  );

  // Faisal's event: his other registration (event 3) has ended, so he is under the limit of three (1.7.4)
  assert.deepEqual(sample[0], {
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
    organizerName: "Nasser Alfaraj",
    registeredCount: 78,
    isFull: false,
    isRegistered: true,
    hasReachedEventLimit: false,
  });

  assert.deepEqual(sample[1], {
    event: {
      eventId: 2,
      organizerId: 269,
      name: "UX Design Workshop",
      category: "Workshop",
      eventDate: "2027-01-07",
      startTime: "16:00",
      endTime: "19:00",
      location: "CCIS Building, Room 2.14, IMSIU",
      capacity: 30,
      published: true,
      link: "",
    },
    organizerName: "Mona Alqarni",
    registeredCount: 30,
    isFull: true,
    isRegistered: false,
    hasReachedEventLimit: false,
  });
});

test("the list and the registration give 401 without logging in", async () => {
  const list = await get("/api/events");
  assert.equal(list.status, 401);
  assert.deepEqual(await list.json(), { ok: false, invalid: true });

  const register = await registerFor(1);
  assert.equal(register.status, 401);
  assert.deepEqual(await register.json(), { ok: false, invalid: true });
});

test("the list and the registration give 403 to Nasser, an event organizer", async () => {
  const list = await get("/api/events", nasserCookie);
  assert.equal(list.status, 403);
  assert.deepEqual(await list.json(), { ok: false });

  const register = await registerFor(1, nasserCookie);
  assert.equal(register.status, 403);
  assert.deepEqual(await register.json(), { ok: false });
});

test("Faisal gets ALREADY_REGISTERED for event 1; events 3 and 999999 are not found", async () => {
  const already = await registerFor(1, faisalCookie);
  assert.equal(already.status, 200);
  assert.equal(await already.json(), "ALREADY_REGISTERED");

  // Event 3 has ended (Faisal went to it) and event 999999 does not exist
  const ended = await registerFor(3, faisalCookie);
  assert.equal(ended.status, 404);
  assert.deepEqual(await ended.json(), { ok: false });

  const unknown = await registerFor(999999, faisalCookie);
  assert.equal(unknown.status, 404);
  assert.deepEqual(await unknown.json(), { ok: false });
});

test("a new attendee without a profile gets PROFILE_INCOMPLETE", async () => {
  const eventId = await createTesterEvent("40");
  const cookie = await signUpAttendee("no.profile.tester@example.com");
  const answer = await registerFor(eventId, cookie);
  assert.equal(answer.status, 200);
  assert.equal(await answer.json(), "PROFILE_INCOMPLETE");
});

test("a new attendee with a profile gets FULL for event 2, which keeps its 30 registrations", async () => {
  const cookie = await signUpWithProfile("full.event.tester@example.com");
  const answer = await registerFor(2, cookie);
  assert.equal(answer.status, 200);
  assert.equal(await answer.json(), "FULL");
  assert.equal(await registrationCount(2), 30);
});

test("two attendees who register for the one place at the same moment get REGISTERED and FULL", async () => {
  const eventId = await createTesterEvent("1");
  const firstCookie = await signUpWithProfile("first.place.tester@example.com");
  const secondCookie = await signUpWithProfile("second.place.tester@example.com");
  // Both requests are sent before either answer comes back
  const [first, second] = await Promise.all([
    registerFor(eventId, firstCookie),
    registerFor(eventId, secondCookie),
  ]);
  const firstAnswer = await first.json();
  const secondAnswer = await second.json();
  // Either attendee can get the place, so the two answers are compared in alphabetical order
  assert.deepEqual([firstAnswer, secondAnswer].sort(), ["FULL", "REGISTERED"]);
  assert.equal(await registrationCount(eventId), 1);
});

test("a new attendee can be registered for three events at a time and gets EVENT_LIMIT_REACHED for a fourth", async () => {
  const cookie = await signUpWithProfile("three.events.tester@example.com");
  const first = await createTesterEvent("40");
  const second = await createTesterEvent("40");
  const third = await createTesterEvent("40");
  const fourth = await createTesterEvent("40");
  // Up to three events that have not ended (1.7.4)
  for (const eventId of [first, second, third]) {
    const answer = await registerFor(eventId, cookie);
    assert.equal(answer.status, 200);
    assert.equal(await answer.json(), "REGISTERED");
  }
  const refused = await registerFor(fourth, cookie);
  assert.equal(refused.status, 200);
  assert.equal(await refused.json(), "EVENT_LIMIT_REACHED");
  assert.equal(await registrationCount(fourth), 0);

  const listResponse = await get("/api/events", cookie);
  const list: EventView[] = await listResponse.json();
  const fourthView = list.find((view) => view.event.eventId === fourth);
  assert.equal(fourthView?.hasReachedEventLimit, true);
});
