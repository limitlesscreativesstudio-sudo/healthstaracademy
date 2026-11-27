import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

const { hostname, pathname, search, hash } = window.location;
if (
  hostname === "portal.healthstaracademy.org" &&
  !["/portal", "/admin", "/.lovable"].some((prefix) => pathname.startsWith(prefix))
) {
  window.location.replace("https://healthstaracademy.org" + pathname + search + hash);
} else {
  const root = document.getElementById("root");
  if (root) createRoot(root).render(<App />);
}
