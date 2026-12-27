import { createRoot } from "react-dom/client";
import App, { preloadRoute } from "./App.tsx";
import "./index.css";

const { hostname, pathname, search, hash } = window.location;
if (
  hostname === "portal.healthstaracademy.org" &&
  !["/portal", "/admin", "/.lovable"].some((prefix) => pathname.startsWith(prefix))
) {
  window.location.replace("https://healthstaracademy.org" + pathname + search + hash);
} else {
  const root = document.getElementById("root");
  if (root) {
    const render = () => createRoot(root).render(<App />);
    if (root.hasChildNodes()) {
      // This page came pre-rendered (scripts/prerender.mjs). Keep it on screen until the page's code
      // is loaded, and do not replay the entrance animations over text people can already read.
      document.documentElement.classList.add("prerendered");
      preloadRoute(pathname).then(render, render);
    } else {
      render();
    }
  }
}
