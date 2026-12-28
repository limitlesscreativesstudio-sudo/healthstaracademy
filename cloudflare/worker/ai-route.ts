// OpenAI style AI endpoint for the Supabase functions (digest, mentor, advocate, scribe and the rest),
// answered by Cloudflare Workers AI so no Lovable key is needed. Only our own backend may call it:
// the bearer token is checked against the backend's check_backend_token function.

interface AiEnv {
  AI: Ai;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
}

const TEXT_MODELS = new Set(["@cf/meta/llama-3.3-70b-instruct-fp8-fast", "@cf/openai/gpt-oss-120b"]);
const DEFAULT_TEXT = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell";

let trusted: { token: string; until: number } | null = null;

async function allowed(req: Request, env: AiEnv): Promise<boolean> {
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (token.length < 32) return false;
  if (trusted && trusted.token === token && trusted.until > Date.now()) return true;
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/check_backend_token`, {
    method: "POST",
    headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${env.SUPABASE_ANON_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ t: token }),
  });
  const ok = res.ok && (await res.json()) === true;
  if (ok) trusted = { token, until: Date.now() + 5 * 60_000 };
  return ok;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function flat(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) return content.map((p: any) => (typeof p === "string" ? p : p?.text ?? "")).join("");
  return "";
}

/** The text in any Workers AI answer or stream piece. */
function textOf(out: any): string {
  if (!out) return "";
  if (typeof out.response === "string") return out.response;
  if (out.response && typeof out.response === "object") return JSON.stringify(out.response);
  const choice = out.choices?.[0];
  return String(choice?.delta?.content ?? choice?.message?.content ?? out.output_text ?? "");
}

export async function handleAi(req: Request, env: AiEnv, path: string): Promise<Response> {
  if (!(await allowed(req, env))) return json({ error: "Not allowed" }, 401);
  const body: any = await req.json();

  if (path === "/api/ai/v1/images/generations") {
    const out: any = await env.AI.run(IMAGE_MODEL as any, { prompt: String(body.prompt ?? "").slice(0, 2000), steps: 6 } as any);
    return out?.image ? json({ data: [{ b64_json: out.image }] }) : json({ error: "No image" }, 502);
  }
  if (path !== "/api/ai/v1/chat/completions") return json({ error: "Not found" }, 404);

  const model = TEXT_MODELS.has(body.model) ? body.model : DEFAULT_TEXT;
  const messages = (Array.isArray(body.messages) ? body.messages : [])
    .map((m: any) => ({ role: ["system", "assistant"].includes(m.role) ? m.role : "user", content: flat(m.content) }))
    .filter((m: any) => m.content);
  if (!messages.length) return json({ error: "messages required" }, 400);
  const input: any = { messages, max_tokens: Math.min(Number(body.max_tokens ?? body.max_completion_tokens) || 4096, 8192) };
  if (typeof body.temperature === "number") input.temperature = body.temperature;
  const id = `hsa-${crypto.randomUUID()}`;
  const created = Math.floor(Date.now() / 1000);

  if (!body.stream) {
    const out: any = await env.AI.run(model as any, input);
    return json({
      id, object: "chat.completion", created, model,
      choices: [{ index: 0, message: { role: "assistant", content: textOf(out) }, finish_reason: "stop" }],
      usage: out?.usage ?? { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
    });
  }

  const source = (await env.AI.run(model as any, { ...input, stream: true })) as unknown as ReadableStream<Uint8Array>;
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const piece = (delta: unknown, finish: string | null) =>
    enc.encode(`data: ${JSON.stringify({ id, object: "chat.completion.chunk", created, model, choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`);
  let buffer = "";
  const out = source.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    start(c) { c.enqueue(piece({ role: "assistant", content: "" }, null)); },
    transform(chunk, c) {
      buffer += dec.decode(chunk, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const data = line.trim().replace(/^data:\s*/, "");
        if (!data || data === "[DONE]" || !data.startsWith("{")) continue;
        try {
          const text = textOf(JSON.parse(data));
          if (text) c.enqueue(piece({ content: text }, null));
        } catch { /* not a whole message */ }
      }
    },
    flush(c) { c.enqueue(piece({}, "stop")); c.enqueue(enc.encode("data: [DONE]\n\n")); },
  }));
  return new Response(out, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" } });
}
