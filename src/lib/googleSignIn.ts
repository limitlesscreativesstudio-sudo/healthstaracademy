import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";

/** Lovable Cloud signs people in with Google through Lovable's own broker. */
const LOVABLE_BACKEND = "pguwdjjpeogrxldcrvof";

/**
 * Google sign in that works on both backends: Lovable's broker while the app uses Lovable Cloud,
 * and Supabase's own Google provider once it uses Health Star's Supabase project.
 */
export async function signInWithGoogle(opts: {
  redirect_uri: string;
  extraParams?: Record<string, string>;
}): Promise<{ redirected?: boolean; error?: Error | null }> {
  if (String(import.meta.env.VITE_SUPABASE_URL ?? "").includes(LOVABLE_BACKEND)) {
    return (await lovable.auth.signInWithOAuth("google", opts)) as { redirected?: boolean; error?: Error | null };
  }
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: opts.redirect_uri, queryParams: opts.extraParams },
  });
  return error ? { error } : { redirected: true };
}
