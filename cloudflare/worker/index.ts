// Health Star Academy public site on Cloudflare.
// Serves the website build, and runs the pieces that must not depend on Lovable credits:
// application intake with automatic retry, contact messages, cohort and blog backups,
// the chat bubble, and the weekly blog writer (Cloudflare Workers AI).
import { qualifyHha, type HhaAnswers } from "../../supabase/functions/_shared/hha";
import { cohortSchedule, ENROLLMENT_RESUMES_ISO } from "../../src/data/cohortSchedule";

interface Env {
  ASSETS: Fetcher;
  HSA: KVNamespace;
  AI: Ai;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  PORTAL_ORIGIN: string;
  LOVABLE_ORIGIN?: string;
  SITE_ORIGIN: string;
  ADMIN_KEY?: string;
}

const CHAT_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const WRITER_MODELS = ["@cf/openai/gpt-oss-120b", "@cf/meta/llama-3.3-70b-instruct-fp8-fast"];

/** Text from any Workers AI response shape (chat, completions or responses style). */
function aiText(out: any): string {
  if (!out) return "";
  if (typeof out === "string") return out;
  if (typeof out.response === "string") return out.response;
  if (typeof out.output_text === "string") return out.output_text;
  const choice = out.choices?.[0];
  if (choice?.message?.content) return String(choice.message.content);
  if (Array.isArray(out.output)) {
    return out.output
      .flatMap((o: any) => (Array.isArray(o.content) ? o.content : []))
      .filter((c: any) => c.type === "output_text" || c.type === "text")
      .map((c: any) => c.text)
      .join("");
  }
  return "";
}
const PHONE = "(209) 323 4169";

// ---------- helpers ----------

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") ?? "";
  const allowed = /^https:\/\/([a-z0-9-]+\.)*(healthstaracademy\.org|healthstar\.academy|lovable\.app|lovableproject\.com|workers\.dev)$/i.test(origin);
  return {
    "Access-Control-Allow-Origin": allowed ? origin : "https://healthstaracademy.org",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, x-client-info, apikey",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(req: Request, body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(req), ...extra },
  });
}

function noDashes(text: string): string {
  return text
    .replace(/\s*[—–]\s*/g, ", ")
    .replace(/ - /g, ", ")
    .replace(/,\s*,/g, ",");
}

async function timed(input: RequestInfo, init: RequestInit = {}, ms = 15000): Promise<Response> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    return await fetch(input, { ...init, signal: ctl.signal });
  } finally {
    clearTimeout(timer);
  }
}

function supabaseHeaders(env: Env): Record<string, string> {
  return {
    apikey: env.SUPABASE_ANON_KEY,
    Authorization: `Bearer ${env.SUPABASE_ANON_KEY}`,
    "Content-Type": "application/json",
  };
}

// ---------- applications ----------

type Qualification = {
  status: "qualified" | "disqualified";
  notes: string;
  needsExam: boolean;
  needsConsent: boolean;
};

// Same rules as supabase/functions/enrollment-webhook qualifyStudent.
function qualifyCna(d: Record<string, unknown>): Qualification {
  if (!d.has_valid_id) return { status: "disqualified", notes: "Missing valid government ID", needsExam: false, needsConsent: false };
  if (!d.has_ssn) return { status: "disqualified", notes: "Missing Social Security Card", needsExam: false, needsConsent: false };
  if (!d.can_pass_background) return { status: "disqualified", notes: "Cannot pass background check", needsExam: false, needsConsent: false };
  if (!d.has_health_proof) return { status: "disqualified", notes: "Missing proof of good health", needsExam: false, needsConsent: false };
  const notes: string[] = [];
  const needsExam = !d.has_diploma;
  const needsConsent = !d.is_over_18;
  if (needsExam) notes.push("Needs entrance exam (no diploma)");
  if (needsConsent) notes.push("Needs parent consent (under 18)");
  if (d.can_pay_fee === false) notes.push("Cannot pay the $175 enrollment fee up front, discuss payment options");
  return { status: "qualified", notes: notes.length ? notes.join("; ") : "Fully qualified", needsExam, needsConsent };
}

function localResult(payload: Record<string, unknown>) {
  const q = payload.program === "HHA" ? qualifyHha(payload as unknown as HhaAnswers) : qualifyCna(payload);
  return {
    success: true,
    queued: true,
    program: payload.program === "HHA" ? "HHA" : "CNA",
    email_sent: false,
    qualification_status: q.status,
    qualification_notes: q.notes,
    needs_exam: q.needsExam,
    needs_consent: q.needsConsent,
  };
}

