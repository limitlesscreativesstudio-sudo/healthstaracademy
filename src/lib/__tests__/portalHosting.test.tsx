import { beforeEach, describe, expect, it, vi } from "vitest";

const { render, createRoot } = vi.hoisted(() => {
  const render = vi.fn();
  return { render, createRoot: vi.fn(() => ({ render })) };
});
vi.mock("react-dom/client", () => ({ createRoot }));
vi.mock("../../App.tsx", () => ({ default: () => null }));

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = '<div id="root"></div>';
});

async function open(hostname: string, pathname: string, search = "", hash = "") {
  const replace = vi.fn();
  vi.stubGlobal("window", { location: { hostname, pathname, search, hash, replace } });
  await import("../../main");
  return replace;
}

describe("portal hosting", () => {
  it("redirects public paths with the exact path, query and fragment before rendering", async () => {
    const replace = await open("portal.healthstaracademy.org", "/programs", "?program=hha", "#details");
    expect(replace).toHaveBeenCalledWith("https://healthstaracademy.org/programs?program=hha#details");
    expect(render).not.toHaveBeenCalled();
  });

  it.each(["/portal", "/portal/teach/login", "/portal/accept-invite", "/admin", "/admin/dashboard", "/.lovable", "/.lovable/oauth/consent"])("loads %s normally on the portal host", async (pathname) => {
    const replace = await open("portal.healthstaracademy.org", pathname);
    expect(replace).not.toHaveBeenCalled();
    expect(render).toHaveBeenCalledOnce();
  });

  it.each(["localhost", "127.0.0.1", "healthstaracademy.org", "healthstaracademy-org.lovable.app", "id-preview--9a98134a-56aa-44e3-b064-404643fba30e.lovable.app"])("leaves %s unchanged", async (hostname) => {
    const replace = await open(hostname, "/");
    expect(replace).not.toHaveBeenCalled();
    expect(render).toHaveBeenCalledOnce();
  });
});