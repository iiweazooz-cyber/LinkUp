# LinkUp master archive review

Prepared with Codex assistance. This review covers the supplied `LinkUp-master (1).zip`. The earlier four review documents cover the older workspace snapshot and describe a different implementation. Source paths below are relative to the root of the newer archive.

## Revision and verification

- The archive's ZIP end-of-central-directory comment contains `fe36e21330be0dc6c9ee9517a0b6f90d5b9c7574`. Its prefix matches `fe36e21`, shown on the supplied screenshot of `iiweazooz-cyber/LinkUp` on `master`. The full SHA identifies the archive as labeled. The private repository's live HEAD remains unverified.
- Archive SHA-256 from PowerShell `Get-FileHash`: `9242852AFE03F9009EAC3416E2B0102754037F2F0FB02B336F81D171CA1D113F`.
- PowerShell opened the archive with `[IO.Compression.ZipFile]::OpenRead`, read README and looked for AGENTS.md before inspecting source. It found 66 file entries and no AGENTS.md. The SHA-256 comparison against the older workspace showed changes in the README, schema, frontend API and backend routes. The archive was read in place.
- `Get-Command tsc,psql,git,gh -ErrorAction SilentlyContinue` found none of these commands. Backend `npm run check` and the frontend TypeScript check were unexecuted. Frontend `npm run build` also invokes Vite and can write build output.
- Backend `npm test` was unexecuted. Its script invokes `db:reset` before the tests and again after successful tests. The tests write data, and even the suggestions GET endpoint upserts records. The standalone health check and `backend/db/verify.sql` were unexecuted because the required dependencies or PostgreSQL client and a configured disposable target were unavailable. No browser, HTTP, database or email tests ran.
- The authenticated GitHub connector previously identified `haithamalfraidi-eng` and returned HTTP 404 reading the private repository and its `master` README. A Git author identity could not be verified from the ZIP. No branch, commit or pull request was created.

## Architecture

| Layer | Behavior | Archive source |
| --- | --- | --- |
| Browser | React and TypeScript, Vite and Tailwind. The router guards pages by session and role. The browser API store calls relative `/api` URLs using fetch. Session initialization calls `/api/me`. | `frontend/package.json`, `frontend/src/main.tsx`, `frontend/src/App.tsx`, `frontend/src/api/store.ts`, `frontend/src/api/session.ts` |
| HTTP | Node.js and Express expose health, authentication, profile, organizer and attendee events, registration, suggestions, requests and summary. Vite proxies development traffic for `/api` to port 3000. Express can serve the built frontend from `../frontend/dist`. | `frontend/vite.config.ts`, `backend/package.json`, `backend/src/app.ts`, `backend/src/server.ts` |
| Storage | Handlers use node-postgres and PostgreSQL via `DATABASE_URL`. Sign-up and requests persist rows. Profile updates and event registration use transactions. | `backend/src/db.ts`, `backend/src/auth.ts`, `backend/src/profile.ts`, `backend/src/events.ts`, `backend/src/requests.ts`, `backend/db/schema.sql` |

### Authentication and data model

`backend/src/auth.ts` trims names, normalizes email, validates input and hashes passwords with Argon2id. New users start unverified. Sign-up sends a 24-hour signed confirmation link via Nodemailer when Gmail is configured, or logs the link locally. The first login requires the account's valid token and correct password. Later logins require the password alone. Successful login issues an eight-hour signed HTTP-only SameSite Lax cookie with Secure enabled in production. `requireLogIn` resolves the session account and checks its role. The seeds set fixture users as verified.

The 12 tables in `backend/db/schema.sql` form these relationships:

