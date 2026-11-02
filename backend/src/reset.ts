import { readFile } from "node:fs/promises";
import { pool } from "./db.ts";

const schema = await readFile("db/schema.sql", "utf8");
const seed = await readFile("db/seed.sql", "utf8");
await pool.query(schema);
await pool.query(seed);
await pool.end();
