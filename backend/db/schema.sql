-- LinkUp tables for PostgreSQL 18, from the GP2 report: Figure 26 and the data dictionary (Tables 12 to 23).
-- Names are in double quotes because PostgreSQL turns unquoted names into lower case
-- ("firstName" would become firstname).
-- Each ID is SERIAL PRIMARY KEY: an INT that the database numbers itself (1, 2, 3, ...), like AUTO_INCREMENT.
-- Running this file deletes the 12 tables and all their data, then creates them again, empty.
-- Run seed.sql afterwards to load the sample data.

DROP TABLE IF EXISTS "ConnectionRequest", "ConnectionSuggestion", "EventRegistration", "Event",
  "ProfileGoal", "ProfileInterest", "ProfileSkill", "NetworkingGoal", "Interest", "Skill",
  "ProfessionalProfile", "Users";

-- Table 12: Users
CREATE TABLE "Users" (
  "userId"        SERIAL PRIMARY KEY,
  "firstName"     VARCHAR(50)  NOT NULL,
  "lastName"      VARCHAR(50)  NOT NULL,
  "email"         VARCHAR(100) NOT NULL UNIQUE,
  "passwordHash"  VARCHAR(255) NOT NULL,
  "role"          VARCHAR(20)  NOT NULL CHECK ("role" IN ('ATTENDEE', 'EVENT_ORGANIZER')),
  -- FALSE until the user logs in from the link emailed at sign up (UC1)
  "emailVerified" BOOLEAN      NOT NULL DEFAULT FALSE
);

-- Table 13: ProfessionalProfile (UNIQUE userId: one profile per attendee; at least one way to contact)
CREATE TABLE "ProfessionalProfile" (
  "profileId"    SERIAL PRIMARY KEY,
  "userId"       INT          NOT NULL UNIQUE REFERENCES "Users" ("userId"),
  "contactEmail" VARCHAR(100) NOT NULL DEFAULT '',
  "phoneNumber"  VARCHAR(20)  NOT NULL DEFAULT '',
  CHECK ("contactEmail" <> '' OR "phoneNumber" <> '')
);

-- Table 14: Skill
CREATE TABLE "Skill" (
  "skillId"   SERIAL PRIMARY KEY,
  "skillName" VARCHAR(100) NOT NULL UNIQUE
);

-- Table 15: Interest
CREATE TABLE "Interest" (
  "interestId"   SERIAL PRIMARY KEY,
  "interestName" VARCHAR(100) NOT NULL UNIQUE
);

-- Table 16: NetworkingGoal
CREATE TABLE "NetworkingGoal" (
  "goalId"   SERIAL PRIMARY KEY,
  "goalName" VARCHAR(100) NOT NULL UNIQUE
);

-- Table 17: ProfileSkill (the two-column key stops the same skill twice in one profile)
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

-- Table 20: Event (link: the event's own web page, optional, so '' when there is none)
CREATE TABLE "Event" (
  "eventId"     SERIAL PRIMARY KEY,
  "organizerId" INT          NOT NULL REFERENCES "Users" ("userId"),
  "name"        VARCHAR(100) NOT NULL,
  "category"    VARCHAR(50)  NOT NULL,
  "eventDate"   DATE         NOT NULL,
  "startTime"   TIME         NOT NULL,
  "endTime"     TIME         NOT NULL,
  "location"    VARCHAR(150) NOT NULL,
  "capacity"    INT          NOT NULL CHECK ("capacity" > 0),
  "published"   BOOLEAN      NOT NULL,
  "link"        VARCHAR(255) NOT NULL DEFAULT '',
  CHECK ("endTime" > "startTime")
);

-- Table 21: EventRegistration (the unique pair stops registering twice for one event)
CREATE TABLE "EventRegistration" (
  "registrationId" SERIAL PRIMARY KEY,
  "attendeeId"     INT     NOT NULL REFERENCES "Users" ("userId"),
  "eventId"        INT     NOT NULL REFERENCES "Event" ("eventId"),
  "confirmed"      BOOLEAN NOT NULL,
  UNIQUE ("attendeeId", "eventId")
);

-- Table 22: ConnectionSuggestion
CREATE TABLE "ConnectionSuggestion" (
  "suggestionId"        SERIAL PRIMARY KEY,
  "attendeeId"          INT          NOT NULL REFERENCES "Users" ("userId"),
  "suggestedAttendeeId" INT          NOT NULL REFERENCES "Users" ("userId"),
  "eventId"             INT          NOT NULL REFERENCES "Event" ("eventId"),
  "similarityScore"     DECIMAL(7,4) NOT NULL,
  UNIQUE ("attendeeId", "suggestedAttendeeId", "eventId"),
  CHECK ("suggestedAttendeeId" <> "attendeeId")
);

-- Table 23: ConnectionRequest (the suggestion's attendee is the sender, the suggested attendee the recipient)
CREATE TABLE "ConnectionRequest" (
  "requestId"    SERIAL PRIMARY KEY,
  "suggestionId" INT         NOT NULL UNIQUE REFERENCES "ConnectionSuggestion" ("suggestionId"),
  "status"       VARCHAR(10) NOT NULL DEFAULT 'PENDING'
                 CHECK ("status" IN ('PENDING', 'ACCEPTED', 'REJECTED'))
);
