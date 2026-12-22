import { describe, it, expect } from "vitest";
import { cohortSchedule, getNextUpcomingCohort, getNextCohortInfo, isCohortOpenForSignup, ENROLLMENT_RESUMES_ISO } from "../cohortSchedule";

const DEC_22_2026 = new Date(2026, 11, 22, 9, 0, 0);

describe("next upcoming cohort", () => {
  it("does not offer the cancelled January 4, 2027 daytime cohort", () => {
    expect(cohortSchedule.some((c) => c.startISO === "2027-01-04")).toBe(false);
    expect(ENROLLMENT_RESUMES_ISO).toBe("2027-02-20");
    expect(isCohortOpenForSignup("2027-01-04")).toBe(false);
  });

  it("returns the earliest open start across daytime and weekend", () => {
    const next = getNextUpcomingCohort(undefined, DEC_22_2026);
    expect(next.startISO).toBe("2027-02-20");
    expect(next.programType).toBe("weekend");
    expect(next.deadlineISO).toBe("2027-02-08");
  });

  it("keeps April 5, 2027 as the next daytime cohort", () => {
    expect(getNextUpcomingCohort("daytime", DEC_22_2026).startISO).toBe("2027-04-05");
  });

  it("moves on to the daytime cohort once the weekend deadline has passed", () => {
    expect(getNextUpcomingCohort(undefined, new Date(2027, 1, 9, 9, 0, 0)).startISO).toBe("2027-04-05");
  });

  it("words the next cohort for public pages", () => {
    const info = getNextCohortInfo(DEC_22_2026);
    expect(info.summary).toBe("February 20, 2027 (weekend)");
    expect(info.applyByLabel).toBe("February 8, 2027 at 11:59 PM");
    expect(info.nextDaytime.startDate).toBe("April 5, 2027");
  });
});