async function deliverApplication(env: Env, payload: unknown): Promise<{ ok: boolean; data?: any; error?: string }> {
  try {
    const res = await timed(
      `${env.SUPABASE_URL}/functions/v1/enrollment-webhook`,
      { method: "POST", headers: supabaseHeaders(env), body: JSON.stringify(payload) },
      20000,
    );
    const text = await res.text();
    let data: any = null;
    try { data = JSON.parse(text); } catch { /* not json */ }
    if (!res.ok || !data) return { ok: false, error: `${res.status} ${text.slice(0, 200)}` };
    if (data.error) return { ok: false, error: String(data.error).slice(0, 200) };
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

async function handleEnroll(req: Request, env: Env): Promise<Response> {
  let payload: Record<string, unknown>;
  try { payload = await req.json(); } catch { return json(req, { error: "Invalid request" }, 400); }
  if (!payload || typeof payload !== "object" || !payload.email || !payload.first_name) {
    return json(req, { error: "Missing name or email" }, 400);
  }
  if (payload.event_type !== "pre_qualification") return json(req, { error: "Not allowed" }, 403);

  const receivedAt = new Date().toISOString();
  const key = `app/${receivedAt}-${crypto.randomUUID().slice(0, 8)}`;
  const record = { received_at: receivedAt, payload, status: "pending", attempts: 0 } as Record<string, unknown>;
  await env.HSA.put(key, JSON.stringify(record));

  const sent = await deliverApplication(env, payload);
  if (sent.ok) {
    record.status = "delivered";
    record.delivered_at = new Date().toISOString();
    record.attempts = 1;
    await env.HSA.put(key, JSON.stringify(record));
    return json(req, sent.data);
  }
  record.attempts = 1;
  record.last_error = sent.error;
  await env.HSA.put(key, JSON.stringify(record));
  await env.HSA.put(`pending/${key}`, "1");
  return json(req, localResult(payload));
}

async function retryPendingApplications(env: Env): Promise<void> {
  const list = await env.HSA.list({ prefix: "pending/" });
  for (const k of list.keys) {
    const appKey = k.name.slice("pending/".length);
    const raw = await env.HSA.get(appKey);
    if (!raw) { await env.HSA.delete(k.name); continue; }
    const record = JSON.parse(raw);
    const sent = await deliverApplication(env, record.payload);
    record.attempts = (record.attempts ?? 0) + 1;
    if (sent.ok) {
      record.status = "delivered";
      record.delivered_at = new Date().toISOString();
      delete record.last_error;
      await env.HSA.put(appKey, JSON.stringify(record));
      await env.HSA.delete(k.name);
    } else {
      record.last_error = sent.error;
      await env.HSA.put(appKey, JSON.stringify(record));
    }
  }
}

// ---------- contact messages ----------

async function handleContact(req: Request, env: Env): Promise<Response> {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json(req, { error: "Invalid request" }, 400); }
  const clean = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
  const msg = {
    name: clean(body.name, 120),
    email: clean(body.email, 200),
    phone: clean(body.phone, 40),
    interest: clean(body.interest, 60),
    message: clean(body.message, 4000),
    page: clean(body.page, 120),
    received_at: new Date().toISOString(),
  };
  if (!msg.name || (!msg.email && !msg.phone)) return json(req, { error: "Name and a way to reach you are required" }, 400);
  await env.HSA.put(`contact/${msg.received_at}-${crypto.randomUUID().slice(0, 6)}`, JSON.stringify(msg));
  return json(req, { ok: true });
}

// ---------- backups of database content ----------

async function refreshBackups(env: Env): Promise<void> {
  const base = `${env.SUPABASE_URL}/rest/v1`;
  const headers = supabaseHeaders(env);
  try {
    const res = await timed(
      `${base}/cohorts?select=id,name,start_date,status,capacity,program_type,enrollment_deadline,paid_in_full_link,payment_plan_link&order=start_date.asc`,
      { headers },
      12000,
    );
    if (res.ok) {
      const cohorts = ((await res.json()) as any[]).filter((c: any) => c?.status !== "archived");
      if (Array.isArray(cohorts) && cohorts.length) {
        await env.HSA.put("cache/cohorts", JSON.stringify({ updated_at: new Date().toISOString(), cohorts }));
      }
    }
  } catch { /* database paused; keep the last copy */ }
  try {
    const res = await timed(
      `${base}/blog_drafts?select=id,slug,title,tldr,meta_description,category,read_time,published_at,hero_image_url,hero_image_alt,target_city,target_keyword,body_markdown&status=eq.published&order=published_at.desc`,
      { headers },
      15000,
    );
    if (res.ok) {
      const posts = await res.json();
      if (Array.isArray(posts)) {
        for (const p of posts) await env.HSA.put(`dbpost/${p.slug}`, JSON.stringify(p));
        await env.HSA.put("cache/dbposts", JSON.stringify(posts.map((p: any) => p.slug)));
      }
    }
  } catch { /* keep the last copy */ }
}

type Post = {
  id: string; title: string; slug: string; meta_description: string | null; tldr: string | null;
  hero_image_url: string | null; hero_image_alt: string | null; category: string | null; read_time: string | null;
  body_markdown: string; published_at: string | null; target_city: string | null; target_keyword: string | null;
  status?: string;
};

// Near copies merged on Dec 29, 2026. The old addresses lead to the one post that was kept.
const MERGED: Record<string, string> = {
  "cna-classes-in-stockton-hybrid-training-guide-2": "cna-classes-in-stockton-hybrid-training-guide",
  "cna-classes-in-stockton-hybrid-training-guide-3": "cna-classes-in-stockton-hybrid-training-guide",
  "cna-state-exam-prep-stockton-22-skills-guide-2": "cna-state-exam-prep-stockton-22-skills-guide",
};

async function allPosts(env: Env): Promise<Post[]> {
  const out = new Map<string, Post>();
  const ownIndex: string[] = JSON.parse((await env.HSA.get("blog/index")) ?? "[]");
  for (const slug of ownIndex) {
    const raw = await env.HSA.get(`blog/${slug}`);
    if (raw) { const p = JSON.parse(raw) as Post; if (p.status === "published") out.set(p.slug, p); }
  }
  const dbIndex: string[] = JSON.parse((await env.HSA.get("cache/dbposts")) ?? "[]");
  for (const slug of dbIndex) {
    if (out.has(slug)) continue;
    const raw = await env.HSA.get(`dbpost/${slug}`);
    if (raw) out.set(slug, JSON.parse(raw));
  }
  for (const slug of Object.keys(MERGED)) out.delete(slug);
  return [...out.values()].sort((a, b) => new Date(b.published_at ?? 0).getTime() - new Date(a.published_at ?? 0).getTime());
}

// ---------- pre-rendered pages ----------
// The build writes one static HTML file per public page (scripts/prerender.mjs) so search engines and
// AI tools that skip JavaScript get real content. dist/index.html stays the empty app shell for the
// portal and admin. Blog posts kept in KV are written into that shell here.

const PUBLIC_SITE = "https://healthstaracademy.org";

/** A static asset by path, following the one redirect the asset handler may answer with. */
async function assetAt(req: Request, env: Env, pathname: string): Promise<Response> {
  const headers = new Headers(req.headers);
  const res = await env.ASSETS.fetch(new Request(new URL(pathname, req.url), { method: req.method, headers }));
  const location = res.headers.get("location");
  if (res.status >= 300 && res.status < 400 && location) {
    return env.ASSETS.fetch(new Request(new URL(location, req.url), { method: req.method, headers }));
  }
  return res;
}

let prerenderedPaths: Set<string> | null = null;
/** Paths with a pre-rendered file, or an empty set when the build could not make them. */
async function prerendered(req: Request, env: Env): Promise<Set<string>> {
  if (!prerenderedPaths) {
    let list: unknown = [];
    try {
      const res = await env.ASSETS.fetch(new Request(new URL("/_prerendered.json", req.url)));
      if (res.ok && (res.headers.get("content-type") ?? "").includes("json")) list = await res.json();
    } catch { /* serve the app as before */ }
    prerenderedPaths = new Set(Array.isArray(list) ? (list as string[]) : []);
  }
  return prerenderedPaths;
}

function inlineMarkdown(text: string): string {
  return esc(text)
    .replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/|mailto:|tel:|sms:)[^)\s]*)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

