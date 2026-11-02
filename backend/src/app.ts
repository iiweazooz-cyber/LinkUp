import express from "express";
import cookieParser from "cookie-parser";
import { pool } from "./db.ts";

export const app = express();
app.use(express.json());
app.use(cookieParser(process.env.SESSION_SECRET));

app.get("/api/health", async (request, response) => {
  await pool.query("SELECT 1");
  response.json({ ok: true });
});
