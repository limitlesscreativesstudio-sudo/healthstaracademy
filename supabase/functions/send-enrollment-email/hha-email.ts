import { HHA_STATUS, HHA_SHEET_HEADERS, HHA_PRIORITY_NOTICE, HHA_QUESTIONS } from "../_shared/hha.ts";
interface HhaEmailData { email_type: string; student_name: string; qualification_status?: string; qualification_notes?: string; needs_entrance_exam?: boolean; needs_parent_consent?: boolean; hha_sheet_row?: string[] }
const escape = (v: string) => v.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] ?? c));
export function generateHhaEmail(data: HhaEmailData) {
  const admin = data.email_type === "admin_notification";
  const qualified = admin
    ? data.qualification_status !== undefined
      ? data.qualification_status === "qualified"
      : !HHA_QUESTIONS.some(q => "reason" in q && (data.qualification_notes ?? "").toLowerCase().includes(q.reason.toLowerCase()))
    : data.email_type === "hha_qualified";
  const subject = admin ? `[Admin] HHA priority list: ${data.student_name}, ${qualified ? "Qualified" : "Disqualified"}` : `Health Star Academy HHA ${qualified ? "priority list confirmation" : "eligibility update"}`;
  const content = admin ? `<h2>HHA questionnaire responses</h2><table>${(data.hha_sheet_row ?? []).map((v,i) => `<tr><th align="left">${escape(HHA_SHEET_HEADERS[i] ?? "")}</th><td>${escape(v)}</td></tr>`).join("")}</table>` : `<h2>Hello ${escape(data.student_name.split(" ")[0])},</h2>${qualified ? "<p>You are on the HHA priority list. The program is pending CDPH approval and planned for 2027. We will email you when enrollment opens.</p>" : `<p>Thank you for your interest. These requirements need to be addressed before you can qualify:</p><ul>${(data.qualification_notes ?? "").split("; ").map(v => `<li>${escape(v)}</li>`).join("")}</ul><p>Once these items are resolved, you can submit the questionnaire again. We will contact you with program updates.</p>`}${data.needs_parent_consent ? "<p>Parental consent is required because you are under 18.</p>" : ""}${data.needs_entrance_exam ? "<p>Without a high school diploma or GED, an entrance exam score of 70 or above is required.</p>" : ""}`;
  return { subject, html: `<!doctype html><html><body style="font-family:Arial,sans-serif;line-height:1.6"><h1>Health Star Academy</h1><p>Home Health Aide (HHA), 120 hours</p><p><strong>${HHA_STATUS}</strong></p>${content}<p>${HHA_PRIORITY_NOTICE}</p><p>No enrollment start date or price has been announced. Joining the priority list is not enrollment or a guarantee of approval.</p><p>Questions? Reply to this email or call (209) 323 4169.</p></body></html>` };
}
