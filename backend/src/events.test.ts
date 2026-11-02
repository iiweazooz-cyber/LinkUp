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

// The part of Set-Cookie that a browser keeps and sends back: "session=<value>"
function sessionCookie(response: Response) {
  return response.headers.getSetCookie()[0].split(";")[0];
}

// Every sample account's password is linkup2026
async function logIn(email: string) {
  return sessionCookie(await post("/api/login", { email, password: "linkup2026" }));
}

const faisalCookie = await logIn("faisal.alotaibi@example.com");
const nasserCookie = await logIn("nasser.alfaraj@example.com");

// Only this new organizer creates events: the sample events and registrations are the test vectors
const testerSignUp = await post("/api/signup", {
  role: "EVENT_ORGANIZER",
  firstName: "Event",
  lastName: "Tester",
  email: "event.tester@example.com",
  password: "a new password",
});
const testerCookie = sessionCookie(testerSignUp);
const tester = (await testerSignUp.json()).user;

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
  // Spaces only count as no name, location or capacity
  const empty = await post(
    "/api/events",
    { name: "   ", category: "", eventDate: "", startTime: "", endTime: "", location: "   ", capacity: "   " },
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
    },
    testerCookie,
  );
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    ok: false,
    errors: {
      name: "Use at most 100 characters.",
      category: "Choose a category.",
      eventDate: "Choose a date that hasn't passed.",
      endTime: "The end time must be after the start time.",
      location: "Use at most 150 characters.",
      capacity: "Capacity must be a whole number of at least 1.",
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
  };
  assert.deepEqual(laterAnswer, { ok: true, event: laterEvent });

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

test("an event today is accepted at any time of day, and yesterday is refused", async () => {
  const todayEvent = await post(
    "/api/events",
    { ...goodForm, eventDate: today, startTime: "00:00", endTime: "23:59" },
    testerCookie,
  );
  assert.equal(todayEvent.status, 200);
  assert.equal((await todayEvent.json()).event.eventDate, today);

  const yesterdayEvent = await post("/api/events", { ...goodForm, eventDate: yesterday }, testerCookie);
  assert.equal(yesterdayEvent.status, 400);
  assert.deepEqual(await yesterdayEvent.json(), {
    ok: false,
    errors: { eventDate: "Choose a date that hasn't passed." },
  });
});
