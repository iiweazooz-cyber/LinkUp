-- Quick check after schema.sql and seed.sql. It only reads; it changes nothing.
--   psql -U linkup_app -h localhost -d linkup -f verify.sql
-- Every result row should say PASS.

-- 1. Each table holds the sample data (run it right after seed.sql: your own data changes the counts).
SELECT "table", "rows", "expected", CASE WHEN "rows" = "expected" THEN 'PASS' ELSE 'FAIL' END AS "result"
FROM (VALUES
  ('Users',                (SELECT COUNT(*) FROM "Users"), 272),
  ('ProfessionalProfile',  (SELECT COUNT(*) FROM "ProfessionalProfile"), 267),
  ('Skill',                (SELECT COUNT(*) FROM "Skill"), 24),
  ('Interest',             (SELECT COUNT(*) FROM "Interest"), 14),
  ('NetworkingGoal',       (SELECT COUNT(*) FROM "NetworkingGoal"), 7),
  ('Event',                (SELECT COUNT(*) FROM "Event"), 14),
  ('EventRegistration',    (SELECT COUNT(*) FROM "EventRegistration"), 756),
  ('ConnectionSuggestion', (SELECT COUNT(*) FROM "ConnectionSuggestion"), 9),
  ('ConnectionRequest',    (SELECT COUNT(*) FROM "ConnectionRequest"), 9)
) AS "counts" ("table", "rows", "expected");

-- 2. Passwords are stored only as hashes (Section 3.5.2): no account may lack an Argon2id hash.
SELECT COUNT(*) AS "accountsWithoutHash",
       CASE WHEN COUNT(*) = 0 THEN 'PASS' ELSE 'FAIL' END AS "result"
FROM "Users" WHERE "passwordHash" NOT LIKE '$argon2id$%';

-- 3. Faisal's networking summary (UC8, the three counts of NetworkingSummary in Figure 16): 2, 3, 3.
SELECT "registeredEventsCount", "sentRequestsCount", "acceptedConnectionsCount",
       CASE WHEN "registeredEventsCount" = 2 AND "sentRequestsCount" = 3 AND "acceptedConnectionsCount" = 3
            THEN 'PASS' ELSE 'FAIL' END AS "result"
FROM (SELECT
  (SELECT COUNT(*) FROM "EventRegistration"
    WHERE "attendeeId" = 1 AND "confirmed" = TRUE) AS "registeredEventsCount",
  (SELECT COUNT(*) FROM "ConnectionRequest" JOIN "ConnectionSuggestion" USING ("suggestionId")
    WHERE "attendeeId" = 1) AS "sentRequestsCount",
  (SELECT COUNT(*) FROM "ConnectionRequest" JOIN "ConnectionSuggestion" USING ("suggestionId")
    WHERE "status" = 'ACCEPTED' AND ("attendeeId" = 1 OR "suggestedAttendeeId" = 1)) AS "acceptedConnectionsCount"
) AS "summary";

-- 4. The sample accounts' emails count as confirmed (seed.sql), so they log in without a confirmation link.
SELECT COUNT(*) AS "unconfirmedAccounts",
       CASE WHEN COUNT(*) = 0 THEN 'PASS' ELSE 'FAIL' END AS "result"
FROM "Users" WHERE "emailVerified" = FALSE;
