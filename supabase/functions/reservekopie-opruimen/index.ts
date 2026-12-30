// reservekopie-opruimen (30 dec 2026, Marcel): reservekopieën weggooien die niemand meer nodig heeft.
//
// In gewone woorden: elke week vraagt deze functie aan de database welke kopieën weg mogen (reservekopie_oud in
// sql/reservekopie.sql: een jaar niet vernieuwd én een jaar Stekky niet geopend, of het account bestaat niet meer) en gooit
// die weg. Dat moet via de opslag zelf; de database alleen kan het bestand niet echt verwijderen.
// Hij luistert naar niets wat iemand meestuurt. Roept een vreemde hem aan, dan gebeurt er precies hetzelfde als elke week.
import { createClient } from "npm:@supabase/supabase-js@2";

function antwoord(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return antwoord({ ok: false }, 405);
  try {
    const beheer = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await beheer.rpc("reservekopie_oud");
    if (error) throw error;
    const namen = ((data || []) as { naam: string }[]).map((r) => r.naam);
    if (namen.length) {
      const weg = await beheer.storage.from("reservekopie").remove(namen);
      if (weg.error) throw weg.error;
    }
    console.log("[reservekopie-opruimen] weg:", namen.length);
    return antwoord({ ok: true });
  } catch (e) {
    console.error("[reservekopie-opruimen] fout", (e as Error)?.message);
    return antwoord({ ok: false }, 500);
  }
});
