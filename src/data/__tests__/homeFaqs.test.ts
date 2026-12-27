import { describe, expect, it } from "vitest";
import { getHomeFaqs, nextCohortSentence, faqSchema } from "../homeFaqs";
import { PUBLIC_SEO } from "../publicSeo";

describe("home page questions", () => {
  it("names the next weekend and daytime starts with their deadlines", () => {
    expect(nextCohortSentence(new Date(2026, 11, 27, 9))).toBe(
      "The next cohort is the weekend cohort starting February 20, 2027. Apply by February 8, 2027 at 11:59 PM. The next daytime cohort starts April 5, 2027. Apply by March 22, 2027 at 11:59 PM.",
    );
  });

  it("names one cohort once the daytime one is next", () => {
    expect(nextCohortSentence(new Date(2027, 1, 9, 9))).toBe(
      "The next cohort is the daytime cohort starting April 5, 2027. Apply by March 22, 2027 at 11:59 PM.",
    );
  });

  it("keeps the approved price, fee and age, and uses no dash punctuation", () => {
    const text = getHomeFaqs().map((f) => `${f.question} ${f.answer}`).join(" ");
    expect(text).toContain("$2,499");
    expect(text).toContain("$175 enrollment fee");
    expect(text).toContain("at least 17");
    expect(text).not.toMatch(/[–—]| - /);
    expect(faqSchema(getHomeFaqs()).mainEntity).toHaveLength(6);
  });
});

describe("search descriptions", () => {
  it.each(Object.entries(PUBLIC_SEO))("%s fits in a search result", (_path, seo) => {
    expect(seo.description.length).toBeLessThanOrEqual(160);
  });
});
