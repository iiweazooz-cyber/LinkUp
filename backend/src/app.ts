import express from "express";
import cookieParser from "cookie-parser";
import { pool } from "./db.ts";
import { getCurrentUser, logIn, logOut, signUp } from "./auth.ts";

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
