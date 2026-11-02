import pg from "pg";

// Keep DATE values as "YYYY-MM-DD" text: a JS Date shows the previous day in UTC+3
pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value);

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
