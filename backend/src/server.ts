import { app } from "./app.ts";

const port = Number(process.env.PORT);
const server = app.listen(port, (error) => {
  // Express 5 passes a listen error (such as a port in use) here instead of throwing it
  if (error) throw error;
  console.log(`LinkUp server running on http://localhost:${port}`);
});

// Render's proxy reuses idle connections, but Node closes them after 5 seconds, which can make a request
// fail at random: keep them open for 120 seconds, as in Render's Express example
server.keepAliveTimeout = 120 * 1000;
server.headersTimeout = 120 * 1000;
