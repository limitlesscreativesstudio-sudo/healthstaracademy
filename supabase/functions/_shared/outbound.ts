// Imported first by every function on Health Star's own Supabase project (see supabase/own-backend/README.md).
// It wraps fetch so that:
//   1. Until `mode` in public.backend_settings is "live", no email, spreadsheet row or social post leaves the
//      system: emails go only to `test_email`, sheet rows and webhooks are held back.
//   2. AI calls written for Lovable's gateway go to the Cloudflare worker's /api/ai route instead.
// Anything unexpected (no settings, database unreachable) counts as "not live".

type Settings = { mode?: string; test_email?: string; ai_base?: string; ai_token?: string };

const realFetch = globalThis.fetch.bind(globalThis);
let cached: { at: number; value: Settings } | null = null;

async function settings(): Promise<Settings> {
  if (cached && Date.now() - cached.at < 30_000) return cached.value;
  let value: Settings = {};
  try {
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const res = await realFetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/backend_settings?select=key,value`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (res.ok) value = Object.fromEntries(((await res.json()) as { key: string; value: string }[]).map((r) => [r.key, r.value]));
    else console.error("[outbound] settings not readable", res.status);
  } catch (e) {
    console.error("[outbound] settings error", e instanceof Error ? e.message : String(e));
  }
  cached = { at: Date.now(), value };
  return value;
}

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const MODELS: [RegExp, string][] = [
  [/^openai\/gpt-image/, "@cf/black-forest-labs/flux-1-schnell"],
  [/^openai\//, "@cf/openai/gpt-oss-120b"],
  [/.*/, "@cf/meta/llama-3.3-70b-instruct-fp8-fast"],
];

globalThis.fetch = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
  const req = input instanceof Request ? input : null;
  const url = req ? req.url : String(input);
  const method = (init?.method ?? req?.method ?? "GET").toUpperCase();
  let host = "";
  try { host = new URL(url).host; } catch { return realFetch(input, init); }
  const bodyText = async () =>
    typeof init?.body === "string" ? init.body : init?.body != null ? await new Response(init.body).text() : req ? await req.clone().text() : "";

  if (host === "ai.gateway.lovable.dev") {
    const s = await settings();
    if (!s.ai_base || !s.ai_token) return reply({ error: "AI helper is not configured" }, 503);
    const body = JSON.parse((await bodyText()) || "{}");
    body.model = MODELS.find(([re]) => re.test(String(body.model ?? "")))![1];
    return realFetch(`${s.ai_base}${new URL(url).pathname}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${s.ai_token}` },
      body: JSON.stringify(body),
      signal: init?.signal ?? undefined,
    });
  }

  if (method === "GET") return realFetch(input, init);

  if (host === "api.resend.com") {
    const s = await settings();
    if (s.mode === "live") return realFetch(input, init);
    if (new URL(url).pathname !== "/emails" || !s.test_email) return reply({ message: "Email is held back in test mode" }, 403);
    const mail = JSON.parse((await bodyText()) || "{}");
    const wanted = [mail.to].flat().filter(Boolean).length;
    delete mail.cc; delete mail.bcc;
    mail.to = [s.test_email];
    mail.subject = `[TEST COPY] ${mail.subject ?? ""}`;
    console.log(`[outbound] test mode: email for ${wanted} recipient(s) sent to the test address only`);
    const headers = new Headers(init?.headers ?? req?.headers);
    headers.set("Content-Type", "application/json");
    return realFetch(url, { method: "POST", headers, body: JSON.stringify(mail) });
  }

  if (host === "sheets.googleapis.com") {
    const s = await settings();
    if (s.mode === "live") return realFetch(input, init);
    // Prove the key can open the sheet without writing a row to the live list.
    const id = new URL(url).pathname.split("/")[3];
    const check = await realFetch(`https://sheets.googleapis.com/v4/spreadsheets/${id}?fields=spreadsheetId`, { headers: init?.headers ?? req?.headers });
    if (!check.ok) return check;
    return reply({ test_mode: true, written: false });
  }

  const hooks = [Deno.env.get("FACEBOOK_WEBHOOK_URL"), Deno.env.get("GBP_WEBHOOK_URL")].filter(Boolean) as string[];
  if (hooks.some((h) => url.startsWith(h)) && (await settings()).mode !== "live") {
    return reply({ error: "Posting is held back in test mode" }, 403);
  }
  return realFetch(input, init);
};
