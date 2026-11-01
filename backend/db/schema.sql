-- LinkUp database schema for PostgreSQL 18.
-- Source: GP2 report, Section 4.2 (Figure 26 and the data dictionary in Tables 12 to 23).
--
-- Rules followed in this file:
--   * Every table, column, type and constraint is the one in Tables 12 to 23. Nothing is added.
--   * Names are written exactly as in the data dictionary and kept in double quotes, because
--     PostgreSQL turns unquoted names into lower case ("passwordHash" would become passwordhash).
--     Every query must quote them too: SELECT "firstName" FROM "Users".
--   * Each single-column INT primary key gets its value from the database
--     (GENERATED ALWAYS AS IDENTITY). The type is still INT, as in the data dictionary.
--
-- WARNING: running this file deletes the 12 LinkUp tables and all their data, then creates
-- them again empty. Run seed.sql afterwards to load the sample data.

BEGIN;
SET LOCAL client_min_messages = warning;  -- hides the "does not exist, skipping" notes on the first run

DROP TABLE IF EXISTS "ConnectionRequest", "ConnectionSuggestion", "EventRegistration", "Event",
  "ProfileGoal", "ProfileInterest", "ProfileSkill", "NetworkingGoal", "Interest", "Skill",
  "ProfessionalProfile", "Users" CASCADE;

-- Table 12: Users
CREATE TABLE "Users" (
  "userId"       INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  "firstName"    VARCHAR(50)  NOT NULL,
  "lastName"     VARCHAR(50)  NOT NULL,
  "email"        VARCHAR(100) NOT NULL UNIQUE,
  "passwordHash" VARCHAR(255) NOT NULL,
  "role"         VARCHAR(20)  NOT NULL CHECK ("role" IN ('ATTENDEE', 'EVENT_ORGANIZER'))
);

-- Table 13: ProfessionalProfile (UNIQUE userId: one profile per attendee)
CREATE TABLE "ProfessionalProfile" (
  "profileId"          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  "userId"             INT          NOT NULL UNIQUE REFERENCES "Users" ("userId"),
  "contactInformation" VARCHAR(255) NOT NULL
);

-- Table 14: Skill
CREATE TABLE "Skill" (
  "skillId"   INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  "skillName" VARCHAR(100) NOT NULL UNIQUE
);

-- Table 15: Interest
CREATE TABLE "Interest" (
  "interestId"   INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  "interestName" VARCHAR(100) NOT NULL UNIQUE
);

-- Table 16: NetworkingGoal
CREATE TABLE "NetworkingGoal" (
  "goalId"   INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  "goalName" VARCHAR(100) NOT NULL UNIQUE
);

-- Table 17: ProfileSkill (composite key: no duplicate skills in a profile)
CREATE TABLE "ProfileSkill" (
  "profileId" INT NOT NULL REFERENCES "ProfessionalProfile" ("profileId"),
  "skillId"   INT NOT NULL REFERENCES "Skill" ("skillId"),
  PRIMARY KEY ("profileId", "skillId")
);

-- Table 18: ProfileInterest
CREATE TABLE "ProfileInterest" (
  "profileId"  INT NOT NULL REFERENCES "ProfessionalProfile" ("profileId"),
  "interestId" INT NOT NULL REFERENCES "Interest" ("interestId"),
  PRIMARY KEY ("profileId", "interestId")
);

-- Table 19: ProfileGoal
CREATE TABLE "ProfileGoal" (
  "profileId" INT NOT NULL REFERENCES "ProfessionalProfile" ("profileId"),
  "goalId"    INT NOT NULL REFERENCES "NetworkingGoal" ("goalId"),
  PRIMARY KEY ("profileId", "goalId")
);

-- Table 20: Event
CREATE TABLE "Event" (
  "eventId"     INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  "organizerId" INT          NOT NULL REFERENCES "Users" ("userId"),
  "name"        VARCHAR(100) NOT NULL,
  "category"    VARCHAR(50)  NOT NULL,
  "eventDate"   DATE         NOT NULL,
  "startTime"   TIME         NOT NULL,
  "endTime"     TIME         NOT NULL,
  "location"    VARCHAR(150) NOT NULL,
  "capacity"    INT          NOT NULL CHECK ("capacity" > 0),
  "published"   BOOLEAN      NOT NULL,
  CONSTRAINT "Event_endTime_after_startTime" CHECK ("endTime" > "startTime")
);

-- Table 21: EventRegistration (the unique pair stops duplicate registrations)
CREATE TABLE "EventRegistration" (
  "registrationId" INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  "attendeeId"     INT     NOT NULL REFERENCES "Users" ("userId"),
  "eventId"        INT     NOT NULL REFERENCES "Event" ("eventId"),
  "confirmed"      BOOLEAN NOT NULL,
  CONSTRAINT "EventRegistration_unique_pair" UNIQUE ("attendeeId", "eventId")
);

-- Table 22: ConnectionSuggestion
CREATE TABLE "ConnectionSuggestion" (
  "suggestionId"        INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  "attendeeId"          INT          NOT NULL REFERENCES "Users" ("userId"),
  "suggestedAttendeeId" INT          NOT NULL REFERENCES "Users" ("userId"),
  "eventId"             INT          NOT NULL REFERENCES "Event" ("eventId"),
  "similarityScore"     DECIMAL(7,4) NOT NULL,
  CONSTRAINT "ConnectionSuggestion_unique_trio" UNIQUE ("attendeeId", "suggestedAttendeeId", "eventId"),
  CONSTRAINT "ConnectionSuggestion_not_self" CHECK ("suggestedAttendeeId" <> "attendeeId")
);

-- Table 23: ConnectionRequest (its suggestion's attendee is the sender, the suggested attendee the recipient)
CREATE TABLE "ConnectionRequest" (
  "requestId"    INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  "suggestionId" INT         NOT NULL UNIQUE REFERENCES "ConnectionSuggestion" ("suggestionId"),
  "status"       VARCHAR(10) NOT NULL DEFAULT 'PENDING'
                 CHECK ("status" IN ('PENDING', 'ACCEPTED', 'REJECTED'))
);

COMMIT;
