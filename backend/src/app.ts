import express from "express";
import cookieParser from "cookie-parser";
import { pool } from "./db.ts";
import { getCurrentUser, logIn, logOut, signUp } from "./auth.ts";
import { getProfileForm, profileOptions, saveProfile } from "./profile.ts";
import { createEvent, getOrganizerEvents, getPublishedEvents, registerForEvent } from "./events.ts";

export const app = express();
app.use(express.json());
app.use(cookieParser(process.env.SESSION_SECRET));

app.get("/api/health", async (request, response) => {
  await pool.query("SELECT 1");
  response.json({ ok: true });
});

// UC1 Sign Up and Log In
app.post("/api/signup", signUp);
app.post("/api/login", logIn);
app.post("/api/logout", logOut);
app.get("/api/me", getCurrentUser);

// UC2 Manage Professional Profile
app.get("/api/profile/options", profileOptions);
app.get("/api/profile", getProfileForm);
app.put("/api/profile", saveProfile);

// UC3 Create and Publish Event
app.post("/api/events", createEvent);
app.get("/api/organizer/events", getOrganizerEvents);

// UC4 Register for Event
app.get("/api/events", getPublishedEvents);
app.post("/api/events/:eventId/register", registerForEvent);
