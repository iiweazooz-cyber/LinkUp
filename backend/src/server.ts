import { app } from "./app.ts";

const port = Number(process.env.PORT);
app.listen(port, (error) => {
  // Express 5 passes a listen error (such as a port in use) here instead of throwing it
  if (error) throw error;
  console.log(`LinkUp server running on http://localhost:${port}`);
});
