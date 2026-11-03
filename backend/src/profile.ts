import type { Request, Response } from "express";
import { pool } from "./db.ts";
import { requireLogIn, text } from "./auth.ts";

// Table 13: contactInformation VARCHAR(255)
const MAX_CONTACT = 255;

interface Option {
  id: number;
  name: string;
}

interface ProfileForm {
  contactInformation: string;
  skillIds: number[];
  interestIds: number[];
  goalIds: number[];
}

type ProfileField = keyof ProfileForm;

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
    'SELECT "profileId", "contactInformation" FROM "ProfessionalProfile" WHERE "userId" = $1',
    [userId],
  );
  // An attendee who has not saved a profile yet gets an empty form
  if (profile.rows.length === 0) return { contactInformation: "", skillIds: [], interestIds: [], goalIds: [] };
  const { profileId, contactInformation } = profile.rows[0];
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
    contactInformation,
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

// ProfessionalProfile.validateRequiredFields() (Figure 19): the missing fields in page order; none means complete
async function validateRequiredFields(form: ProfileForm) {
  const options = await readProfileOptions();
  const missing: ProfileField[] = [];
  if (!form.contactInformation || form.contactInformation.length > MAX_CONTACT) missing.push("contactInformation");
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
        'UPDATE "ProfessionalProfile" SET "contactInformation" = $1 WHERE "profileId" = $2',
        [form.contactInformation, profileId],
      );
    } else {
      const created = await client.query(
        'INSERT INTO "ProfessionalProfile" ("userId", "contactInformation") VALUES ($1, $2) RETURNING "profileId"',
        [userId, form.contactInformation],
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
    'SELECT "userId", "contactInformation" FROM "ProfessionalProfile" WHERE "userId" = ANY($1)',
    [userIds],
  );
  const contacts: Record<number, string> = {};
  for (const row of result.rows) {
    contacts[row.userId] = row.contactInformation;
  }
  return contacts;
}

// UC4 precondition: contact information and at least one skill, interest and networking goal
export async function hasCompleteProfile(userId: number) {
  const form = await readProfileForm(userId);
  return (
    form.contactInformation !== "" &&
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
    contactInformation: text(body.contactInformation).trim(),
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
