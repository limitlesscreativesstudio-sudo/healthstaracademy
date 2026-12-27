// Build time render of the public pages (used only by scripts/prerender.mjs, never shipped to the browser).
// Effects do not run here, so nothing loads data, reads storage or calls the backend during the render.
import { Writable } from "node:stream";
import { renderToPipeableStream } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { HelmetProvider, type HelmetServerState } from "react-helmet-async";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppShell } from "./App";
import { CITY_MARKETS } from "@/data/cityMarkets";

/** Public routes whose paths come from data instead of a fixed <Route path>. */
export const dynamicRoutes: string[] = CITY_MARKETS.map((market) => `/cna-classes/${market.slug}`);

export interface RenderedPage {
  html: string;
  head: { title: string; meta: string; link: string; script: string };
}

export function render(path: string): Promise<RenderedPage> {
  const helmetContext: { helmet?: HelmetServerState } = {};
  const queryClient = new QueryClient({ defaultOptions: { queries: { enabled: false, retry: false } } });
  const tree = (
    <HelmetProvider context={helmetContext}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <StaticRouter location={path}>
            <AppShell />
          </StaticRouter>
        </TooltipProvider>
      </QueryClientProvider>
    </HelmetProvider>
  );

  return new Promise((resolve, reject) => {
    let html = "";
    const sink = new Writable({
      write(chunk, _encoding, done) {
        html += chunk.toString();
        done();
      },
      final(done) {
        const helmet = helmetContext.helmet;
        resolve({
          html,
          head: {
            title: helmet?.title.toString() ?? "",
            meta: helmet?.meta.toString() ?? "",
            link: helmet?.link.toString() ?? "",
            script: helmet?.script.toString() ?? "",
          },
        });
        done();
      },
    });
    const fail = (error: unknown) => {
      clearTimeout(timer);
      reject(error);
    };
    const timer = setTimeout(() => {
      reject(new Error(`Render of ${path} timed out`));
      stream.abort();
    }, 20000);
    const stream = renderToPipeableStream(tree, {
      // Keep each page's content inline and visible, instead of a spinner plus a hidden block that a script swaps in.
      progressiveChunkSize: Number.MAX_SAFE_INTEGER,
      // Wait for every lazy route and Suspense boundary so the page content is in the HTML.
      onAllReady() {
        clearTimeout(timer);
        stream.pipe(sink);
      },
      onShellError: fail,
      onError: fail,
    });
  });
}
