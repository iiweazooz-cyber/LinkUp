import express from "express";
import cookieParser from "cookie-parser";
import { pool } from "./db.ts";
import { getCurrentUser, logIn, logOut, signUp } from "./auth.ts";
import { getProfileForm, profileOptions, saveProfile } from "./profile.ts";
import { createEvent, getOrganizerEvents, getPublishedEvents, registerForEvent } from "./events.ts";
import { viewConnectionSuggestions } from "./matching.ts";
import {
  acceptRequest,
  getIncomingRequests,
  pendingIncomingCount,
  rejectRequest,
  sendConnectionRequest,
} from "./requests.ts";
import { viewNetworkingSummary } from "./summary.ts";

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

// UC5 View Connection Suggestions
app.get("/api/events/:eventId/suggestions", viewConnectionSuggestions);

// UC6 Send Connection Request
app.post("/api/suggestions/:suggestionId/request", sendConnectionRequest);

// UC7 Respond to Connection Requests
app.get("/api/requests", getIncomingRequests);
app.get("/api/requests/pending-count", pendingIncomingCount);
app.post("/api/requests/:requestId/accept", acceptRequest);
app.post("/api/requests/:requestId/reject", rejectRequest);

// UC8 View Networking Summary
app.get("/api/summary", viewNetworkingSummary);

// The pages made by npm run build in frontend/, so one address serves the pages and /api
// (the path starts from the backend folder, where npm runs the scripts)
app.use(express.static("../frontend/dist"));
