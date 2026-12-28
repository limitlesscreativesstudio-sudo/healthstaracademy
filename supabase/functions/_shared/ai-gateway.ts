import { createOpenAICompatible } from "npm:@ai-sdk/openai-compatible";

export function createLovableAiGatewayProvider(lovableApiKey: string) {
  return createOpenAICompatible({
    name: "lovable",
    baseURL: "https://ai.gateway.lovable.dev/v1",
    headers: {
      "Lovable-API-Key": lovableApiKey,
      "X-Lovable-AIG-SDK": "vercel-ai-sdk",
    },
  });
}

/**
 * Lovable's key on Lovable Cloud. On Health Star's own Supabase project there is no such key:
 * _shared/outbound.ts sends these calls to the Cloudflare worker, which holds its own token.
 */
export function aiKey(): string {
  return Deno.env.get("LOVABLE_API_KEY") ?? "cloudflare";
}

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
