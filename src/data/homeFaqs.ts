import { getNextCohortInfo, formatDeadlineLabel, getCohortApplyByISO } from "./cohortSchedule";

export interface Faq {
  question: string;
  answer: string;
}

/** "The next cohort is the weekend cohort starting ..." with the next daytime start when it is a different one. */
export function nextCohortSentence(now: Date = new Date()): string {
  const next = getNextCohortInfo(now);
  const first = `The next cohort is the ${next.type} cohort starting ${next.startDate}. Apply by ${next.applyByLabel}.`;
  if (next.type === "daytime") return first;
  return `${first} The next daytime cohort starts ${next.nextDaytime.startDate}. Apply by ${formatDeadlineLabel(getCohortApplyByISO(next.nextDaytime))}.`;
}

/** Home page questions. Every fact here is already published on the Programs, Admissions, Cohorts or Contact page. */
export function getHomeFaqs(now: Date = new Date()): Faq[] {
  return [
    {
      question: "How do I become a CNA with Health Star Academy?",
      answer: "Take the 2 minute eligibility check, send in your enrollment application with the $175 enrollment fee, and complete your LiveScan background check. Then finish 160 hours of training: 60 hours of online theory and 100 hours of in person clinical training. After that you can take the California CNA state exam.",
    },
    { question: "When does the next CNA class in Stockton start?", answer: nextCohortSentence(now) },
    {
      question: "How much is CNA training at Health Star Academy?",
      answer: "Tuition is $2,499, plus a $175 enrollment fee. Tuition includes your textbook, workbook, scrubs, blood pressure cuff and stethoscope, lab supplies, LiveScan background check and the use of a Chromebook during the program. You can pay in full or in 5 weekly payments of $499.80.",
    },
    {
      question: "How many weeks is the CNA program?",
      answer: "The daytime track takes 6 weeks, Monday to Thursday. The weekend track takes 8 weekends, Saturday and Sunday. Both are the same 160 hour program.",
    },
    {
      question: "How old do I have to be, and do I need a diploma?",
      answer: "You need to be at least 17, with parent or guardian consent if you are under 18. A high school diploma or GED is preferred but not required. Without one, you can qualify by passing our entrance exam.",
    },
    {
      question: "Where is Health Star Academy and where does training happen?",
      answer: "Our school is at 5250 Claremont Avenue, Suite 127, Stockton, CA 95207. Theory is online, and clinical training is in person at partner facilities in Stockton, Lodi and Hayward. The office is open Monday to Friday, 9:00 AM to 2:00 PM. Call (209) 323 4169.",
    },
  ];
}

export function faqSchema(faqs: Faq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
}
