// Herstel met de herstelsleutel, ook wanneer het oude accountwachtwoord kwijt is.
// De herstelsleutel en private E2E-sleutel verlaten de browser nooit. De browser bewijst bezit van
// de herstelde ECDH-sleutel met een korte, ondertekende challenge; pas daarna wordt het nieuwe
// wachtwoord via de Supabase Admin API ingesteld.
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const te = new TextEncoder();
const antwoord = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
});

function b64url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function vanB64url(text: string) {
  const standaard = text.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(standaard + "=".repeat((4 - standaard.length % 4) % 4));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}
function naarB64(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}
function vanB64(text: string) {
  return Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
}
function schoonNaam(value: unknown) {
  return String(value ?? "").trim().replace(/@/g, "").slice(0, 40);
}
function veiligIlike(value: string) {
  return value.replace(/[\\%_]/g, (m) => "\\" + m);
}
function zelfdeBytes(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let verschil = 0;
  for (let i = 0; i < a.length; i++) verschil |= a[i] ^ b[i];
  return verschil === 0;
}

async function tekenToken(payload: Record<string, unknown>, geheim: string) {
  const inhoud = b64url(te.encode(JSON.stringify(payload)));
  const key = await crypto.subtle.importKey("raw", te.encode(geheim), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const handtekening = new Uint8Array(await crypto.subtle.sign("HMAC", key, te.encode(inhoud)));
  return inhoud + "." + b64url(handtekening);
}

async function leesToken(token: unknown, geheim: string) {
  if (typeof token !== "string" || token.length > 2000) return null;
  const delen = token.split(".");
  if (delen.length !== 2 || !delen[0] || !delen[1]) return null;
  let gekregen: Uint8Array;
  let inhoud: Record<string, unknown>;
  try {
    gekregen = vanB64url(delen[1]);
    inhoud = JSON.parse(new TextDecoder().decode(vanB64url(delen[0])));
  } catch { return null; }
  const key = await crypto.subtle.importKey("raw", te.encode(geheim), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const verwacht = new Uint8Array(await crypto.subtle.sign("HMAC", key, te.encode(delen[0])));
  const nu = Math.floor(Date.now() / 1000);
  if (!zelfdeBytes(gekregen, verwacht) || inhoud.v !== 1 || typeof inhoud.sub !== "string" ||
      typeof inhoud.nonce !== "string" || typeof inhoud.exp !== "number" || typeof inhoud.iat !== "number" ||
      inhoud.exp < nu || inhoud.iat > nu || inhoud.exp - inhoud.iat !== 90 || nu - inhoud.iat > 90) {
    return null;
  }
  return { payload: inhoud, challenge: token };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return antwoord({ ok: false, code: "method_not_allowed" }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) return antwoord({ ok: false, code: "service_unavailable" }, 503);
    const supabase = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const input = await req.json().catch(() => ({}));

    if (input.actie === "begin") {
      const naam = schoonNaam(input.gebruikersnaam);
      if (!naam || naam.length > 40 || /[^\p{L}\p{N}._ -]/u.test(naam)) {
        return antwoord({ ok: false, code: "recovery_unavailable" }, 400);
      }
      const { data: profielen, error: profielFout } = await supabase.from("profiles")
        .select("id, username, public_key").ilike("username", veiligIlike(naam)).limit(2);
      if (profielFout || !profielen || profielen.length !== 1) return antwoord({ ok: false, code: "recovery_unavailable" }, 400);
      const profiel = profielen[0];
      const { data: kluis, error: kluisFout } = await supabase.from("sleutel_kluis")
        .select("blob").eq("user_id", profiel.id).maybeSingle();
      if (kluisFout || !kluis?.blob || !profiel.public_key) return antwoord({ ok: false, code: "recovery_unavailable" }, 400);

      const nu = Math.floor(Date.now() / 1000);
      const nonce = new Uint8Array(24);
      crypto.getRandomValues(nonce);
      const proofToken = await tekenToken({ v: 1, sub: profiel.id, nonce: b64url(nonce), iat: nu, exp: nu + 90 }, serviceKey);
      return antwoord({ ok: true, publicKey: profiel.public_key, blob: kluis.blob, proofToken });
    }

    if (input.actie === "afronden") {
      const stap = await leesToken(input.proofToken, serviceKey);
      const nieuwWachtwoord = typeof input.nieuwWachtwoord === "string" ? input.nieuwWachtwoord : "";
      if (!stap || nieuwWachtwoord.length < 8 || nieuwWachtwoord.length > 128 ||
          typeof input.signature !== "string" || input.signature.length > 300) {
        return antwoord({ ok: false, code: "proof_invalid" }, 400);
      }

      const userId = String(stap.payload.sub);
      const { data: profiel, error: profielFout } = await supabase.from("profiles")
        .select("public_key").eq("id", userId).maybeSingle();
      if (profielFout || !profiel?.public_key) return antwoord({ ok: false, code: "proof_invalid" }, 400);
      let klopt = false;
      try {
        const pub = await crypto.subtle.importKey("spki", vanB64(profiel.public_key),
          { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
        klopt = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pub,
          vanB64(input.signature), te.encode(stap.challenge));
      } catch { klopt = false; }
      if (!klopt) return antwoord({ ok: false, code: "proof_invalid" }, 400);

      const { data: huidig, error: gebruikerFout } = await supabase.auth.admin.getUserById(userId);
      if (gebruikerFout || !huidig?.user) return antwoord({ ok: false, code: "recovery_unavailable" }, 400);
      const { error: updateFout } = await supabase.auth.admin.updateUserById(userId, {
        password: nieuwWachtwoord,
        user_metadata: { ...(huidig.user.user_metadata || {}), tijdelijk_wachtwoord: false },
      });
      if (updateFout) return antwoord({ ok: false, code: "password_update_failed" }, 400);
      return antwoord({ ok: true });
    }

    return antwoord({ ok: false, code: "invalid_action" }, 400);
  } catch (e) {
    console.error("[herstel-wachtwoord] fout", e);
    return antwoord({ ok: false, code: "service_unavailable" }, 500);
  }
});
