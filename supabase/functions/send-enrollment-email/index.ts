import { generateHhaEmail } from "./hha-email.ts";
import { z } from "https://esm.sh/zod@3.23.8";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { resolveApplyByISO, formatDeadlineLabel } from "../_shared/cohort-deadline.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface EmailRequest {
  program?: "CNA" | "HHA";
  qualification_status?: string;
  hha_sheet_row?: string[];
  student_id?: string;
  email_type: string;
  student_email: string;
  student_name: string;
  cohort_date?: string;
  /** Stored cohort enrollment deadline (wins over the legacy start-minus-14 rule). */
  cohort_deadline?: string;
  orientation_date?: string;
  needs_entrance_exam?: boolean;
  needs_parent_consent?: boolean;
  qualification_notes?: string;
}

// HTML-escape user-supplied values before interpolating into email HTML
function esc(s: string | undefined | null): string {
  if (s === undefined || s === null) return "";
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function getEmailWrapper(content: string): string {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f7;font-family:'Helvetica Neue',Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f7;padding:40px 0;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.08);">
<!-- Header -->
<tr><td style="background:linear-gradient(135deg,#7c3aed,#06b6d4);padding:30px 40px;text-align:center;">
<h1 style="color:#ffffff;margin:0;font-size:28px;font-weight:700;">Health Star Academy</h1>
<p style="color:rgba(255,255,255,0.9);margin:8px 0 0;font-size:14px;">Your Future in Healthcare Starts Here</p>
</td></tr>
<!-- Content -->
<tr><td style="padding:40px;">${content}</td></tr>
<!-- Footer -->
<tr><td style="background-color:#1e1b2e;padding:30px 40px;text-align:center;">
<p style="color:#a0a0b0;margin:0 0 8px;font-size:13px;">Health Star Academy | Stockton, CA</p>
<p style="color:#a0a0b0;margin:0 0 8px;font-size:13px;">(209) 323-4169 | info@healthstaracademy.org</p>
<p style="color:#a0a0b0;margin:0;font-size:11px;">This email contains confidential information intended only for the named recipient.</p>
</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

function getButtonHtml(text: string, url: string, color = "#7c3aed"): string {
  return `<table width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;"><tr><td align="center">
<a href="${url}" style="display:inline-block;background-color:${color};color:#ffffff;text-decoration:none;padding:14px 32px;border-radius:8px;font-weight:600;font-size:16px;">${text}</a>
</td></tr></table>`;
}

const ENROLLMENT_LINK = "https://drive.google.com/file/d/1Y5RPD8ur2DedLR-4C3FYkF7vUdiEEqX7/view?usp=drive_link";
const DENEFITS_LINK = "https://request.denefits.com/finance-panel?product_code=pc_f28b592da1a9&auth_token=e8e50ae34c588f3dbea2c194d7e8440a";
const HANDBOOK_LINK = "https://drive.google.com/file/d/1Ayg61Hbudxsvp1NiWSq7dg7wVtHlxGqI/view";
const ORIENTATION_PACKAGE_LINK = "https://drive.google.com/file/d/1eBsCJnhbS-47RvQfj3DgLDA5dGn18RbS/view";

function getDisqualificationContent(firstName: string, notes: string): { subject: string; body: string } {
  const lowerNotes = notes.toLowerCase();

  // Missing valid government ID
  if (lowerNotes.includes("valid government id") || lowerNotes.includes("valid id")) {
    return {
      subject: "Health Star Academy — Important Update About Your Application",
      body: `
        <h2 style="color:#1e1b2e;margin:0 0 16px;font-size:22px;">Dear ${esc(firstName)},</h2>
        <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">Thank you for taking the time to complete the pre-qualification questionnaire for our CNA program. We truly appreciate your interest in pursuing a career in healthcare! 💜</p>
        <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">After reviewing your responses, we noticed that you currently do not have a <strong>valid, physical government-issued ID</strong>, which is a requirement for enrollment.</p>
        <div style="background:linear-gradient(135deg,rgba(124,58,237,0.05),rgba(6,182,212,0.05));border:2px solid #7c3aed;border-radius:12px;padding:24px;margin:24px 0;">
          <p style="color:#7c3aed;margin:0 0 12px;font-size:16px;font-weight:700;">✅ How to Resolve This:</p>
          <ul style="color:#4a4a5a;line-height:2;font-size:15px;margin:0;padding-left:20px;">
            <li>Obtain one of the following: <strong>California Driver's License, CA State ID, U.S. Passport, or Green Card</strong></li>
            <li>Visit your local <strong>DMV</strong> to apply for a California ID or Driver's License</li>
            <li>You must bring the <strong>original physical document</strong> — no photocopies or digital versions are accepted</li>
          </ul>
        </div>
        <div style="background-color:#f0fdf4;border-left:4px solid #22c55e;padding:16px 20px;border-radius:0 8px 8px 0;margin:20px 0;">
          <p style="color:#166534;margin:0;font-size:15px;">🌟 <strong>Good news:</strong> Once you have your valid ID, you can reapply immediately! We'd love to welcome you into our program.</p>
        </div>
        ${getButtonHtml("Reapply When Ready", "https://healthstaracademy.org/pre-qualification")}
        <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">If you have questions or need assistance, please don't hesitate to call us at <strong>(209) 323-4169</strong> or email <strong>info@healthstaracademy.org</strong>. We're here to help!</p>
        <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">We're rooting for you! 💜<br><strong>Health Star Academy Admissions Team</strong></p>
      `,
    };
  }

  // Missing Social Security Card
  if (lowerNotes.includes("social security")) {
    return {
      subject: "Health Star Academy — Important Update About Your Application",
      body: `
        <h2 style="color:#1e1b2e;margin:0 0 16px;font-size:22px;">Dear ${esc(firstName)},</h2>
        <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">Thank you for taking the time to complete the pre-qualification questionnaire for our CNA program. We truly appreciate your interest in pursuing a career in healthcare! 💜</p>
        <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">After reviewing your responses, we noticed that you currently do not have your <strong>physical Social Security Card</strong>, which is required for enrollment and clinical placement.</p>
        <div style="background:linear-gradient(135deg,rgba(124,58,237,0.05),rgba(6,182,212,0.05));border:2px solid #7c3aed;border-radius:12px;padding:24px;margin:24px 0;">
          <p style="color:#7c3aed;margin:0 0 12px;font-size:16px;font-weight:700;">✅ How to Resolve This:</p>
          <ul style="color:#4a4a5a;line-height:2;font-size:15px;margin:0;padding-left:20px;">
            <li>Request a <strong>replacement Social Security Card</strong> online at <strong>ssa.gov</strong> or visit your local Social Security Administration office</li>
            <li>Replacement cards are typically <strong>free</strong> and arrive within 10–14 business days</li>
            <li>You must bring the <strong>original physical card</strong> — no photocopies or digital versions accepted</li>
          </ul>
        </div>
        <div style="background-color:#f0fdf4;border-left:4px solid #22c55e;padding:16px 20px;border-radius:0 8px 8px 0;margin:20px 0;">
          <p style="color:#166534;margin:0;font-size:15px;">🌟 <strong>Good news:</strong> Once you have your replacement card, you can reapply immediately! We'd love to welcome you into our program.</p>
        </div>
        ${getButtonHtml("Reapply When Ready", "https://healthstaracademy.org/pre-qualification")}
        <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">If you have questions or need assistance, please don't hesitate to call us at <strong>(209) 323-4169</strong> or email <strong>info@healthstaracademy.org</strong>. We're here to help!</p>
        <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">We're rooting for you! 💜<br><strong>Health Star Academy Admissions Team</strong></p>
      `,
    };
  }

  // Cannot pass background check
  if (lowerNotes.includes("background")) {
    return {
      subject: "Health Star Academy — Important Update About Your Application",
      body: `
        <h2 style="color:#1e1b2e;margin:0 0 16px;font-size:22px;">Dear ${esc(firstName)},</h2>
        <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">Thank you for taking the time to complete the pre-qualification questionnaire for our CNA program. We truly appreciate your interest in pursuing a career in healthcare! 💜</p>
        <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">After reviewing your responses, we understand that you may have concerns about passing the <strong>LiveScan criminal background check</strong>, which is a state requirement for CNA certification and clinical placement.</p>
        <div style="background:linear-gradient(135deg,rgba(124,58,237,0.05),rgba(6,182,212,0.05));border:2px solid #7c3aed;border-radius:12px;padding:24px;margin:24px 0;">
          <p style="color:#7c3aed;margin:0 0 12px;font-size:16px;font-weight:700;">📋 What You Should Know:</p>
          <ul style="color:#4a4a5a;line-height:2;font-size:15px;margin:0;padding-left:20px;">
            <li>Not all criminal records automatically disqualify you — the California Department of Public Health (CDPH) reviews each case individually</li>
            <li>You may be eligible for an <strong>exemption</strong> depending on your circumstances</li>
            <li>We recommend contacting the <strong>CDPH Aide & Technician Certification Section</strong> at (916) 327-2445 to discuss your eligibility</li>
            <li>If you receive clearance or an exemption, you are welcome to reapply</li>
          </ul>
        </div>
        <div style="background-color:#f0fdf4;border-left:4px solid #22c55e;padding:16px 20px;border-radius:0 8px 8px 0;margin:20px 0;">
          <p style="color:#166534;margin:0;font-size:15px;">🌟 <strong>Don't give up:</strong> Many people with past records successfully become CNAs. We encourage you to explore your options — we're here to support you every step of the way.</p>
        </div>
        ${getButtonHtml("Reapply When Ready", "https://healthstaracademy.org/pre-qualification")}
        <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">If you have questions or need guidance, please don't hesitate to call us at <strong>(209) 323-4169</strong> or email <strong>info@healthstaracademy.org</strong>. We're here to help!</p>
        <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">We believe in second chances and we believe in you! 💜<br><strong>Health Star Academy Admissions Team</strong></p>
      `,
    };
  }

  // Missing proof of good health
  if (lowerNotes.includes("health") || lowerNotes.includes("proof of good")) {
    return {
      subject: "Health Star Academy — Important Update About Your Application",
      body: `
        <h2 style="color:#1e1b2e;margin:0 0 16px;font-size:22px;">Dear ${esc(firstName)},</h2>
        <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">Thank you for taking the time to complete the pre-qualification questionnaire for our CNA program. We truly appreciate your interest in pursuing a career in healthcare! 💜</p>
        <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">After reviewing your responses, we noticed that you are currently unable to provide <strong>proof of good health</strong>, which is a state requirement for CNA students entering clinical rotations.</p>
        <div style="background:linear-gradient(135deg,rgba(124,58,237,0.05),rgba(6,182,212,0.05));border:2px solid #7c3aed;border-radius:12px;padding:24px;margin:24px 0;">
          <p style="color:#7c3aed;margin:0 0 12px;font-size:16px;font-weight:700;">✅ How to Resolve This:</p>
          <ul style="color:#4a4a5a;line-height:2;font-size:15px;margin:0;padding-left:20px;">
            <li>Schedule a <strong>physical examination</strong> with your primary care physician or a walk-in clinic</li>
            <li>Get a <strong>PPD TB skin test</strong> or <strong>Chest X-ray</strong> (required for clinical sites)</li>
            <li>Many community health centers offer <strong>low-cost or free</strong> physicals and TB testing</li>
            <li>Your doctor will provide documentation confirming you are in good health to participate in patient care</li>
          </ul>
        </div>
        <div style="background-color:#f0fdf4;border-left:4px solid #22c55e;padding:16px 20px;border-radius:0 8px 8px 0;margin:20px 0;">
          <p style="color:#166534;margin:0;font-size:15px;">🌟 <strong>Good news:</strong> Once you have your health documentation, you can reapply immediately! We'd love to welcome you into our program.</p>
        </div>
        ${getButtonHtml("Reapply When Ready", "https://healthstaracademy.org/pre-qualification")}
        <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">If you have questions or need help finding affordable health services in your area, please call us at <strong>(209) 323-4169</strong> or email <strong>info@healthstaracademy.org</strong>. We're here to help!</p>
        <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">We're rooting for you! 💜<br><strong>Health Star Academy Admissions Team</strong></p>
      `,
    };
  }

  // No reliable transportation
  if (lowerNotes.includes("transportation")) {
    return {
      subject: "Health Star Academy — Important Update About Your Application",
      body: `
        <h2 style="color:#1e1b2e;margin:0 0 16px;font-size:22px;">Dear ${esc(firstName)},</h2>
        <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">Thank you for taking the time to complete the pre-qualification questionnaire for our CNA program. We truly appreciate your interest in pursuing a career in healthcare! 💜</p>
        <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">After reviewing your responses, we understand that you currently do not have <strong>reliable transportation</strong> to our clinical training sites in Stockton, Lodi, or Hayward, which is required for completing the hands-on portion of the program.</p>
        <div style="background:linear-gradient(135deg,rgba(124,58,237,0.05),rgba(6,182,212,0.05));border:2px solid #7c3aed;border-radius:12px;padding:24px;margin:24px 0;">
          <p style="color:#7c3aed;margin:0 0 12px;font-size:16px;font-weight:700;">💡 Options to Consider:</p>
          <ul style="color:#4a4a5a;line-height:2;font-size:15px;margin:0;padding-left:20px;">
            <li>Arrange a <strong>carpool</strong> with fellow students — we can help connect you with classmates in your area</li>
            <li>Check <strong>public transit routes</strong> (San Joaquin RTD) for schedules to clinical sites</li>
            <li>Explore <strong>ride-share services</strong> or community transportation programs</li>
            <li>Ask family or friends if they can assist with transportation during the 6-week program</li>
          </ul>
        </div>
        <div style="background-color:#f0fdf4;border-left:4px solid #22c55e;padding:16px 20px;border-radius:0 8px 8px 0;margin:20px 0;">
          <p style="color:#166534;margin:0;font-size:15px;">🌟 <strong>Good news:</strong> Once you've arranged reliable transportation, you can reapply immediately! We'd love to welcome you into our program.</p>
        </div>
        ${getButtonHtml("Reapply When Ready", "https://healthstaracademy.org/pre-qualification")}
        <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">If you'd like help exploring transportation options or connecting with other students in your area, please call us at <strong>(209) 323-4169</strong> or email <strong>info@healthstaracademy.org</strong>. We're here to help!</p>
        <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">We're rooting for you! 💜<br><strong>Health Star Academy Admissions Team</strong></p>
      `,
    };
  }

  // Fallback for any other disqualification
  return {
    subject: "Health Star Academy — Important Update About Your Application",
    body: `
      <h2 style="color:#1e1b2e;margin:0 0 16px;font-size:22px;">Dear ${esc(firstName)},</h2>
      <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">Thank you for taking the time to complete the pre-qualification questionnaire for our CNA program. We truly appreciate your interest in pursuing a career in healthcare! 💜</p>
      <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">After reviewing your responses, we are unable to proceed with your enrollment at this time:</p>
      <div style="background-color:#fffbeb;border-left:4px solid #f59e0b;padding:16px 20px;border-radius:0 8px 8px 0;margin:20px 0;">
        <p style="color:#92400e;margin:0;font-size:14px;">${esc(notes) || "One or more enrollment requirements were not met."}</p>
      </div>
      <div style="background-color:#f0fdf4;border-left:4px solid #22c55e;padding:16px 20px;border-radius:0 8px 8px 0;margin:20px 0;">
        <p style="color:#166534;margin:0;font-size:15px;">🌟 If your circumstances change, we warmly encourage you to reapply! We'd love to welcome you into our program.</p>
      </div>
      ${getButtonHtml("Reapply When Ready", "https://healthstaracademy.org/pre-qualification")}
      <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">If you have questions, please call us at <strong>(209) 323-4169</strong> or email <strong>info@healthstaracademy.org</strong>. We're here to help!</p>
      <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">We're rooting for you! 💜<br><strong>Health Star Academy Admissions Team</strong></p>
    `,
  };
}

function generateEmail(data: EmailRequest): { subject: string; html: string } {
  if (data.program === "HHA") return generateHhaEmail(data);
  const firstName = data.student_name.split(" ")[0];
  const cohortFormatted = data.cohort_date ? formatDate(data.cohort_date) : "";
  const orientationFormatted = data.orientation_date ? formatDate(data.orientation_date) : "";

  switch (data.email_type) {
    case "disqualified": {
      const disqualNote = data.qualification_notes || "";
      const disqualContent = getDisqualificationContent(firstName, disqualNote);
      return {
        subject: disqualContent.subject,
        html: getEmailWrapper(disqualContent.body),
      };
    }

    case "qualified_welcome":
      return {
        subject: `🎉 Congratulations! You're Qualified — Cohort Starting ${cohortFormatted}`,
        html: getEmailWrapper(`
          <h2 style="color:#1e1b2e;margin:0 0 16px;font-size:22px;">Congratulations, ${esc(firstName)}! 🎉</h2>
          <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">We're thrilled to let you know that you've been <strong>pre-qualified</strong> for the Health Star Academy CNA Program!</p>
          <div style="background-color:#f0fdf4;border-left:4px solid #22c55e;padding:16px 20px;border-radius:0 8px 8px 0;margin:20px 0;">
            <p style="color:#166534;margin:0 0 4px;font-size:14px;font-weight:600;">Your Selected Cohort Start Date:</p>
            <p style="color:#166534;margin:0;font-size:18px;font-weight:700;">${cohortFormatted}</p>
          </div>
          ${data.cohort_date && new Date(data.cohort_date.slice(0, 10) + "T00:00:00Z").getUTCDay() === 6 ? '<p style="color:#4a4a5a;line-height:1.7;font-size:15px;">Saturday classes run only when enough students enroll. If not enough students sign up, the Saturday class will not move forward, and we will contact you about your options.</p>' : ""}
          ${data.needs_entrance_exam ? '<div style="background-color:#fffbeb;border-left:4px solid #f59e0b;padding:16px 20px;border-radius:0 8px 8px 0;margin:20px 0;"><p style="color:#92400e;margin:0;font-size:14px;">📝 <strong>Note:</strong> You will need to take an entrance exam during orientation (score 70% or above).</p></div>' : ""}
          ${data.needs_parent_consent ? '<div style="background-color:#fffbeb;border-left:4px solid #f59e0b;padding:16px 20px;border-radius:0 8px 8px 0;margin:20px 0;"><p style="color:#92400e;margin:0;font-size:14px;">📋 <strong>Note:</strong> Parental consent is required since you are under 18.</p></div>' : ""}
          <h3 style="color:#1e1b2e;margin:24px 0 12px;font-size:18px;">Next Steps:</h3>
          <ol style="color:#4a4a5a;line-height:2;font-size:15px;padding-left:20px;">
            <li>Complete the <strong>Enrollment Application</strong></li>
            <li>Pay the <strong>$175 enrollment fee</strong></li>
            <li>Submit required documents within 10 business days</li>
            <li>Complete <strong>LiveScan background check</strong></li>
            <li>Select your tuition payment option</li>
          </ol>
          ${getButtonHtml("Complete Enrollment Application", ENROLLMENT_LINK)}
          <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">Keep an eye on your inbox — we'll be sending you the next steps soon!</p>
          <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">Welcome to the Health Star family! 💜<br><strong>Health Star Academy Admissions Team</strong></p>
        `),
      };

    case "livescan":
      return {
        subject: "Health Star Academy — Complete Your LiveScan Background Check",
        html: getEmailWrapper(`
          <h2 style="color:#1e1b2e;margin:0 0 16px;font-size:22px;">Hi ${esc(firstName)},</h2>
          <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">Great news — we've received your enrollment documents! The next step is to complete your <strong>LiveScan fingerprinting</strong> for the required background check.</p>
          <h3 style="color:#1e1b2e;margin:24px 0 12px;font-size:18px;">📍 LiveScan Location</h3>
          <div style="background-color:#f0f9ff;border:1px solid #bae6fd;padding:20px;border-radius:8px;margin:16px 0;">
            <p style="color:#0c4a6e;margin:0 0 4px;font-weight:600;">The UPS Store</p>
            <p style="color:#4a4a5a;margin:0 0 4px;font-size:14px;">Please visit a UPS Store location that offers LiveScan services.</p>
            <p style="color:#4a4a5a;margin:0;font-size:14px;">Bring your valid government-issued ID.</p>
          </div>
          <h3 style="color:#1e1b2e;margin:24px 0 12px;font-size:18px;">Instructions:</h3>
          <ol style="color:#4a4a5a;line-height:2;font-size:15px;padding-left:20px;">
            <li>Schedule your appointment at a LiveScan-approved UPS Store</li>
            <li>Bring your government-issued ID</li>
            <li>Complete the LiveScan form provided to you</li>
            <li>Results are typically processed within 5-7 business days</li>
          </ol>
          <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">Once your background check clears, we'll send you tuition payment options and cohort confirmation details.</p>
          <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">Questions? Call us at <strong>(209) 323-4169</strong>.<br><strong>Health Star Academy Admissions Team</strong></p>
        `),
      };

    case "tuition_options":
      return {
        subject: `Health Star Academy — Tuition Payment Options | Cohort: ${cohortFormatted}`,
        html: getEmailWrapper(`
          <h2 style="color:#1e1b2e;margin:0 0 16px;font-size:22px;">Hi ${esc(firstName)},</h2>
          <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">Your background check has cleared! Now it's time to select your tuition payment option and confirm your spot in the cohort.</p>
          <div style="background-color:#f0fdf4;border-left:4px solid #22c55e;padding:16px 20px;border-radius:0 8px 8px 0;margin:20px 0;">
            <p style="color:#166534;margin:0 0 4px;font-size:14px;font-weight:600;">Confirmed Cohort Start Date:</p>
            <p style="color:#166534;margin:0;font-size:18px;font-weight:700;">${cohortFormatted}</p>
          </div>
          <h3 style="color:#1e1b2e;margin:24px 0 12px;font-size:18px;">💰 Payment Options — Total Tuition: $2,499</h3>
          <div style="margin:16px 0;">
            <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:16px;margin-bottom:12px;">
              <p style="margin:0;font-weight:600;color:#1e1b2e;">Option 1: Pay in Full — $2,499</p>
              <p style="margin:4px 0 0;color:#6b7280;font-size:14px;">Via Stripe (Klarna, Afterpay, Zip, Apple Pay accepted)</p>
            </div>
            <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:16px;margin-bottom:12px;">
              <p style="margin:0;font-weight:600;color:#1e1b2e;">Option 2: Weekly Payment Plan — $499.80/week × 5 weeks</p>
              <p style="margin:4px 0 0;color:#6b7280;font-size:14px;">Via Stripe</p>
            </div>
            <div style="background:linear-gradient(135deg,rgba(6,182,212,0.1),rgba(168,85,247,0.1));border:2px solid #06b6d4;border-radius:8px;padding:16px;">
              <p style="margin:0;font-weight:700;color:#1e1b2e;">⭐ Option 3: Denefits Financing (Recommended)</p>
              <p style="margin:4px 0 0;color:#6b7280;font-size:14px;">No credit check • Guaranteed approval • Instant pre-approval</p>
            </div>
          </div>
          ${getButtonHtml("Apply for Denefits Financing", DENEFITS_LINK, "#06b6d4")}
          <p style="color:#4a4a5a;line-height:1.7;font-size:15px;text-align:center;"><em>Please select ONE payment option to secure your spot.</em></p>
          <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">Questions about financing? Call us at <strong>(209) 323-4169</strong>.<br><strong>Health Star Academy Admissions Team</strong></p>
        `),
      };

    case "orientation":
      return {
        subject: `Health Star Academy — Mandatory Orientation: ${orientationFormatted}`,
        html: getEmailWrapper(`
          <h2 style="color:#1e1b2e;margin:0 0 16px;font-size:22px;">Hi ${esc(firstName)},</h2>
          <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">Your payment has been received and your enrollment is confirmed! Here are the details for your <strong>mandatory orientation</strong>.</p>
          <div style="background:linear-gradient(135deg,rgba(124,58,237,0.1),rgba(6,182,212,0.1));border:2px solid #7c3aed;border-radius:12px;padding:24px;margin:24px 0;text-align:center;">
            <p style="color:#7c3aed;margin:0 0 4px;font-size:14px;font-weight:600;text-transform:uppercase;letter-spacing:1px;">Orientation Date</p>
            <p style="color:#1e1b2e;margin:0;font-size:24px;font-weight:700;">${orientationFormatted}</p>
            <p style="color:#ef4444;margin:8px 0 0;font-size:14px;font-weight:600;">⚠️ Attendance is MANDATORY</p>
          </div>
          ${data.needs_entrance_exam ? '<div style="background-color:#fffbeb;border-left:4px solid #f59e0b;padding:16px 20px;border-radius:0 8px 8px 0;margin:20px 0;"><p style="color:#92400e;margin:0;font-size:14px;">📝 <strong>Entrance Exam:</strong> You will take the entrance exam during orientation. You must score 70% or above to continue in the program.</p></div>' : ""}
          <h3 style="color:#1e1b2e;margin:24px 0 12px;font-size:18px;">📋 Orientation Topics:</h3>
          <ul style="color:#4a4a5a;line-height:2;font-size:15px;padding-left:20px;">
            <li>Program expectations and outcomes</li>
            <li>Program structure and schedule</li>
            <li>Policies and procedures</li>
            <li>Distribution of Chromebook (provided for program use only) and materials</li>
            <li>Canvas LMS registration and setup</li>
          </ul>
          <h3 style="color:#1e1b2e;margin:24px 0 12px;font-size:18px;">📚 Before Orientation:</h3>
          <ol style="color:#4a4a5a;line-height:2;font-size:15px;padding-left:20px;">
            <li>Register for <strong>Canvas LMS</strong> (required for accessing course materials)</li>
            <li>Review the <strong>Student Handbook</strong></li>
            <li>Review the <strong>Orientation Package</strong></li>
          </ol>
          ${getButtonHtml("📖 Download Student Handbook", HANDBOOK_LINK)}
          ${getButtonHtml("📦 Download Orientation Package", ORIENTATION_PACKAGE_LINK, "#06b6d4")}
          <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">We're excited to meet you! 💜<br><strong>Health Star Academy Team</strong></p>
        `),
      };

    case "scrub_request":
      return {
        subject: "Health Star Academy — Scrub Size & Shipping Info Needed",
        html: getEmailWrapper(`
          <h2 style="color:#1e1b2e;margin:0 0 16px;font-size:22px;">Hi ${esc(firstName)},</h2>
          <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">We need your scrub uniform sizes and shipping information so we can have everything ready for your first day!</p>
          <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">Please reply to this email with:</p>
          <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:20px;margin:20px 0;">
            <p style="margin:0 0 8px;color:#1e1b2e;font-weight:600;">📏 Please provide:</p>
            <ul style="color:#4a4a5a;line-height:2;font-size:15px;margin:0;padding-left:20px;">
              <li><strong>Scrub Top Size:</strong> (XS, S, M, L, XL, 2XL, 3XL)</li>
              <li><strong>Scrub Bottom Size:</strong> (XS, S, M, L, XL, 2XL, 3XL)</li>
              <li><strong>Shipping Address:</strong> (Full street address, city, state, zip)</li>
            </ul>
          </div>
          <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">Please submit this information as soon as possible so your scrubs arrive before your first day.</p>
          <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">Thank you!<br><strong>Health Star Academy Team</strong></p>
        `),
      };

    case "admin_notification": {
      const isQualified = data.qualification_status !== undefined
        ? data.qualification_status === "qualified"
        : !/valid government id|social security|background check|proof of good health/i.test(data.qualification_notes || "");
      const statusColor = isQualified ? "#22c55e" : "#f59e0b";
      const statusLabel = isQualified ? "✅ QUALIFIED" : "⚠️ DISQUALIFIED";
      const conditionalNotes: string[] = [];
      if (data.needs_entrance_exam) conditionalNotes.push("Needs entrance exam (no GED/Diploma)");
      if (data.needs_parent_consent) conditionalNotes.push("Needs parental consent (under 18)");

      return {
        subject: `[Admin] CNA New Pre-Qualification: ${data.student_name} — ${isQualified ? "Qualified" : "Disqualified"}`,
        html: getEmailWrapper(`
          <h2 style="color:#1e1b2e;margin:0 0 16px;font-size:22px;">New Pre-Qualification Submission</h2>
          <div style="background-color:${isQualified ? '#f0fdf4' : '#fffbeb'};border-left:4px solid ${statusColor};padding:16px 20px;border-radius:0 8px 8px 0;margin:20px 0;">
            <p style="color:${isQualified ? '#166534' : '#92400e'};margin:0;font-size:18px;font-weight:700;">${statusLabel}</p>
          </div>
          <h3 style="color:#1e1b2e;margin:24px 0 12px;font-size:18px;">Student Details:</h3>
          <table style="width:100%;border-collapse:collapse;font-size:14px;color:#4a4a5a;">
            <tr><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;font-weight:600;width:40%;">Name</td><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${data.student_name}</td></tr>
            <tr><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;font-weight:600;">Email</td><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${data.student_email}</td></tr>
            <tr><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;font-weight:600;">Cohort Start</td><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${cohortFormatted || "N/A"}</td></tr>
            <tr><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;font-weight:600;">Qualification Status</td><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${isQualified ? "Qualified" : "Disqualified"}</td></tr>
            ${!isQualified && data.qualification_notes && data.qualification_notes !== "Fully qualified" ? `<tr><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;font-weight:600;">Reason</td><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${data.qualification_notes}</td></tr>` : ""}
            ${conditionalNotes.length > 0 ? `<tr><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;font-weight:600;">Additional Notes</td><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${conditionalNotes.join("<br/>")}</td></tr>` : ""}
          </table>
          <p style="color:#a0a0b0;margin:24px 0 0;font-size:12px;">This is an automated admin notification from the Health Star Academy enrollment system.</p>
        `),
      };
    }

    case "final_welcome":
      return {
        subject: `🎓 See You Soon! Your Cohort Starts ${cohortFormatted}`,
        html: getEmailWrapper(`
          <h2 style="color:#1e1b2e;margin:0 0 16px;font-size:22px;">Dear ${esc(firstName)},</h2>
          <p style="color:#4a4a5a;line-height:1.7;font-size:24px;text-align:center;margin:24px 0;">🎓 ✨ 💜</p>
          <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">This is it — your cohort begins <strong>${cohortFormatted}</strong>!</p>
          <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">We want you to know how proud we are of you for taking this step toward your healthcare career. You've completed every requirement, and you are <strong>ready</strong>.</p>
          <div style="background:linear-gradient(135deg,rgba(124,58,237,0.05),rgba(6,182,212,0.05));border:2px solid #7c3aed;border-radius:12px;padding:24px;margin:24px 0;text-align:center;">
            <p style="color:#7c3aed;margin:0;font-size:20px;font-weight:700;">We can't wait to see you on your first day! 🌟</p>
          </div>
          <h3 style="color:#1e1b2e;margin:24px 0 12px;font-size:18px;">✅ Quick Checklist:</h3>
          <ul style="color:#4a4a5a;line-height:2;font-size:15px;padding-left:20px;">
            <li>Canvas LMS account is set up</li>
            <li>Student Handbook reviewed and signed</li>
            <li>Scrubs and materials ready</li>
            <li>Chromebook charged and ready (remember, it's provided for program use only)</li>
          </ul>
          <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">If you have any last-minute questions, don't hesitate to call us at <strong>(209) 323-4169</strong>.</p>
          <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">With excitement and support,<br><strong>The Health Star Academy Family 💜</strong></p>
        `),
      };

    case "cohort_change": {
      const oldCohort = (data as unknown as { previous_cohort_date?: string }).previous_cohort_date;
      const oldFormatted = oldCohort ? formatDate(oldCohort) : "";
      const deadlineDate = data.cohort_date
        ? formatDeadlineLabel(resolveApplyByISO(data.cohort_date, data.cohort_deadline))
        : "";
      return {
        subject: `Important: Updated Cohort Dates — New Start ${cohortFormatted}`,
        html: getEmailWrapper(`
          <h2 style="color:#1e1b2e;margin:0 0 16px;font-size:22px;">Hi ${esc(firstName)},</h2>
          <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">Thanks for applying to Health Star Academy! We're reaching out because our cohort calendar has been <strong>restructured</strong> to build in instructor breaks and to fold in our upcoming Psych Tech program.</p>
          ${oldFormatted ? `<p style=\"color:#4a4a5a;line-height:1.7;font-size:15px;\">Your originally selected start date (<strong>${oldFormatted}</strong>) has moved.</p>` : ""}
          <div style="background-color:#f0fdf4;border-left:4px solid #22c55e;padding:16px 20px;border-radius:0 8px 8px 0;margin:20px 0;">
            <p style="color:#166534;margin:0 0 4px;font-size:14px;font-weight:600;">New Cohort Start Date:</p>
            <p style="color:#166534;margin:0 0 8px;font-size:18px;font-weight:700;">${cohortFormatted}</p>
            ${deadlineDate ? `<p style=\"color:#166534;margin:0;font-size:14px;\"><strong>Apply by:</strong> ${deadlineDate}</p>` : ""}
          </div>
          <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">Everything else stays the same — same 160-hour CDPH-approved program, same $2,499 all-inclusive tuition, same clinical sites in Stockton, Lodi, and Hayward.</p>
          <h3 style="color:#1e1b2e;margin:24px 0 12px;font-size:18px;">What to do next:</h3>
          <ol style="color:#4a4a5a;line-height:2;font-size:15px;padding-left:20px;">
            <li>Review the full updated cohort calendar below</li>
            <li>Confirm the new start date works for you (or pick a later one)</li>
            <li>Complete your enrollment application if you haven't yet</li>
          </ol>
          ${getButtonHtml("View Updated Cohort Dates", "https://healthstaracademy.org/programs/cohorts")}
          <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">Questions? Reply to this email or call <strong>(209) 323-4169</strong>. We're here to help you land the seat that fits your schedule.</p>
          <p style="color:#4a4a5a;line-height:1.7;font-size:15px;">With gratitude,<br><strong>Health Star Academy Admissions Team 💜</strong></p>
        `),
      };
    }

    default:
      return { subject: "Health Star Academy Update", html: getEmailWrapper(`<p>Update from Health Star Academy.</p>`) };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

    // Authentication: only allow calls with the service role key
    const authHeader = req.headers.get("authorization");
    if (!authHeader || authHeader !== `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

    if (!RESEND_API_KEY) {
      console.warn("RESEND_API_KEY not configured. Logging email instead of sending.");
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const raw = await req.json();
    const schema = z.object({ program: z.enum(["CNA", "HHA"]).optional(), email_type: z.string().min(1).max(60), student_email: z.string().email().max(255), student_name: z.string().min(1).max(201), student_id: z.string().uuid().nullish(), hha_sheet_row: z.array(z.string().max(1000)).length(30).optional() }).passthrough();
    const parsed = schema.safeParse(raw);
    if (!parsed.success) return new Response(JSON.stringify({ error: "Invalid email input" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const data = parsed.data as EmailRequest;
    if (data.student_id) {
      const { data: applicant } = await supabase.from("students").select("program").eq("id", data.student_id).maybeSingle();
      if (applicant?.program === "HHA") data.program = "HHA";
    }
    if ((data.program === "HHA" && !["hha_qualified", "hha_disqualified", "admin_notification"].includes(data.email_type)) || (data.program !== "HHA" && data.email_type.startsWith("hha_"))) {
      return new Response(JSON.stringify({ error: "Program email mismatch" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const email = generateEmail(data);

    let emailStatus = RESEND_API_KEY ? "sent" : "failed";
    let resendError: string | undefined;

    if (RESEND_API_KEY) {
      try {
        const resendResponse = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${RESEND_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: "Health Star Academy <info@healthstaracademy.org>",
            to: [data.student_email],
            reply_to: "healthstaracademy01@gmail.com",
            subject: email.subject,
            html: email.html,
          }),
        });

        if (!resendResponse.ok) {
          const errorData = await resendResponse.text();
          console.error(`Resend API error [${resendResponse.status}]: ${errorData}`);
          resendError = `[${resendResponse.status}] ${errorData}`.slice(0, 500);
          emailStatus = "failed";
        } else {
          const result = await resendResponse.json();
          console.log(`Email sent via Resend to ${data.student_email}, id: ${result.id}`);
          emailStatus = "sent";
        }
      } catch (sendError) {
        console.error("Error sending email via Resend:", sendError);
        emailStatus = "failed";
      }
    } else {
      console.log(`[EMAIL LOG] To: ${data.student_email} | Subject: ${email.subject} | Type: ${data.email_type}`);
    }

    // Log email to database (only if student_id is provided)
    if (data.student_id) {
      await supabase.from("enrollment_emails").insert({
        student_id: data.student_id,
        email_type: data.email_type,
        status: emailStatus,
        metadata: {
          subject: email.subject,
          recipient: data.student_email,
          student_name: data.student_name,
          ...(resendError ? { resend_error: resendError } : {}),
        },
      });
    }

    return new Response(
      JSON.stringify({ success: true, email_type: data.email_type, status: emailStatus, ...(resendError ? { resend_error: resendError } : {}) }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Email error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
