// apparaat-koppelen (30 dec 2026, Marcel): de 4 cijfers controleren en het andere apparaat een eigen inlogpas geven.
//
// In gewone woorden: het andere apparaat stuurt de 4 cijfers die op je telefoon staan. De database telt de pogingen
// (sql/apparaat-koppelen.sql, koppel_code: hoogstens 3, 1 minuut geldig, één keer). Klopt het, dan maakt deze functie een
// NIEUWE inlogpas voor je account, legt vast bij welk apparaat die hoort (dan kun je hem op je telefoon stoppen) en geeft
// hem aan het apparaat. De inlogpas van je telefoon komt hier nooit voorbij, en je wachtwoord is niet nodig.
// Deze functie werkt zonder inlog: het geheim van de aanvraag en de cijfers zijn de controle.
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
function antwoord(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Het nummer van de sessie uit een inlogpas die Supabase ons net zelf gaf
export function sessieNummer(pas: string): string | null {
  try {
    const d = pas.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const id = JSON.parse(atob(d.padEnd(Math.ceil(d.length / 4) * 4, "="))).session_id;
    return typeof id === "string" && UUID.test(id) ? id : null;
  } catch (_e) { return null; }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return antwoord({ uitslag: "fout" }, 405);
  try {
    let invoer: Record<string, unknown> = {};
    try { invoer = await req.json(); } catch (_e) { /* leeg */ }
    const { id, geheim, code } = invoer;
    if (typeof id !== "string" || !UUID.test(id) || typeof geheim !== "string" || !/^[0-9a-f]{64}$/.test(geheim) ||
      typeof code !== "string" || !/^\d{4}$/.test(code)) return antwoord({ uitslag: "ongeldig" }, 400);

    const geen = { auth: { persistSession: false, autoRefreshToken: false } };
    const beheer = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, geen);
    const { data: r, error } = await beheer.rpc("koppel_code", { p_id: id, p_geheim: geheim, p_code: code });
    if (error) throw error;
    if (r.uitslag !== "goed") return antwoord({ uitslag: r.uitslag, over: r.over });

    const { data: wie, error: wieFout } = await beheer.auth.admin.getUserById(r.user_id);
    if (wieFout || !wie?.user?.email) throw wieFout || new Error("geen account");
    // generateLink stuurt geen mail; het maakt alleen een eenmalig bewijs, dat we meteen zelf inwisselen
    const { data: link, error: linkFout } = await beheer.auth.admin.generateLink({ type: "magiclink", email: wie.user.email });
    if (linkFout) throw linkFout;
    const gewoon = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, geen);
    const { data: in_, error: inFout } = await gewoon.auth.verifyOtp({ token_hash: link.properties.hashed_token, type: "magiclink" });
    if (inFout || !in_?.session) throw inFout || new Error("geen sessie");

    // Eerst vastleggen, dan pas afgeven. Lukt dat niet, dan gaat deze sessie meteen weer dicht.
    const sessie = sessieNummer(in_.session.access_token);
    const { data: tot, error: vastFout } = await beheer.rpc("koppel_vastleggen", { p_id: id, p_sessie: sessie });
    if (vastFout || !sessie) {
      await gewoon.auth.signOut({ scope: "local" });
      throw vastFout || new Error("geen sessienummer");
    }
    return antwoord({
      uitslag: "goed", tot, telefoon: r.telefoon_publiek,
      pas: { access_token: in_.session.access_token, refresh_token: in_.session.refresh_token },
    });
  } catch (e) {
    console.error("[apparaat-koppelen] fout", (e as Error)?.message);
    return antwoord({ uitslag: "serverfout" }, 500);
  }
});
