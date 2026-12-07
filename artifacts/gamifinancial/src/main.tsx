import { createRoot } from "react-dom/client";
import App from "./App";
import { STORAGE_KEY } from "./lib/persistence";
import { GUIDE_SEEN_KEY } from "./data/howToPlay";
import "./index.css";

// "Start again" link (November 2026): opening the game with ?restart=1 clears this
// browser's game save and the how-to-play flag, then removes the parameter so a
// reload does not reset again. Telemetry, sound settings and the closed pilot's
// session data are left alone.
try {
  const url = new URL(window.location.href);
  if (url.searchParams.get("restart") === "1") {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(GUIDE_SEEN_KEY);
    url.searchParams.delete("restart");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }
} catch {
  /* storage blocked: start normally */
}

createRoot(document.getElementById("root")!).render(<App />);
