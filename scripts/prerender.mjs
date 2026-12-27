// Build time pre-render of the public pages. Runs after `vite build` (see package.json "build").
// Writes dist/<path>/index.html for every public route with the rendered page inside #root and that
// page's own title, description, canonical and og:url in <head>, so search engines and AI tools that
// skip JavaScript still get real content. dist/index.html stays the empty app shell (it is the fallback
// for the portal and admin routes); the home page render goes to dist/_home/index.html.
// A failure here never breaks the build unless PRERENDER_STRICT=1: the site still works as an app.
import { build } from "vite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const ssrDir = path.join(root, "node_modules", ".cache", "hsa-prerender");
const SITE = "https://healthstaracademy.org";
const EXCLUDED = /^\/(portal|admin|staff|\.lovable|~oauth)(\/|$)/;

const canonicalFor = (route) => SITE + (route === "/" ? "/" : route.replace(/\/+$/, ""));

function staticRoutes() {
  const source = fs.readFileSync(path.join(root, "src", "App.tsx"), "utf8");
  return [...source.matchAll(/<Route\s+path="([^"]+)"/g)]
    .map((match) => match[1])
    .filter((route) => route.startsWith("/") && !/[:*]/.test(route) && !EXCLUDED.test(route));
}

function pageHtml(shell, route, page) {
  const canonical = canonicalFor(route);
  let html = shell;
  if (page.head.title) {
    // The page set its own head tags: drop the sitewide defaults they replace.
    html = html
      .replace(/<title>[\s\S]*?<\/title>\s*/, "")
      .replace(/<meta data-rh="true"[^>]*>\s*/g, "");
    let tags = [page.head.title, page.head.meta, page.head.link, page.head.script].filter(Boolean).join("\n    ");
    if (!/rel="canonical"/.test(tags)) tags += `\n    <link data-rh="true" rel="canonical" href="${canonical}"/>`;
    if (!/property="og:url"/.test(tags)) tags += `\n    <meta data-rh="true" property="og:url" content="${canonical}"/>`;
    html = html.replace("</head>", () => `    ${tags}\n  </head>`);
  } else {
    html = html
      .replace(/<meta data-rh="true" property="og:url"[^>]*>/, `<meta data-rh="true" property="og:url" content="${canonical}" />`)
      .replace("</head>", `    <link data-rh="true" rel="canonical" href="${canonical}" />\n  </head>`);
  }
  return html.replace('<div id="root"></div>', () => `<div id="root">${page.html}</div>`);
}

async function main() {
  const shellPath = path.join(dist, "index.html");
  const shell = fs.readFileSync(shellPath, "utf8");
  if (!shell.includes('<div id="root"></div>')) throw new Error("dist/index.html is not the empty app shell");

  // Nothing may reach the network or real browser storage while the pages render.
  const memory = new Map();
  const storage = {
    getItem: (key) => (memory.has(key) ? memory.get(key) : null),
    setItem: (key, value) => void memory.set(key, String(value)),
    removeItem: (key) => void memory.delete(key),
    clear: () => memory.clear(),
    key: () => null,
    length: 0,
  };
  for (const name of ["localStorage", "sessionStorage"]) {
    Object.defineProperty(globalThis, name, { value: storage, configurable: true, writable: true });
  }

  await build({
    root,
    logLevel: "warn",
    build: { ssr: "src/entry-server.tsx", outDir: ssrDir, emptyOutDir: true, copyPublicDir: false },
    // CommonJS packages that Node cannot import by name are bundled into the server render.
    ssr: { noExternal: ["react-helmet-async"] },
  });
  globalThis.fetch = () => Promise.reject(new Error("Network access is disabled during the pre-render"));
  const server = await import(pathToFileURL(path.join(ssrDir, "entry-server.js")).href);

  const routes = [...new Set([...staticRoutes(), ...server.dynamicRoutes])];
  const written = [];
  const failed = [];
  for (const route of routes) {
    const bare = route.replace(/^\/+|\/+$/g, "");
    // A static file already answers this address (the newsletter issue HTML): leave it alone.
    if (route !== "/" && fs.existsSync(path.join(dist, `${bare}.html`))) {
      console.log(`[prerender] ${route} kept as its existing static file`);
      continue;
    }
    try {
      const page = await server.render(route);
      const file = route === "/" ? "_home/index.html" : `${bare}/index.html`;
      const target = path.join(dist, file);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, pageHtml(shell, route, page));
      written.push(route);
      const words = page.html.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
      const h1 = (page.html.match(/<h1\b/g) ?? []).length;
      console.log(`[prerender] ${route} -> dist/${file} (${words} words, ${h1} h1${page.html.includes('hidden id="S:') ? ", NOT INLINE" : ""})`);
    } catch (error) {
      failed.push(route);
      console.warn(`[prerender] skipped ${route}: ${error instanceof Error ? error.message : error}`);
    }
  }

  // The Cloudflare worker reads this list to tell a pre-rendered blog post from a KV one.
  fs.writeFileSync(path.join(dist, "_prerendered.json"), JSON.stringify(written));
  fs.rmSync(ssrDir, { recursive: true, force: true });
  console.log(`[prerender] wrote ${written.length} pages${failed.length ? `, skipped ${failed.length}` : ""}`);
  if (fs.readFileSync(shellPath, "utf8") !== shell) throw new Error("dist/index.html changed during the pre-render");
  if (failed.length && process.env.PRERENDER_STRICT === "1") throw new Error(`Failed routes: ${failed.join(", ")}`);
}

main().then(
  () => process.exit(0),
  (error) => {
    console.warn(`[prerender] not completed, the site still builds as an app: ${error?.stack ?? error}`);
    process.exit(process.env.PRERENDER_STRICT === "1" ? 1 : 0);
  },
);
