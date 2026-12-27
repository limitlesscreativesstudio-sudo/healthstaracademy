export interface CohortSchedule {
  startDate: string; // e.g. "May 4, 2026"
  endDate: string;
  deadline: string; // FINAL cutoff (14 days before start) — e.g. "Monday, April 20, 2026"
  deadlineISO: string; // final cutoff ISO
  startISO: string; // e.g. "2026-05-04"
  programType?: "daytime" | "weekend"; // defaults to "daytime"
}

/**
 * SINGLE SOURCE OF TRUTH for enrollment deadlines.
 *
 * A cohort's stored deadline (`deadlineISO` here, `cohorts.enrollment_deadline`
 * in the database) always wins. The legacy "start date minus 14 days" rule is
 * only a fallback for cohorts that have no stored deadline yet.
 * Deadlines always expire at 11:59 PM local time on the deadline date.
 */
export const DEFAULT_APPLY_BY_OFFSET_DAYS = 14;
export const DEADLINE_TIME_LABEL = "11:59 PM";
export const DEADLINE_END_OF_DAY = "T23:59:59";

/** Fallback only: final submission date = 14 days before the cohort start. */
export function getApplyByISO(startISO: string): string {
  const d = new Date(startISO + "T00:00:00");
  d.setDate(d.getDate() - DEFAULT_APPLY_BY_OFFSET_DAYS);
  return d.toISOString().slice(0, 10);
}

export function formatFriendlyDate(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
}

/** "August 23, 2026 at 11:59 PM" */
export function formatDeadlineLabel(iso: string, withWeekday = false): string {
  const d = new Date(iso + "T00:00:00");
  const date = d.toLocaleDateString("en-US", {
    ...(withWeekday ? { weekday: "long" as const } : {}),
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  return `${date} at ${DEADLINE_TIME_LABEL}`;
}

/** Exact moment a cohort closes (11:59 PM on the deadline date). */
export function getDeadlineDate(iso: string): Date {
  return new Date(iso + DEADLINE_END_OF_DAY);
}

/** Stored deadline wins; otherwise fall back to start - 14 days. */
export function resolveApplyByISO(startISO: string, storedDeadlineISO?: string | null): string {
  return storedDeadlineISO ? String(storedDeadlineISO).slice(0, 10) : getApplyByISO(startISO);
}

export function isDeadlinePassed(startISO: string, storedDeadlineISO?: string | null, now: Date = new Date()): boolean {
  return getDeadlineDate(resolveApplyByISO(startISO, storedDeadlineISO)) < now;
}

/**
 * Cohort-aware apply-by date. The cohort's own stored deadline wins (it may be
 * extended past the default 14-day rule); otherwise fall back to start - 14 days.
 */
export function getCohortApplyByISO(cohort: { startISO: string; deadlineISO?: string }): string {
  return resolveApplyByISO(cohort.startISO, cohort.deadlineISO);
}

export function getCohortDeadlines(cohort: { startISO: string; deadline: string; deadlineISO: string }) {
  const applyByISO = getCohortApplyByISO(cohort);
  return {
    applyByISO,
    applyBy: formatFriendlyDate(applyByISO),
    applyByLabel: formatDeadlineLabel(applyByISO),
    applyByAt: getDeadlineDate(applyByISO),
    finalCutoffISO: cohort.deadlineISO,
    finalCutoff: cohort.deadline,
  };
}




export const cohortSchedule: CohortSchedule[] = [
  // 2026 — Daytime (6 weeks each, 1 week gap)
  {
    startDate: "June 22, 2026",
    endDate: "July 30, 2026",
    deadline: "Monday, June 8, 2026",
    deadlineISO: "2026-06-08",
    startISO: "2026-06-22",
  },
  {
    startDate: "August 31, 2026",
    endDate: "October 12, 2026",
    deadline: "Sunday, August 23, 2026",
    deadlineISO: "2026-08-23",
    startISO: "2026-08-31",
  },
  {
    startDate: "October 19, 2026",
    endDate: "November 30, 2026",
    deadline: "Monday, October 5, 2026",
    deadlineISO: "2026-10-05",
    startISO: "2026-10-19",
  },
  // 2027 Daytime (HSA closes mid November to early January; for this winter it reopens January 4, 2027)
  {
    startDate: "April 5, 2027",
    endDate: "May 17, 2027",
    deadline: "Monday, March 22, 2027",
    deadlineISO: "2027-03-22",
    startISO: "2027-04-05",
  },
  {
    startDate: "July 12, 2027",
    endDate: "August 23, 2027",
    deadline: "Monday, June 28, 2027",
    deadlineISO: "2027-06-28",
    startISO: "2027-07-12",
  },
  {
    startDate: "October 4, 2027",
    endDate: "November 15, 2027",
    deadline: "Monday, September 20, 2027",
    deadlineISO: "2027-09-20",
    startISO: "2027-10-04",
  },
  // 2027 Weekend (8 weekends, 16 class days each; one in each half of the year)
  {
    startDate: "February 20, 2027",
    endDate: "April 11, 2027",
    deadline: "Monday, February 8, 2027",
    deadlineISO: "2027-02-08",
    startISO: "2027-02-20",
    programType: "weekend",
  },
  {
    startDate: "August 28, 2027",
    endDate: "October 17, 2027",
    deadline: "Monday, August 16, 2027",
    deadlineISO: "2027-08-16",
    startISO: "2027-08-28",
    programType: "weekend",
  },
];

/**
 * Only cohorts starting on or after this date accept signups. Earlier dates
 * (including the cancelled first daytime cohort of 2027) are not offered.
 */
export const ENROLLMENT_RESUMES_ISO = "2027-02-20";

/** True when a cohort start date falls inside the currently open enrollment window. */
export function isCohortOpenForSignup(startISO: string): boolean {
  return String(startISO).slice(0, 10) >= ENROLLMENT_RESUMES_ISO;
}

/**
 * Returns the open cohort with the EARLIEST start date whose deadline hasn't
 * passed yet. With no programType it looks across daytime and weekend.
 */
export function getNextUpcomingCohort(programType?: "daytime" | "weekend", now: Date = new Date()): CohortSchedule {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const byStart = cohortSchedule
    .filter(c => !programType || (c.programType || "daytime") === programType)
    .sort((a, b) => a.startISO.localeCompare(b.startISO));

  const next = byStart.find(
    c => isCohortOpenForSignup(c.startISO) && new Date(c.deadlineISO + "T23:59:59") >= today,
  );
  return next ?? byStart[byStart.length - 1];
}

/** Wording helpers for "next cohort" sentences, so public pages update themselves. */
export function getNextCohortInfo(now: Date = new Date()) {
  const cohort = getNextUpcomingCohort(undefined, now);
  const type: "daytime" | "weekend" = cohort.programType || "daytime";
  return {
    cohort,
    type,
    startDate: cohort.startDate,
    /** "February 20, 2027 (weekend)" */
    summary: `${cohort.startDate} (${type})`,
    /** "February 8, 2027 at 11:59 PM" */
    applyByLabel: formatDeadlineLabel(getCohortApplyByISO(cohort)),
    nextDaytime: getNextUpcomingCohort("daytime", now),
  };
}

/**
 * Returns all cohorts of a given type that are open for signup
 * (2026 dates are closed out).
 */
export function getCohortsByType(programType: "daytime" | "weekend"): CohortSchedule[] {
  return cohortSchedule.filter(
    c => (c.programType || "daytime") === programType && isCohortOpenForSignup(c.startISO),
  );
}
