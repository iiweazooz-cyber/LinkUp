import type { Request, Response } from "express";
import { pool } from "./db.ts";
import { EMAIL, requireLogIn, text } from "./auth.ts";

// Table 13: contactEmail VARCHAR(100) and phoneNumber VARCHAR(20); at least one is filled
const MAX_CONTACT_EMAIL = 100;
const MAX_PHONE = 20;
// Digits, spaces and hyphens, with a + only at the start
const PHONE = /^\+?[0-9 -]+$/;

interface Option {
  id: number;
  name: string;
}

interface ProfileForm {
  contactEmail: string;
  phoneNumber: string;
  skillIds: number[];
  interestIds: number[];
  goalIds: number[];
}

type ProfileField = keyof ProfileForm;

// An attendee's ways to contact (Table 13), shown only after a request is accepted (3.5.2); an empty one is not shown
export interface ContactInformation {
  contactEmail: string;
  phoneNumber: string;
}

// A list that is missing or not a list counts as empty; validateRequiredFields checks what is in it
function list(value: unknown) {
  return Array.isArray(value) ? value : [];
}

// Tables 14 to 16: the lists the attendee chooses from
async function readProfileOptions() {
  const skills = await pool.query(
    'SELECT "skillId" AS "id", "skillName" AS "name" FROM "Skill" ORDER BY "skillId"',
  );
  const interests = await pool.query(
    'SELECT "interestId" AS "id", "interestName" AS "name" FROM "Interest" ORDER BY "interestId"',
  );
  const goals = await pool.query(
    'SELECT "goalId" AS "id", "goalName" AS "name" FROM "NetworkingGoal" ORDER BY "goalId"',
  );
  return { skills: skills.rows, interests: interests.rows, goals: goals.rows };
}

async function readProfileForm(userId: number): Promise<ProfileForm> {
  const profile = await pool.query(
    'SELECT "profileId", "contactEmail", "phoneNumber" FROM "ProfessionalProfile" WHERE "userId" = $1',
    [userId],
  );
  // An attendee who has not saved a profile yet gets an empty form
  if (profile.rows.length === 0) {
    return { contactEmail: "", phoneNumber: "", skillIds: [], interestIds: [], goalIds: [] };
  }
  const { profileId, contactEmail, phoneNumber } = profile.rows[0];
  // Without ORDER BY, PostgreSQL can return the rows in any order
  const skills = await pool.query(
    'SELECT "skillId" FROM "ProfileSkill" WHERE "profileId" = $1 ORDER BY "skillId"',
    [profileId],
  );
  const interests = await pool.query(
    'SELECT "interestId" FROM "ProfileInterest" WHERE "profileId" = $1 ORDER BY "interestId"',
    [profileId],
  );
  const goals = await pool.query(
    'SELECT "goalId" FROM "ProfileGoal" WHERE "profileId" = $1 ORDER BY "goalId"',
    [profileId],
  );
  return {
    contactEmail,
    phoneNumber,
    skillIds: skills.rows.map((row) => row.skillId),
    interestIds: interests.rows.map((row) => row.interestId),
    goalIds: goals.rows.map((row) => row.goalId),
  };
}

// At least one ID, every ID from its table, and no ID twice (the two-column primary key)
function validIds(ids: number[], options: Option[]) {
  if (ids.length === 0) return false;
  for (const id of ids) {
    if (!options.some((option) => option.id === id)) return false;
  }
  // A Set keeps each ID once, so it is smaller than the list when an ID is repeated
  return new Set(ids).size === ids.length;
}

// A filled contact email: the same format as on Sign Up, at most 100 characters
function validContactEmail(email: string) {
  return EMAIL.test(email) && email.length <= MAX_CONTACT_EMAIL;
}

// A filled phone number: 7 to 15 digits (an international number has at most 15), at most 20 characters
function validPhoneNumber(phone: string) {
  const digits = phone.replace(/[^0-9]/g, "").length;
  return PHONE.test(phone) && digits >= 7 && digits <= 15 && phone.length <= MAX_PHONE;
}

// ProfessionalProfile.validateRequiredFields() (Figure 19): the missing fields in page order; none means complete
async function validateRequiredFields(form: ProfileForm) {
  const options = await readProfileOptions();
  const missing: ProfileField[] = [];
  // At least one way to contact (Table 13's CHECK), and a filled one must be valid
  const noContact = !form.contactEmail && !form.phoneNumber;
  if (noContact || (form.contactEmail && !validContactEmail(form.contactEmail))) missing.push("contactEmail");
  if (noContact || (form.phoneNumber && !validPhoneNumber(form.phoneNumber))) missing.push("phoneNumber");
  if (!validIds(form.skillIds, options.skills)) missing.push("skillIds");
  if (!validIds(form.interestIds, options.interests)) missing.push("interestIds");
  if (!validIds(form.goalIds, options.goals)) missing.push("goalIds");
  return missing;
}