- `Users` has a unique email, a password hash, a role and an email verification flag. `ProfessionalProfile` has a unique user foreign key and requires a contact email or phone number.
- `ProfileSkill`, `ProfileInterest` and `ProfileGoal` link profiles to the corresponding `Skill`, `Interest` and `NetworkingGoal` catalogues. Composite primary keys prevent repeating an association.
- `Event` references its organizer and stores dates, times, capacity, publication status and an optional link represented by an empty value when omitted. `EventRegistration` links attendees to events and enforces one row per attendee and event.
- `ConnectionSuggestion` stores one directed user pair per event with a four-decimal score and prohibits self-pairs. `ConnectionRequest` has a unique suggestion reference and a pending, accepted or rejected status.

### Registration and matching

The backend lists published events and compares end times against the current Riyadh date and time. Registration requires a complete profile, checks for a duplicate and limits an attendee to three active events. A transaction locks the event row before rechecking capacity and inserting a confirmed registration. See `backend/src/events.ts` and `backend/src/profile.ts`.

`backend/src/matching.ts` checks the viewer's confirmed registration and event end time, then reads confirmed attendees for that event. It excludes the viewer. Each category (skills, interests, goals) contributes shared IDs divided by √(size A × size B), with zero for an empty category. The equal-weight mean is rounded to four decimal places. Scores greater than zero are sorted descending, with lower user ID first in a tie. Ranks are derived. An upsert preserves the suggestion ID and refreshes its score.

**Worked example.** Faisal and Sara are IDs 1 and 2 in event 1. The profile links in `backend/db/seed.sql` give them two shared skills out of four each, two shared interests out of three each, and one shared goal out of two each. The category scores are 2/√(4×4) = 0.5, 2/√(3×3) = 2/3 and 1/√(2×2) = 0.5. Their mean rounds to **0.5556**, shown as **56%**. `backend/src/matching.test.ts` asserts the same stored score for Sara and places her third in the seeded result.

### Requests and contact privacy

Only an authenticated attendee who owns a suggestion can send a request from it, and its event must be active. Only the recipient can answer. The update condition accepts changes to pending requests and preserves the first terminal answer. The inbox queries the session user's incoming requests, and the summary queries requests involving that user. They load counterpart contact details only for accepted requests. The suggestions response also conditions contact on an accepted request for that pair at that event. `GET /api/profile` returns the session user's own profile. See `backend/src/requests.ts`, `backend/src/summary.ts`, `backend/src/matching.ts` and `backend/src/profile.ts`.

### Findings from source

- **Capacity and attendee limits have different concurrency controls.** The event row lock serializes applicants for a seat at one event. The three-event check occurs before the transaction, so concurrent registrations by the same attendee at different events could pass the same limit check. A concurrent duplicate for one attendee and event can rely on the database constraint, with no explicit mapping of its error to `ALREADY_REGISTERED`. See `backend/src/events.ts` and `backend/db/schema.sql`.
- **Sign-up persists before confirmation delivery.** If sending fails after the insert, the account remains unverified; a subsequent valid-password login without a token attempts to send a new link. Concurrent sign-ups can both pass the lookup, and the unique email constraint can reject one insert without the standard duplicate-field response. See `backend/src/auth.ts` and `backend/db/schema.sql`.
- **Repeated sends return the existing status in sequence.** The lookup and insert are separate, so concurrent sends for the same suggestion can rely on the unique constraint and surface a database error. The conditional update for accept/reject protects terminal states. See `backend/src/requests.ts` and `backend/db/schema.sql`.
- **Reading suggestions can write.** The GET route upserts positive-score suggestions. Running it against an existing database can change data even without sending requests. See `backend/src/matching.ts`.

## Manual test plan

Use an already provisioned disposable database and local server. Use a separate cookie jar for each account, synthetic contacts and local confirmation logging with Gmail delivery unconfigured. For matching and registration, create fixtures dated relative to the test day in Riyadh. Seeded event 1 ends on 29 December 2026, so reproduce its ranking before that end time or use a future event with the same confirmed participants and profiles. Treat the outcomes below as expectations from source.

