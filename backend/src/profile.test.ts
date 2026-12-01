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

function ids(options: { id: number }[]) {
  return options.map((option) => option.id);
}

const faisalCookie = await logIn("faisal.alotaibi@example.com");
const nasserCookie = await logIn("nasser.alfaraj@example.com");

// Only this new attendee saves a profile: the sample people's data are the test vectors
const testerLogIn = await signUpAndLogIn({
  role: "ATTENDEE",
  firstName: "Profile",
  lastName: "Tester",
  email: "profile.tester@example.com",
  password: "a new password",
});
const testerCookie = sessionCookie(testerLogIn);
const tester = (await testerLogIn.json()).user;

const allMissing = { ok: false, missing: ["contactEmail", "phoneNumber", "skillIds", "interestIds", "goalIds"] };
const emptyForm = { contactEmail: "", phoneNumber: "", skillIds: [], interestIds: [], goalIds: [] };

test("Faisal gets the 24 skills, 14 interests and 7 networking goals in ID order", async () => {
  const response = await get("/api/profile/options", faisalCookie);
  assert.equal(response.status, 200);
  const options = await response.json();
  assert.deepEqual(
    ids(options.skills),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24],
  );
  assert.deepEqual(ids(options.interests), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
  assert.deepEqual(ids(options.goals), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(options.skills[0], { id: 1, name: "Python" });
  assert.deepEqual(options.interests[0], { id: 1, name: "Artificial Intelligence" });
  assert.deepEqual(options.goals[6], { id: 7, name: "Mentorship" });
});

test("Faisal's form has the contact information and the IDs in ID order", async () => {
  const response = await get("/api/profile", faisalCookie);
  assert.equal(response.status, 200);
  // seed.sql inserts Faisal's skills as 1, 5, 6, 4
  assert.deepEqual(await response.json(), {
    contactEmail: "faisal.alotaibi@example.com",
    phoneNumber: "",
    skillIds: [1, 4, 5, 6],
    interestIds: [1, 2, 5],
    goalIds: [1, 2],
  });
});

test("the three routes give 401 without logging in", async () => {
  const options = await get("/api/profile/options");
  assert.equal(options.status, 401);
  assert.deepEqual(await options.json(), { ok: false, invalid: true });

  const form = await get("/api/profile");
  assert.equal(form.status, 401);
  assert.deepEqual(await form.json(), { ok: false, invalid: true });

  const save = await put("/api/profile", {});
  assert.equal(save.status, 401);
  assert.deepEqual(await save.json(), { ok: false, invalid: true });
});

test("the three routes give 403 to Nasser, an event organizer", async () => {
  const options = await get("/api/profile/options", nasserCookie);
  assert.equal(options.status, 403);
  assert.deepEqual(await options.json(), { ok: false });

  const form = await get("/api/profile", nasserCookie);
  assert.equal(form.status, 403);
  assert.deepEqual(await form.json(), { ok: false });

  const save = await put("/api/profile", {}, nasserCookie);
  assert.equal(save.status, 403);
  assert.deepEqual(await save.json(), { ok: false });
});

test("a new attendee starts with an empty form, and an empty or bad save gives 400 and saves nothing", async () => {
  const form = await get("/api/profile", testerCookie);
  assert.equal(form.status, 200);
  assert.deepEqual(await form.json(), emptyForm);

  // Spaces only count as no contact information
  const empty = await put(
    "/api/profile",
    { contactEmail: "   ", phoneNumber: " ", skillIds: [], interestIds: [], goalIds: [] },
    testerCookie,
  );
  assert.equal(empty.status, 400);
  assert.deepEqual(await empty.json(), allMissing);

  // No body at all, as curl or Postman could send
  const noBody = await fetch(`http://localhost:${port}/api/profile`, {
    method: "PUT",
    headers: { Cookie: testerCookie },
  });
  assert.equal(noBody.status, 400);
  assert.deepEqual(await noBody.json(), allMissing);

  const badContactAndSkill = await put(
    "/api/profile",
    // A 101-character email, and skill 99 does not exist (Skill has 24 rows)
    { contactEmail: "a".repeat(89) + "@example.com", skillIds: [1, 99], interestIds: [1], goalIds: [1] },
    testerCookie,
  );
  assert.equal(badContactAndSkill.status, 400);
  assert.deepEqual(await badContactAndSkill.json(), { ok: false, missing: ["contactEmail", "skillIds"] });

  const badLists = await put(
    "/api/profile",
    // Interest 2 twice, and a number instead of a list of goals
    { contactEmail: "profile.tester@example.com", skillIds: [1], interestIds: [2, 2], goalIds: 1 },
    testerCookie,
  );
  assert.equal(badLists.status, 400);
  assert.deepEqual(await badLists.json(), { ok: false, missing: ["interestIds", "goalIds"] });

  // A filled email or phone number must be valid: 7 to 15 digits, at most 20 characters, a + only at the start
  const badContacts = [
    {
      contact: { contactEmail: "profile.tester@", phoneNumber: "050 123 x567" },
      missing: ["contactEmail", "phoneNumber"],
    },
    { contact: { phoneNumber: "123456" }, missing: ["phoneNumber"] },
    { contact: { phoneNumber: "+966 50 123 45678901" }, missing: ["phoneNumber"] },
    { contact: { phoneNumber: "+966 50 - 123 - 45 67" }, missing: ["phoneNumber"] },
    { contact: { phoneNumber: "966+501234567" }, missing: ["phoneNumber"] },
  ];
  for (const { contact, missing } of badContacts) {
    const response = await put(
      "/api/profile",
      { ...contact, skillIds: [1], interestIds: [1], goalIds: [1] },
      testerCookie,
    );
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { ok: false, missing });
  }

  // Nothing was saved: the new attendee still has no ProfessionalProfile row
  const stored = await pool.query('SELECT "profileId" FROM "ProfessionalProfile" WHERE "userId" = $1', [
    tester.userId,
  ]);
  assert.equal(stored.rows.length, 0);
});

test("the first good save creates the profile: wasComplete false, contact trimmed, lists in ID order", async () => {
  const save = await put(
    "/api/profile",
    {
      contactEmail: "  profile.tester@example.com  ",
      skillIds: [6, 1, 4],
      interestIds: [5, 1],
      goalIds: [2, 1],
    },
    testerCookie,
  );
  assert.equal(save.status, 200);
  assert.deepEqual(await save.json(), { ok: true, wasComplete: false });

  const form = await get("/api/profile", testerCookie);
  assert.deepEqual(await form.json(), {
    contactEmail: "profile.tester@example.com",
    phoneNumber: "",
    skillIds: [1, 4, 6],
    interestIds: [1, 5],
    goalIds: [1, 2],
  });
});

test("the second good save updates the profile: wasComplete true, a phone number alone, new lists", async () => {
  // The email goes and a phone number comes; skill 4 stays, skills 1 and 6 go, skill 2 is new
  const save = await put(
    "/api/profile",
    { contactEmail: "", phoneNumber: " +966 50-123-4567 ", skillIds: [4, 2], interestIds: [3], goalIds: [7] },
    testerCookie,
  );
  assert.equal(save.status, 200);
  assert.deepEqual(await save.json(), { ok: true, wasComplete: true });

  const form = await get("/api/profile", testerCookie);
  assert.deepEqual(await form.json(), {
    contactEmail: "",
    phoneNumber: "+966 50-123-4567",
    skillIds: [2, 4],
    interestIds: [3],
    goalIds: [7],
  });
});
