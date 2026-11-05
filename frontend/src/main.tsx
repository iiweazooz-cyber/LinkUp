import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import { loadSession } from "@/api/session";
import App from "./App";
import "./index.css";

// Who is logged in, before the first page opens (the session cookie stays after a reload)
await loadSession();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
);