| Case | Steps | Expected outcome | Status |
| --- | --- | --- | --- |
| Sign-up validation and duplicate | POST `/api/signup` with an invalid role, blank last name, malformed email and seven-character password. Repeat with valid fields and an unused synthetic email, then resubmit with that email uppercased and surrounded by spaces. | Invalid input returns 400 with field errors. Valid input returns 200 without a session cookie and creates one unverified user. The sequential duplicate returns 400 with an email error. | Not executed |
| Valid, invalid and unverified login | POST `/api/login` with the new user's correct password before confirmation. Then submit the token from the locally logged link with the same email and password. GET `/api/me` with the new cookie. Separately try the wrong password and a well-formed unknown email. | Unverified login without a token returns 403. Correct credentials plus the token mark the account verified and return a cookie. `/api/me` returns the user. Both invalid credential cases return the same 401 response. | Not executed |
| Registration, duplicate and capacity | As organizer publish a future event with capacity 1. Prepare two attendees with complete profiles and no active events. First try with an incomplete profile, then POST `/api/events/{eventId}/register` as attendee A twice and once as B. Repeat on a fresh capacity-1 event with A and B submitting concurrently. | Incomplete profile returns `PROFILE_INCOMPLETE`. Sequential requests return `REGISTERED`, `ALREADY_REGISTERED` and `FULL`. The concurrent last-seat attempts produce one `REGISTERED`, one `FULL` and one row. | Not executed |
| Active event limit | With a complete attendee profile and four available published future events, register sequentially for all four. | Three registrations succeed and the fourth returns `EVENT_LIMIT_REACHED`. | Not executed |
| Eligibility and ranking | Using the seeded forum before its deadline or an equivalent fixture, GET `/api/events/{eventId}/suggestions` as Faisal. Include a zero-overlap candidate, an unconfirmed overlapping candidate and a candidate only registered elsewhere when preparing the equivalent fixture. Check a viewer with no registration and an ended event separately. | The seeded six are Reem, Omar, Sara, Lama, Khalid and Noura in that order. Sara scores 0.5556. Self, zero overlap, unconfirmed and other-event candidates are excluded. Equal scores sort by lower user ID. Viewers without confirmed registration and requests for ended events receive empty suggestion lists. | Not executed |
| Send, accept and reject | With three confirmed and matching attendees A, B and C, obtain their own suggestion IDs from the API. A and C each POST `/api/suggestions/{suggestionId}/request` targeting B. Repeat A's send, then as B find both IDs in `/api/requests`. POST `/api/requests/{requestId}/accept` for A and the corresponding `reject` route for C. Try rejecting A's request afterward. | Sends return `PENDING`, repeated send leaves one row, B's actions return `ACCEPTED` and `REJECTED`, and the later change to A's request returns `ACCEPTED` without changing it. | Not executed |
| Prevent unauthorized contact access | In the previous workflow, inspect the actual JSON for suggestions, requests and summary before and after B's decisions. Repeat as a logged-out client, an unrelated attendee and an organizer. Attempt to answer as the sender. | Pending and rejected pairs expose no contact for that request. A and B see each other's contact for the accepted request in their summaries. An unrelated account does not receive that relationship or its contacts. Requests without a session return 401, organizer access to attendee routes returns 403, and the sender's attempt to answer returns 404. | Not executed |

Compare the expected outcomes with `backend/src/auth.test.ts`, `events.test.ts`, `matching.test.ts`, `requests.test.ts` and `summary.test.ts`.

## Personal verification

- [ ] Trace browser login from `frontend/src/pages/LogInPage.tsx` through `frontend/src/api/store.ts` to `backend/src/auth.ts`.
- [ ] Identify the verified-email flag, the profile/catalog links, the event registration constraint and the directed request relationship in the schema.
- [ ] Recalculate the Faisal/Sara score from the seed IDs.
- [ ] Personally run the manual cases in a disposable environment and record observed outcomes.
- [ ] Compare the archive SHA label with the actual Git checkout before publishing the review as a documentation contribution.