/** Markdown to simple HTML: headings, paragraphs, lists, quotes. The post title is the only H1. */
function markdownToHtml(markdown: string, title: string): string {
  const out: string[] = [];
  let paragraph: string[] = [];
  let list: { tag: "ul" | "ol"; items: string[] } | null = null;
  const flush = () => {
    if (paragraph.length) { out.push(`<p>${inlineMarkdown(paragraph.join(" "))}</p>`); paragraph = []; }
    if (list) { out.push(`<${list.tag}>${list.items.map((item) => `<li>${inlineMarkdown(item)}</li>`).join("")}</${list.tag}>`); list = null; }
  };
  for (const raw of markdown.replace(/\r/g, "").split("\n")) {
    const line = raw.trim();
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    const bullet = line.match(/^[-*+]\s+(.*)$/);
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    if (!line) { flush(); continue; }
    if (heading) {
      flush();
      const text = heading[2].replace(/\s+#+$/, "");
      if (heading[1].length === 1 && text.toLowerCase() === title.trim().toLowerCase()) continue;
      const level = Math.max(2, heading[1].length);
      out.push(`<h${level}>${inlineMarkdown(text)}</h${level}>`);
    } else if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) {
      flush();
      out.push("<hr>");
    } else if (bullet || numbered) {
      const tag = bullet ? "ul" : "ol";
      if (paragraph.length || (list && list.tag !== tag)) flush();
      list ??= { tag, items: [] };
      list.items.push((bullet ?? numbered)![1]);
    } else if (line.startsWith(">")) {
      flush();
      out.push(`<blockquote><p>${inlineMarkdown(line.replace(/^>\s?/, ""))}</p></blockquote>`);
    } else if (/^\|?[\s:|-]+\|?$/.test(line) && line.includes("-")) {
      continue; // table divider row
    } else {
      if (list) flush();
      paragraph.push(line.replace(/^\||\|$/g, "").replace(/\s*\|\s*/g, ", "));
    }
  }
  flush();
  return out.join("\n");
}