// Figure 19: nothing is saved while a field is missing; a complete profile is saved in one transaction
async function updateProfile(userId: number, form: ProfileForm) {
  const missing = await validateRequiredFields(form);
  if (missing.length > 0) return missing;
  // A transaction needs one client: the pool could run each query on a different connection
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const profile = await client.query('SELECT "profileId" FROM "ProfessionalProfile" WHERE "userId" = $1', [userId]);
    let profileId: number;
    // Table 5: the first save creates the profile, later saves update it
    if (profile.rows.length > 0) {
      profileId = profile.rows[0].profileId;
      await client.query(
        'UPDATE "ProfessionalProfile" SET "contactEmail" = $1, "phoneNumber" = $2 WHERE "profileId" = $3',
        [form.contactEmail, form.phoneNumber, profileId],
      );
    } else {
      const created = await client.query(
        `INSERT INTO "ProfessionalProfile" ("userId", "contactEmail", "phoneNumber")
         VALUES ($1, $2, $3) RETURNING "profileId"`,
        [userId, form.contactEmail, form.phoneNumber],
      );
      profileId = created.rows[0].profileId;
    }

    await client.query('DELETE FROM "ProfileSkill" WHERE "profileId" = $1', [profileId]);
    for (const skillId of form.skillIds) {
      await client.query(
        'INSERT INTO "ProfileSkill" ("profileId", "skillId") VALUES ($1, $2)',
        [profileId, skillId],
      );
    }

    await client.query('DELETE FROM "ProfileInterest" WHERE "profileId" = $1', [profileId]);
    for (const interestId of form.interestIds) {
      await client.query(
        'INSERT INTO "ProfileInterest" ("profileId", "interestId") VALUES ($1, $2)',
        [profileId, interestId],
      );
    }

    await client.query('DELETE FROM "ProfileGoal" WHERE "profileId" = $1', [profileId]);
    for (const goalId of form.goalIds) {
      await client.query(
        'INSERT INTO "ProfileGoal" ("profileId", "goalId") VALUES ($1, $2)',
        [profileId, goalId],
      );
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  return missing;
}

// ProfessionalProfile.getContactInformation() (Figure 24), for several attendees at once, by userId
export async function getContactInformation(userIds: number[]) {
  const result = await pool.query(
    'SELECT "userId", "contactEmail", "phoneNumber" FROM "ProfessionalProfile" WHERE "userId" = ANY($1)',
    [userIds],
  );
  const contacts: Record<number, ContactInformation> = {};
  for (const row of result.rows) {
    contacts[row.userId] = { contactEmail: row.contactEmail, phoneNumber: row.phoneNumber };
  }
  return contacts;
}

// UC4 precondition: at least one way to contact and at least one skill, interest and networking goal
export async function hasCompleteProfile(userId: number) {
  const form = await readProfileForm(userId);
  return (
    (form.contactEmail !== "" || form.phoneNumber !== "") &&
    form.skillIds.length > 0 &&
    form.interestIds.length > 0 &&
    form.goalIds.length > 0
  );
}

export async function profileOptions(request: Request, response: Response) {
  const user = await requireLogIn(request, response, "ATTENDEE");
  if (!user) return;
  response.json(await readProfileOptions());
}

export async function getProfileForm(request: Request, response: Response) {
  const user = await requireLogIn(request, response, "ATTENDEE");
  if (!user) return;
  response.json(await readProfileForm(user.userId));
}

export async function saveProfile(request: Request, response: Response) {
  const user = await requireLogIn(request, response, "ATTENDEE");
  if (!user) return;
  // Express 5 leaves body undefined when the request has no JSON body
  const body = request.body ?? {};
  const form: ProfileForm = {
    contactEmail: text(body.contactEmail).trim(),
    phoneNumber: text(body.phoneNumber).trim(),
    skillIds: list(body.skillIds),
    interestIds: list(body.interestIds),
    goalIds: list(body.goalIds),
  };
  // Read before saving: the page tells an attendee whose profile was not complete that they can now register
  const wasComplete = await hasCompleteProfile(user.userId);
  const missing = await updateProfile(user.userId, form);
  if (missing.length > 0) {
    response.status(400).json({ ok: false, missing });
    return;
  }
  response.json({ ok: true, wasComplete });
}
