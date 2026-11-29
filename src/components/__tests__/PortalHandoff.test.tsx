import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/hsaCloud", () => ({ PORTAL_ORIGIN: "https://portal.healthstaracademy.org" }));

import PortalHandoff from "../PortalHandoff";

function visit(host: string, path: string) {
  const replace = vi.fn();
  vi.stubGlobal("location", { ...window.location, host, replace });
  render(
    <MemoryRouter initialEntries={[path]}>
      <PortalHandoff />
    </MemoryRouter>,
  );
  return replace;
}

afterEach(() => vi.unstubAllGlobals());

describe("PortalHandoff", () => {
  it("hands portal paths from the public site to the portal address", () => {
    const replace = visit("healthstaracademy.org", "/portal/login?x=1");
    expect(replace).toHaveBeenCalledWith("https://portal.healthstaracademy.org/portal/login?x=1");
  });

  it.each(["/portal/login", "/portal/teach/login", "/admin", "/~oauth/callback"])(
    "does nothing for %s when already on the portal host, so pages never reload in a loop",
    (path) => {
      const replace = visit("portal.healthstaracademy.org", path);
      expect(replace).not.toHaveBeenCalled();
    },
  );

  it("leaves public pages alone", () => {
    const replace = visit("healthstaracademy.org", "/programs");
    expect(replace).not.toHaveBeenCalled();
  });
});