/** The app shell with a KV blog post's head tags and article text, so the post reads without JavaScript. */
async function blogPostPage(req: Request, env: Env, post: Post): Promise<Response | null> {
  const shellRes = await env.ASSETS.fetch(new Request(new URL("/", req.url)));
  if (!shellRes.ok) return null;
  const shell = await shellRes.text();
  if (!shell.includes('<div id="root"></div>')) return null;

  const canonical = `${PUBLIC_SITE}/blog/${post.slug}`;
  const title = `${post.title} | Health Star Academy`;
  const description = post.meta_description ?? post.tldr ?? "";
  const image = post.hero_image_url ? new URL(post.hero_image_url, PUBLIC_SITE).toString() : `${PUBLIC_SITE}/og-image.png`;
  const tag = (attr: string, name: string, content: string) => `<meta data-rh="true" ${attr}="${name}" content="${esc(content)}" />`;
  const script = (attrs: string, data: unknown) => `<script ${attrs}>${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
  const head = [
    `<title>${esc(title)}</title>`,
    tag("name", "description", description),
    `<link data-rh="true" rel="canonical" href="${canonical}" />`,
    tag("property", "og:type", "article"),
    tag("property", "og:url", canonical),
    tag("property", "og:title", title),
    tag("property", "og:description", description),
    tag("property", "og:image", image),
    tag("property", "og:site_name", "Health Star Academy"),
    tag("property", "og:locale", "en_US"),
    tag("name", "twitter:card", "summary_large_image"),
    tag("name", "twitter:title", title),
    tag("name", "twitter:description", description),
    tag("name", "twitter:image", image),
    ...(post.published_at ? [tag("property", "article:published_time", post.published_at)] : []),
    script('data-rh="true" type="application/ld+json"', {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description,
      image,
      ...(post.published_at ? { datePublished: post.published_at } : {}),
      author: { "@type": "Organization", name: "Health Star Academy" },
      publisher: { "@type": "Organization", name: "Health Star Academy", logo: { "@type": "ImageObject", url: `${PUBLIC_SITE}/favicon.png` } },
      mainEntityOfPage: canonical,
    }),
    // The app reads the post from here, so the article does not disappear behind a spinner while it starts.
    script('type="application/json" id="hsa-post"', post),
  ].join("\n    ");
  const article = `<main style="max-width:48rem;margin:0 auto;padding:9rem 1.25rem 3rem;line-height:1.7"><article><h1 style="font-size:2rem;line-height:1.25;font-weight:700">${esc(post.title)}</h1>${post.tldr ? `<p>${esc(post.tldr)}</p>` : ""}\n${markdownToHtml(post.body_markdown ?? "", post.title)}</article><p><a href="/programs">CNA program</a> <a href="/programs/cohorts">Start dates</a> <a href="/pre-qualification">Eligibility check</a> <a href="/blog">All articles</a></p></main>`;

  const html = shell
    .replace(/<title>[\s\S]*?<\/title>\s*/, "")
    .replace(/<meta data-rh="true"[^>]*>\s*/g, "")
    .replace("</head>", () => `    ${head}\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${article}</div>`);
  return new Response(req.method === "HEAD" ? null : html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });
}

/** Home page and KV blog posts with their words in the HTML; null hands the request to the static files. */
async function readablePage(req: Request, env: Env, path: string): Promise<Response | null> {
  const ready = await prerendered(req, env);
  if (path === "/") {
    if (!ready.has("/")) return null;
    const home = await assetAt(req, env, "/_home");
    return home.ok || home.status === 304 ? home : null;
  }
  const slug = path.match(/^\/blog\/([a-z0-9-]+)\/?$/)?.[1];
  if (!slug || ready.has(`/blog/${slug}`)) return null;
  try {
    const raw = (await env.HSA.get(`blog/${slug}`)) ?? (await env.HSA.get(`dbpost/${slug}`));
    const post = raw ? (JSON.parse(raw) as Post) : null;
    return post && (post.status ?? "published") === "published" ? await blogPostPage(req, env, post) : null;
  } catch {
    return null; // the app loads the post in the browser
  }
}

// ---------- chat bubble ----------

/** Next cohort across daytime and weekend (earliest start first), plus the next daytime option. */
async function conciergeFacts(env: Env): Promise<string> {
  const today = new Date().toISOString().slice(0, 10);
  type Row = { start: string; deadline: string; type: string; startLabel: string; deadlineLabel: string };
  const label = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
  let rows: Row[] = [];
  try {
    const cached = JSON.parse((await env.HSA.get("cache/cohorts")) ?? "null");
    rows = (cached?.cohorts ?? [])
      .filter((c: any) => c.status === "open" && c.start_date)
      .map((c: any) => {
        const start = String(c.start_date).slice(0, 10);
        const deadline = c.enrollment_deadline ? String(c.enrollment_deadline).slice(0, 10) : "";
        return { start, deadline, type: c.program_type === "weekend" ? "weekend" : "daytime", startLabel: label(start), deadlineLabel: deadline ? label(deadline) : "" };
      });
  } catch { /* ignore */ }
  if (!rows.length) {
    rows = cohortSchedule.map((x) => ({ start: x.startISO, deadline: x.deadlineISO, type: x.programType ?? "daytime", startLabel: x.startDate, deadlineLabel: label(x.deadlineISO) }));
  }
  const open = rows
    .filter((c) => c.start >= ENROLLMENT_RESUMES_ISO && c.start >= today && (!c.deadline || c.deadline >= today))
    .sort((a, b) => a.start.localeCompare(b.start));
  const first = open[0];
  if (!first) return "";
  const applyBy = (c: Row) => (c.deadlineLabel ? `, apply by ${c.deadlineLabel} at 11:59 PM` : "");
  let next = `Next cohort: ${first.type}, starts ${first.startLabel}${applyBy(first)}.`;
  if (first.type === "weekend") {
    const day = open.find((c) => c.type === "daytime");
    if (day) next += ` The next daytime cohort starts ${day.startLabel}${applyBy(day)}.`;
  }
  return next;
}

const CONCIERGE = `You are the Concierge for Health Star Academy, a CDPH approved hybrid CNA training program in California serving Stockton, Lodi, Hayward, Sacramento and the Bay Area.
Speak warmly, professionally and with compassion. Always use the exact name "Health Star Academy". Never use dash punctuation.

Facts you may share (do not invent anything else; if you do not know, say an admissions advisor can help and give the phone number):
- Hybrid program: 160 hours, 60 hours of online theory plus 100 hours of in person clinical training.
- Tuition: $2,499 total, or a weekly payment plan of 5 payments of $499.80. A $175 non refundable enrollment fee applies. Financing through Denefits (no credit check) and Self Help Credit Union.
- Tuition includes a Chromebook for program use, textbook and workbook, scrubs, blood pressure cuff and stethoscope, lab supplies, LiveScan background check and state exam preparation.
- Daytime track is 6 weeks. Two weekend cohorts run in 2027 (Saturdays and Sundays, 6 AM to 6 PM, 8 weekends): Saturday February 20 to Sunday April 11 (apply by February 8, 2027) and Saturday August 28 to Sunday October 17 (apply by August 16, 2027).
- Entrance exam (75% to pass) only if no high school diploma or GED. Parental consent if under 18.
- Bring the original physical government ID and Social Security card, plus proof of good health (physical exam and TB test or chest X ray). A LiveScan background check is required.
- A Home Health Aide (HHA) program is pending CDPH approval and planned for 2027; people can join the HHA priority list at /pre-qualification.
- Office: 5250 Claremont Avenue, Suite 127, Stockton, CA 95207. Calls ${PHONE}. Texts (916) 208 8097. Email info@healthstaracademy.org.
- Office hours are Monday to Friday, 9 AM to 2 PM. The office is closed through Sunday, January 3, 2027 (New Year's Day included) and reopens Monday, January 4, 2027.
Use "career support", never "job placement". Avoid the word "flexible".
When someone is ready to apply or asks about eligibility, point them to /pre-qualification. Cohort dates and deadlines are at /programs/cohorts.
Keep replies under 120 words unless asked for detail.`;

function uiChunk(obj: unknown): string {
  return `data: ${JSON.stringify(obj)}\n\n`;
}

async function handleConcierge(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  let body: any;
  try { body = await req.json(); } catch { return json(req, { error: "Invalid request" }, 400); }
  const ui = Array.isArray(body?.messages) ? body.messages.slice(-12) : [];
  const messages = ui
    .map((m: any) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: String((m.parts ?? []).map((p: any) => (p?.type === "text" ? p.text : "")).join("") || m.content || "").slice(0, 2000),
    }))
    .filter((m: any) => m.content);
  if (!messages.length) return json(req, { error: "messages required" }, 400);

  const next = await conciergeFacts(env);
  const system = next ? `${CONCIERGE}\n- ${next}` : CONCIERGE;

  const aiStream = (await env.AI.run(CHAT_MODEL as any, {
    messages: [{ role: "system", content: system }, ...messages],
    stream: true,
    max_tokens: 600,
    temperature: 0.3,
  } as any)) as ReadableStream<Uint8Array>;

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const messageId = crypto.randomUUID();
  let full = "";
  const out = new ReadableStream<Uint8Array>({
    async start(controller) {
      controller.enqueue(encoder.encode(uiChunk({ type: "start", messageId })));
      controller.enqueue(encoder.encode(uiChunk({ type: "start-step" })));
      controller.enqueue(encoder.encode(uiChunk({ type: "text-start", id: "t0" })));
      const reader = aiStream.getReader();
      let buffer = "";
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            const t = line.trim();
            if (!t.startsWith("data:")) continue;
            const data = t.slice(5).trim();
            if (!data || data === "[DONE]") continue;
            try {
              const j = JSON.parse(data);
              const piece = j.response ?? j.choices?.[0]?.delta?.content ?? "";
              if (piece) {
                const clean = piece.replace(/[—–]/g, ",");
                full += clean;
                controller.enqueue(encoder.encode(uiChunk({ type: "text-delta", id: "t0", delta: clean })));
              }
            } catch { /* partial line */ }
          }
        }
      } catch (e) {
        if (!full) {
          const fallback = `Sorry, I could not answer just now. Please call ${PHONE} or start at /pre-qualification.`;
          controller.enqueue(encoder.encode(uiChunk({ type: "text-delta", id: "t0", delta: fallback })));
        }
      }
      controller.enqueue(encoder.encode(uiChunk({ type: "text-end", id: "t0" })));
      controller.enqueue(encoder.encode(uiChunk({ type: "finish-step" })));
      controller.enqueue(encoder.encode(uiChunk({ type: "finish" })));
      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      controller.close();
      const session = String(body?.sessionToken ?? body?.id ?? "anon").slice(0, 64);
      const lastUser = messages.filter((m: any) => m.role === "user").pop()?.content ?? "";
      ctx.waitUntil(
        env.HSA.put(
          `chat/${new Date().toISOString()}-${session.slice(0, 8)}`,
          JSON.stringify({ session, question: lastUser, answer: full }),
          { expirationTtl: 60 * 60 * 24 * 90 },
        ),
      );
    },
  });
  return new Response(out, {
    headers: {
      ...corsHeaders(req),
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "x-vercel-ai-ui-message-stream": "v1",
    },
  });
}

// ---------- weekly blog writer ----------

const CITIES = ["stockton", "lodi", "hayward", "sacramento", "fremont", "oakland", "tracy", "manteca", "modesto"];
const ANGLES = [
  { keyword: "CNA classes in {city}", angle: "a beginner overview of hybrid CNA training for {city} residents" },
  { keyword: "fast CNA certification {city}", angle: "how a {city} student can complete CNA training in 6 weeks with the hybrid model" },
  { keyword: "CNA state exam prep {city}", angle: "how {city} students can prepare for the California CNA certification exam skills and written test" },
  { keyword: "CNA to RN pathway {city}", angle: "the career ladder from CNA toward LVN and RN for someone starting in {city}" },
  { keyword: "financing CNA training {city}", angle: "how {city} students can pay for training with the full payment, weekly plan, Denefits or Self Help Credit Union" },
  { keyword: "what does a CNA do {city}", angle: "the day to day responsibilities of a CNA in hospitals, skilled nursing and home health settings" },
  { keyword: "how to become a CNA in {city}", angle: "a step by step guide from application to state certification for {city} residents" },
  { keyword: "CNA vs medical assistant {city}", angle: "how to choose between a CNA and a medical assistant credential, focused on training time and patient care" },
  { keyword: "is CNA training worth it {city}", angle: "what a {city} student should weigh: cost, time, and where the credential can lead" },
  { keyword: "best CNA schools in {city}", angle: "how {city} students should evaluate a CNA school: CDPH approval, clinical training, what tuition includes, hidden fees" },
  { keyword: "CDPH approved CNA schools {city}", angle: "why CDPH approval matters and how to check a program before enrolling" },
  { keyword: "affordable CNA classes {city}", angle: "the true total cost of CNA training and what an all inclusive tuition covers" },
  { keyword: "CNA training documents {city}", angle: "the documents and health clearances a {city} applicant needs ready before applying" },
];
const HEROES = Array.from({ length: 10 }, (_, i) => `/blog-heroes/hero-${String(i + 1).padStart(2, "0")}.jpg`);

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function field(text: string, name: string): string {
  const m = text.match(new RegExp(`^${name}:\\s*(.+)$`, "mi"));
  return m ? m[1].trim().replace(/^"|"$/g, "") : "";
}

async function writeBlogPost(env: Env, opts: { publish?: boolean } = {}): Promise<Post | { error: string }> {
  const index: string[] = JSON.parse((await env.HSA.get("blog/index")) ?? "[]");
  const used = new Set<string>(JSON.parse((await env.HSA.get("blog/used")) ?? "[]"));
  let pick: { city: string; keyword: string; angle: string } | null = null;
  outer: for (const a of ANGLES) {
    for (const city of CITIES) {
      const keyword = a.keyword.replace("{city}", cap(city));
      if (!used.has(`${city}::${keyword}`)) { pick = { city, keyword, angle: a.angle.replace("{city}", cap(city)) }; break outer; }
    }
  }
  if (!pick) { used.clear(); pick = { city: "stockton", keyword: "CNA classes in Stockton", angle: ANGLES[0].angle.replace("{city}", "Stockton") }; }
  const cityTitle = cap(pick.city);
  const next = await conciergeFacts(env);

  const prompt = `Write one blog post for Health Star Academy, a CDPH approved hybrid CNA training program in California.
Target keyword: "${pick.keyword}". Angle: ${pick.angle}. Readers live in or near ${cityTitle}, California.
Voice: warm, professional, empowering, compassionate. Use "career support", never "job placement". Never use the word "flexible". Never use dash punctuation (no em dash, no en dash, no spaced hyphen).

STRICT FACT RULE: use only these facts about Health Star Academy and do not invent statistics, wages, pass rates, quotes, testimonials, rankings or dates:
- CDPH approved, BBB accredited, hybrid program of 160 hours: 60 hours online theory and 100 hours in person clinical training.
- Daytime track is 6 weeks. Two weekend cohorts run in 2027 (Saturdays and Sundays, 6 AM to 6 PM, 8 weekends): Saturday February 20 to Sunday April 11 (apply by February 8, 2027) and Saturday August 28 to Sunday October 17 (apply by August 16, 2027).
- Tuition $2,499 total, or 5 weekly payments of $499.80; $175 non refundable enrollment fee; financing through Denefits and Self Help Credit Union.
- Tuition includes a Chromebook for program use, textbook and workbook, scrubs, blood pressure cuff and stethoscope, lab supplies, LiveScan background check, and state exam preparation.
- Entrance exam with a 75% passing score only for applicants without a diploma or GED; parental consent for applicants under 18.
- Applicants bring the original physical government ID and Social Security card, and proof of good health (physical exam and TB test or chest X ray).
- Clinical training sites in Stockton, Lodi and Hayward. Office at 5250 Claremont Avenue, Suite 127, Stockton. Phone ${PHONE}.
${next ? `- ${next}` : ""}
General knowledge about the CNA role in California is fine when written as general information (for example "CNAs in California commonly..."), but give no salary figures or numbers that are not listed above.
Never describe for Health Star Academy: how the weeks are divided, which clinical units or facilities students rotate through, who supervises clinicals, what career support includes, instructor activities, employer partnerships, pass rates, class sizes, or anything else not in the fact list. Say only "career support" for career help.

Return exactly this format and nothing else:
TITLE: (a compelling headline of at most 60 characters that includes the keyword naturally)
META: (at most 155 characters, includes the keyword and a benefit)
TLDR: (two plain sentences)
CATEGORY: (one of: Stockton, Lodi, Hayward, Sacramento, Bay Area, Exam Prep, Career Guide, Financing)
READ_TIME: (for example 7 min read)
BODY:
(1300 to 1700 words of markdown, do not stop early: an intro paragraph, 5 to 7 sections with ## headings, bullet lists where useful, and a final ## Frequently Asked Questions section with 4 questions as ### headings. Include these internal links written as markdown links: [start your pre qualification](/pre-qualification), [upcoming cohorts](/programs/cohorts), and [CNA classes in ${cityTitle}](/cna-classes/${pick.city}). No H1 and no images.)`;

  const system = "You are a careful healthcare education copywriter. You follow formatting and fact rules exactly and always write the full requested length.";
  let text = "";
  const errors: string[] = [];
  for (const model of WRITER_MODELS) {
    try {
      const out: any = model.includes("gpt-oss")
        ? await env.AI.run(model as any, { instructions: system, input: prompt, reasoning: { effort: "low" } } as any)
        : await env.AI.run(model as any, {
            messages: [{ role: "system", content: system }, { role: "user", content: prompt }],
            max_tokens: 4000,
            temperature: 0.6,
          } as any);
      text = aiText(out);
      if (/^BODY:/mi.test(text) && text.length > 4000) break;
      errors.push(`${model}: short output (${text.length})`);
    } catch (e) {
      errors.push(`${model}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  if (!text) return { error: `writer failed: ${errors.join(" | ")}` };

  const title = noDashes(field(text, "TITLE")).slice(0, 90);
  const bodyIdx = text.search(/^BODY:\s*$/mi);
  let body = bodyIdx >= 0 ? text.slice(bodyIdx).replace(/^BODY:\s*/i, "").trim() : "";

  // Fact check pass: remove anything about Health Star Academy that is not in the fact list.
  if (body.length >= 4000) {
    const factList = prompt.slice(prompt.indexOf("STRICT FACT RULE"), prompt.indexOf("Return exactly this format"));
    const checkPrompt = `${factList}
Below is a blog post. Edit it so that every statement about Health Star Academy is directly supported by the fact list above. Delete or rewrite as general information any Health Star Academy claim that is not supported (for example how weeks are divided, clinical units, what career support includes, instructor activities, employer networks). Keep the structure, headings, links, length and warm voice. Do not add new claims. Do not use dash punctuation. Return only the corrected markdown, with no preface.

${body}`;
    try {
      const checked: any = await env.AI.run(WRITER_MODELS[0] as any, { instructions: "You are a meticulous fact checker and editor.", input: checkPrompt, reasoning: { effort: "medium" } } as any);
      const fixed = aiText(checked).trim();
      if (fixed.length > body.length * 0.7) body = fixed;
    } catch { /* keep the first draft */ }
  }
  body = noDashes(body.replace(/^#{2,4}\s*Introduction\s*\n+/i, ""))
    .replace(/\bflexibility\b/gi, "freedom")
    .replace(/\bflexible\b/gi, "convenient")
    .replace(/\bjob placement\b/gi, "career support");
  if (!title || body.length < 4000) return { error: `writer returned an incomplete post (${body.length} characters)` };

  let slug = slugify(title);
  for (let n = 2; (await env.HSA.get(`blog/${slug}`)) || (await env.HSA.get(`dbpost/${slug}`)); n++) slug = `${slugify(title)}-${n}`;
  const autoPublish = opts.publish ?? ((await env.HSA.get("config/auto_publish")) ?? "on") === "on";
  const now = new Date().toISOString();
  const post: Post = {
    id: crypto.randomUUID(),
    title,
    slug,
    meta_description: noDashes(field(text, "META")).slice(0, 160),
    tldr: noDashes(field(text, "TLDR")),
    category: field(text, "CATEGORY") || "Career Guide",
    read_time: field(text, "READ_TIME") || "7 min read",
    body_markdown: noDashes(body),
    hero_image_url: HEROES[index.length % HEROES.length],
    hero_image_alt: `Health Star Academy CNA students in hands on training`,
    published_at: autoPublish ? now : null,
    target_city: pick.city,
    target_keyword: pick.keyword,
    status: autoPublish ? "published" : "draft",
  };
  await env.HSA.put(`blog/${slug}`, JSON.stringify(post));
  await env.HSA.put("blog/index", JSON.stringify([slug, ...index]));
  used.add(`${pick.city}::${pick.keyword}`);
  await env.HSA.put("blog/used", JSON.stringify([...used]));
  return post;
}

// ---------- sitemap ----------

async function sitemap(req: Request, env: Env): Promise<Response> {
  const base = await env.ASSETS.fetch(new Request(new URL("/sitemap.xml", req.url)));
  let xml = await base.text();
  const posts = await allPosts(env);
  const known = new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
  const extra = posts
    .map((p) => ({ loc: `https://healthstaracademy.org/blog/${p.slug}`, mod: (p.published_at ?? "").slice(0, 10) }))
    .filter((u) => !known.has(u.loc))
    .map((u) => `  <url><loc>${u.loc}</loc>${u.mod ? `<lastmod>${u.mod}</lastmod>` : ""}<priority>0.6</priority></url>`)
    .join("\n");
  if (extra) xml = xml.replace("</urlset>", `${extra}\n</urlset>`);
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}


// ---------- private inbox for staff ----------

function esc(v: unknown): string {
  return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

async function inbox(req: Request, env: Env): Promise<Response> {
  const page = (body: string) =>
    new Response(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Health Star Inbox</title>
<style>body{font-family:system-ui,sans-serif;background:#f6f5fb;color:#1f1d2b;margin:0;padding:24px}main{max-width:900px;margin:0 auto}h1{color:#5b2a86}h2{margin-top:32px}.card{background:#fff;border-radius:12px;padding:16px 18px;margin:10px 0;box-shadow:0 1px 3px rgba(0,0,0,.08)}.muted{color:#6b6880;font-size:14px}.tag{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;background:#ece4f7;color:#5b2a86}.warn{background:#fdecc8;color:#7a4b00}input,button{font-size:16px;padding:10px 12px;border-radius:8px;border:1px solid #cfc8de}button{background:#5b2a86;color:#fff;border:0}</style></head><body><main>${body}</main></body></html>`,
      { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
  const form = `<h1>Health Star Academy inbox</h1><form method="post"><input type="password" name="key" placeholder="Inbox key" autocomplete="current-password"> <button>Open</button></form>`;
  if (req.method !== "POST") return page(form);
  const key = String((await req.formData()).get("key") ?? "");
  if (!env.ADMIN_KEY || key !== env.ADMIN_KEY) return page(`${form}<p class="muted">That key did not match.</p>`);

  const contacts = (await env.HSA.list({ prefix: "contact/" })).keys.map((k) => k.name).sort().reverse().slice(0, 100);
  const apps = (await env.HSA.list({ prefix: "app/" })).keys.map((k) => k.name).sort().reverse().slice(0, 100);
  let html = `<h1>Health Star Academy inbox</h1><p class="muted">Contact messages and applications received by the website. Newest first.</p><h2>Contact messages (${contacts.length})</h2>`;
  for (const k of contacts) {
    const m = JSON.parse((await env.HSA.get(k)) ?? "{}");
    html += `<div class="card"><b>${esc(m.name)}</b> <span class="tag">${esc(m.interest || "general")}</span><div class="muted">${esc(new Date(m.received_at).toLocaleString("en-US", { timeZone: "America/Los_Angeles" }))} · ${esc(m.email)} · ${esc(m.phone)}</div><p>${esc(m.message).replace(/\n/g, "<br>")}</p></div>`;
  }
  html += `<h2>Applications (${apps.length})</h2>`;
  for (const k of apps) {
    const a = JSON.parse((await env.HSA.get(k)) ?? "{}");
    const p = a.payload ?? {};
    const status = a.status === "delivered" ? `<span class="tag">in the enrollment system</span>` : `<span class="tag warn">waiting, will deliver automatically</span>`;
    html += `<div class="card"><b>${esc(p.first_name)} ${esc(p.last_name)}</b> ${status} <span class="tag">${esc(p.program || "CNA")}</span><div class="muted">${esc(new Date(a.received_at).toLocaleString("en-US", { timeZone: "America/Los_Angeles" }))} · ${esc(p.email)} · ${esc(p.phone)}${p.selected_cohort_date ? ` · cohort ${esc(p.selected_cohort_date)}` : ""}</div></div>`;
  }
  return page(html);
}

// ---------- portal sign in proxy ----------

async function proxyLovableAuth(req: Request, url: URL, env: Env): Promise<Response> {
  const upstream = new URL(env.LOVABLE_ORIGIN || "https://healthstaracademy-org.lovable.app");
  const target = new URL(url.pathname + url.search, upstream);
  const headers = new Headers(req.headers);
  headers.delete("host");
  headers.set("x-forwarded-host", url.host);
  const res = await fetch(target.toString(), {
    method: req.method,
    headers,
    body: req.method === "GET" || req.method === "HEAD" ? undefined : req.body,
    redirect: "manual",
  });
  const out = new Response(res.body, res);
  const loc = res.headers.get("location");
  if (loc) {
    const l = new URL(loc, target);
    if (l.host === upstream.host) out.headers.set("location", `${url.origin}${l.pathname}${l.search}${l.hash}`);
  }
  const cookies = res.headers.getSetCookie();
  if (cookies.length) {
    out.headers.delete("set-cookie");
    for (const c of cookies) out.headers.append("set-cookie", c.replace(/;\s*domain=[^;]*/i, ""));
  }
  return out;
}

// ---------- router ----------

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    const path = url.pathname;

    if (req.method === "OPTIONS" && path.startsWith("/api/")) return new Response(null, { status: 204, headers: corsHeaders(req) });

    if (/^\/(portal|admin|~oauth|\.lovable)(\/|$)/.test(path) && env.PORTAL_ORIGIN && new URL(env.PORTAL_ORIGIN).host !== url.host) {
      return Response.redirect(`${env.PORTAL_ORIGIN}${path}${url.search}`, 302);
    }

    // The LMS portal is served from this worker on its own host (portal.healthstaracademy.org).
    if (env.PORTAL_ORIGIN && new URL(env.PORTAL_ORIGIN).host === url.host) {
      // Lovable Cloud sign in (Continue with Google) is brokered by Lovable's hosting edge, so proxy it there.
      if (path.startsWith("/~oauth/")) return proxyLovableAuth(req, url, env);
      // The bare portal address opens the sign in page instead of bouncing to the public site.
      if (path === "/") return Response.redirect(`${url.origin}/portal/login${url.search}`, 302);
      // Keep the portal out of search engines; the public site is the indexed one.
      if (path === "/robots.txt") return new Response("User-agent: *\nDisallow: /\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }

    if (path === "/sitemap.xml") return sitemap(req, env);
    if (path === "/staff/inbox") return inbox(req, env);

    if (path.startsWith("/api/")) {
      try {
        if (path === "/api/enroll" && req.method === "POST") return await handleEnroll(req, env);
        if (path === "/api/contact" && req.method === "POST") return await handleContact(req, env);
        if (path === "/api/concierge" && req.method === "POST") return await handleConcierge(req, env, ctx);
        if (path === "/api/cohorts" && req.method === "GET") {
          const cached = JSON.parse((await env.HSA.get("cache/cohorts")) ?? '{"cohorts":[]}');
          return json(req, cached, 200, { "Cache-Control": "public, max-age=300" });
        }
        if (path === "/api/blog" && req.method === "GET") {
          const posts = (await allPosts(env)).map(({ body_markdown, ...rest }) => rest);
          return json(req, { posts }, 200, { "Cache-Control": "public, max-age=300" });
        }
        const one = path.match(/^\/api\/blog\/([a-z0-9-]+)$/);
        if (one && req.method === "GET") {
          const slug = MERGED[one[1]] ?? one[1];
          const raw = (await env.HSA.get(`blog/${slug}`)) ?? (await env.HSA.get(`dbpost/${slug}`));
          const post = raw ? JSON.parse(raw) : null;
          return json(req, { post: post && (post.status ?? "published") === "published" ? post : null });
        }
        if (path === "/api/health") return json(req, { ok: true, time: new Date().toISOString() });
        if (path.startsWith("/api/admin/")) {
          if (!env.ADMIN_KEY || req.headers.get("x-admin-key") !== env.ADMIN_KEY) return json(req, { error: "Not allowed" }, 403);
          if (path === "/api/admin/write-post") return json(req, await writeBlogPost(env, { publish: url.searchParams.get("publish") !== "0" }));
          if (path === "/api/admin/refresh") { await refreshBackups(env); await retryPendingApplications(env); return json(req, { ok: true }); }
        }
        return json(req, { error: "Not found" }, 404);
      } catch (e) {
        return json(req, { error: e instanceof Error ? e.message : String(e) }, 500);
      }
    }

    if (req.method === "GET" || req.method === "HEAD") {
      const merged = MERGED[path.match(/^\/blog\/([a-z0-9-]+)\/?$/)?.[1] ?? ""];
      if (merged) return Response.redirect(`${url.origin}/blog/${merged}${url.search}`, 301);
      const page = await readablePage(req, env, path);
      if (page) return page;
    }

    return env.ASSETS.fetch(req);
  },

  async scheduled(event: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    if (event.cron === "0 17 * * 2") {
      ctx.waitUntil(writeBlogPost(env));
      return;
    }
    ctx.waitUntil((async () => { await refreshBackups(env); await retryPendingApplications(env); })());
  },
};
