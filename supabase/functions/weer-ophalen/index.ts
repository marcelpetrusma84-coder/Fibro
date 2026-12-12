// weer-ophalen (3 dec 2026, Marcel: "Maak de widget voor in de store voor het KNMI") - het weer van de
// KNMI-weerstations voor de weer-widget (weerwidget.js).
//
// In gewone woorden: de server vraagt het KNMI (EDR API) om de laatste metingen van alle weerstations in Nederland
// en geeft die als één klein lijstje terug. De telefoon kiest zelf het station dat het dichtst bij is: je locatie
// gaat dus nooit naar de server, ook niet naar het KNMI. Het lezen zelf staat in knmi.js.
//
// Waarom via de server?
//  - De sleutel van het KNMI is geheim (Supabase-geheim KNMI_SLEUTEL, gratis aan te vragen op
//    developer.dataplatform.knmi.nl). Zonder sleutel antwoordt de functie { ok: false, reden: 'geen sleutel' }.
//  - De huisregel van de app (connect-src) laat alleen de server van Stekky toe.
//  - Iedereen krijgt hetzelfde lijstje: de server bewaart het 10 minuten in zijn geheugen (zo vaak meet het KNMI
//    ook). Zo blijven we ver onder de grens van het KNMI (1000 vragen per uur per sleutel), hoeveel mensen er ook kijken.
//
// Veiligheid: alleen ingelogde, niet-geblokkeerde gebruikers; hoogstens 20 vragen per minuut per gebruiker; de vraag
// bevat niets (geen locatie, geen adres); er gaat alleen een lijstje getallen en namen terug.
//
// Hoe het KNMI gevraagd wordt: eerst in één keer voor heel Nederland (area); lukt dat niet, dan per station
// (locations/<id>, 10 tegelijk). Kent de collectie ww of n niet, dan zonder die twee. Lukt het KNMI even niet, dan
// gaat het laatste goede lijstje terug (tot 2 uur oud, met oud: true).
//
// 12 dec 2026 (Marcel: "een overzicht van de rest van de week"): elk station krijgt ook dagen mee, de verwachting voor
// vandaag, morgen en overmorgen uit het weermodel van het KNMI (HARMONIE-AROME). Die rekent de Action Weer-verwachting
// vier keer per dag uit (branch weer-data, verwachting.json, openbaar); de server haalt hem hoogstens elke 30 minuten
// op. Lukt dat niet, dan gaat het weer van nu gewoon zonder verwachting terug.
//
// 12 dec 2026 (Marcel: "ik wil de informatie van 1, 2, 3 toevoegen"): ook de weerwaarschuwingen (code geel, oranje,
// rood; elk station krijgt de waarschuwingen voor zijn plek), de zonkracht (voor heel Nederland, per dag) en de
// regenradar voor de komende 2 uur (per station 25 waarden in mm/u, om de 5 minuten). Alle drie van de Open Data API
// van het KNMI, met het geheim KNMI_OPENDATA_SLEUTEL (zonder dat geheim: alleen het weer van nu en de verwachting).
// Bewaard: waarschuwingen en radar 5 minuten, zonkracht een uur. Lukt iets niet, dan gaat de rest gewoon terug.
// Het radarbestand (HDF5, ~0,5 MB) leest h5wasm.
import { createClient } from "npm:@supabase/supabase-js@2";
import { privéIp } from "../_shared/netwerk.js";
import { COLLECTIE, NL_GEBIED, PARAMS, PARAMS_VAST, VERWACHTING_URL, leesLocaties, leesMetingen, leesRadar, leesVerwachting, leesWaarschuwingen, leesZonkracht, radarVoor, tijdvak, voegVerwachtingToe, waarschuwingenVoor } from "./knmi.js";

const BASIS = "https://api.dataplatform.knmi.nl/edr/v1/collections/" + COLLECTIE;
const VERS_MS = 10 * 60 * 1000;
const NOG_GOED_MS = 2 * 60 * 60 * 1000;
const LOCATIES_MS = 24 * 60 * 60 * 1000;
const PER_MINUUT = 20;
const TIJD_MS = 15000;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
function antwoord(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

const vragen = new Map<string, number[]>();
function teVeel(sleutel: string) {
  const nu = Date.now();
  const lijst = (vragen.get(sleutel) || []).filter((t) => nu - t < 60000);
  lijst.push(nu);
  vragen.set(sleutel, lijst);
  if (vragen.size > 5000) vragen.clear();
  return lijst.length > PER_MINUUT;
}

type Station = Record<string, unknown>;
let bewaard: { tijd: number; stations: Station[] } | null = null;
let locaties: { tijd: number; lijst: Map<string, unknown> } | null = null;
let bezig: Promise<Station[]> | null = null;
let manier: "gebied" | "per station" | null = null;
let params = PARAMS;
let verwachting: { tijd: number; v: ReturnType<typeof leesVerwachting> } | null = null;
const VERWACHTING_MS = 30 * 60 * 1000;

// Wijst de naam naar een adres in een eigen netwerk? Dan niet ophalen (dezelfde controle als rss-ophalen; het adres staat
// vast, maar zo kan ook een verkeerd ingestelde naam onze server nooit iets binnen Supabase laten opvragen).
async function naamVeilig(host: string) {
  const dns = (Deno as unknown as { resolveDns?: (h: string, t: string) => Promise<string[]> }).resolveDns;
  if (typeof dns !== "function") return true;
  let gevonden = 0;
  for (const soort of ["A", "AAAA"]) {
    try {
      for (const a of await dns(host, soort)) { gevonden++; if (privéIp(a)) return false; }
    } catch (_e) { /* geen adressen van deze soort */ }
  }
  return gevonden > 0;
}

async function haalVerwachting() {
  if (verwachting && Date.now() - verwachting.tijd < VERWACHTING_MS) return verwachting.v;
  try {
    if (!(await naamVeilig(new URL(VERWACHTING_URL).hostname))) throw new Error("adres");
    const r = await fetch(VERWACHTING_URL, { signal: AbortSignal.timeout(TIJD_MS), redirect: "manual" });   // een vast adres; nooit doorverwijzen
    if (r.ok) {
      const v = leesVerwachting(await r.json());
      if (v) { verwachting = { tijd: Date.now(), v }; return v; }
    } else { try { await r.body?.cancel(); } catch (_e) { /* */ } }
  } catch (_e) { /* geen verwachting: niet erg */ }
  if (verwachting) { verwachting.tijd = Date.now() - VERWACHTING_MS + 5 * 60 * 1000; return verwachting.v; }  // over 5 minuten opnieuw
  return null;
}
// ---- Open Data API: waarschuwingen, zonkracht, radar ----
const OPEN_DATA = "https://api.dataplatform.knmi.nl/open-data/v1/datasets/";
const MAX_BESTAND = 4 * 1024 * 1024;
// het nieuwste bestand van een dataset (met filter op de naam), of null
async function nieuwste(dataset: string, versie: string, past: (naam: string) => boolean = () => true) {
  const sleutel = Deno.env.get("KNMI_OPENDATA_SLEUTEL") || "";
  if (!sleutel) return null;                                   // zonder sleutel: geen waarschuwingen, zonkracht en radar
  const kop = { "Authorization": sleutel };
  const r = await fetch(OPEN_DATA + dataset + "/versions/" + versie + "/files?maxKeys=10&sorting=desc&orderBy=created", { headers: kop, signal: AbortSignal.timeout(TIJD_MS) });
  if (!r.ok) { try { await r.body?.cancel(); } catch (_e) { /* */ } return null; }
  const lijst = await r.json();
  const bestand = (Array.isArray(lijst?.files) ? lijst.files : []).find((f: { filename?: string }) => typeof f?.filename === "string" && past(f.filename));
  if (!bestand || !/^[\w.\-]+$/.test(bestand.filename)) return null;
  const u = await fetch(OPEN_DATA + dataset + "/versions/" + versie + "/files/" + bestand.filename + "/url", { headers: kop, signal: AbortSignal.timeout(TIJD_MS) });
  if (!u.ok) { try { await u.body?.cancel(); } catch (_e) { /* */ } return null; }
  const adres = String((await u.json())?.temporaryDownloadUrl || "");
  let host = "";
  try { const a = new URL(adres); if (a.protocol !== "https:") return null; host = a.hostname; } catch (_e) { return null; }
  if (!(await naamVeilig(host))) return null;
  const d = await fetch(adres, { signal: AbortSignal.timeout(TIJD_MS), redirect: "manual" });
  if (!d.ok) { try { await d.body?.cancel(); } catch (_e) { /* */ } return null; }
  const bytes = new Uint8Array(await d.arrayBuffer());
  return bytes.length && bytes.length <= MAX_BESTAND ? { naam: bestand.filename as string, bytes } : null;
}

type Bewaard<T> = { tijd: number; v: T } | null;
let waarschuwingen: Bewaard<ReturnType<typeof leesWaarschuwingen>> = null;
let zonkracht: Bewaard<ReturnType<typeof leesZonkracht>> = null;
let radar: Bewaard<Awaited<ReturnType<typeof leesRadar>> | null> = null;
async function bewaar<T>(oud: Bewaard<T>, ms: number, haal: () => Promise<T | null>, zet: (b: Bewaard<T>) => void): Promise<T | null> {
  if (oud && Date.now() - oud.tijd < ms) return oud.v;
  try {
    const v = await haal();
    if (v != null) { zet({ tijd: Date.now(), v }); return v; }
  } catch (_e) { /* niet erg: dan zonder */ }
  if (oud) { zet({ tijd: Date.now() - ms + 60 * 1000, v: oud.v }); return oud.v; }   // over een minuut opnieuw
  return null;
}
const haalWaarschuwingen = () => bewaar(waarschuwingen, 5 * 60 * 1000, async () => {
  const b = await nieuwste("KNMI-public-weather-warnings", "1.0", (n) => n.endsWith(".json"));
  return b ? leesWaarschuwingen(JSON.parse(new TextDecoder().decode(b.bytes))) : null;
}, (x) => { waarschuwingen = x; });
const haalZonkracht = () => bewaar(zonkracht, 60 * 60 * 1000, async () => {
  const b = await nieuwste("uv_index", "1.0", (n) => n.endsWith(".xml"));
  const z = b ? leesZonkracht(new TextDecoder().decode(b.bytes)) : [];
  return z.length ? z : null;
}, (x) => { zonkracht = x; });
const haalRadar = (stations: Station[]) => bewaar(radar, 5 * 60 * 1000, async () => {
  const b = await nieuwste("radar_forecast", "2.0", (n) => n.endsWith(".h5"));
  if (!b) return null;
  const h5wasm = (await import("npm:h5wasm@0.11.1")).default;
  return await leesRadar(h5wasm, b.bytes, stations as { id: string; lat: number; lon: number }[]);
}, (x) => { radar = x; });

async function metVerwachting(stations: Station[]) {
  const [v, w, r] = await Promise.all([haalVerwachting(), haalWaarschuwingen(), haalRadar(stations)]);
  let uit = voegVerwachtingToe(stations, v) as Station[];
  uit = waarschuwingenVoor(uit, w || []) as Station[];
  uit = radarVoor(uit, r) as Station[];
  return uit;
}

async function knmi(pad: string, sleutel: string) {
  const r = await fetch(BASIS + pad, {
    signal: AbortSignal.timeout(TIJD_MS),
    headers: { "Authorization": sleutel, "Accept": "application/json, application/prs.coverage+json" },
  });
  if (!r.ok) { try { await r.body?.cancel(); } catch (_e) { /* */ } return { status: r.status }; }
  return { status: r.status, data: await r.json() };
}

const vraagTijd = (p: string[]) => "datetime=" + encodeURIComponent(tijdvak()) + "&parameter-name=" + p.join(",");

// vraag met alle params; antwoordt het KNMI 400 (onbekende code), dan opnieuw met de vaste vijf
async function metParams(maakPad: (p: string) => string, sleutel: string) {
  let r = await knmi(maakPad(vraagTijd(params)), sleutel);
  if (r.status === 400 && params !== PARAMS_VAST) {
    const r2 = await knmi(maakPad(vraagTijd(PARAMS_VAST)), sleutel);
    if (r2.data) { params = PARAMS_VAST; r = r2; }
  }
  return r;
}

async function haalAlles(sleutel: string): Promise<Station[]> {
  if (!locaties || Date.now() - locaties.tijd > LOCATIES_MS) {
    const r = await knmi("/locations", sleutel);
    if (r.status === 401 || r.status === 403) throw new Error("sleutel");
    if (r.data) locaties = { tijd: Date.now(), lijst: leesLocaties(r.data) };
  }
  const lijst = locaties ? locaties.lijst : new Map();
  if (manier !== "per station") {
    const r = await metParams((q) => "/area?coords=" + encodeURIComponent(NL_GEBIED) + "&" + q, sleutel);
    if (r.status === 401 || r.status === 403) throw new Error("sleutel");
    const st = r.data ? leesMetingen(r.data, lijst) : [];
    if (st.length >= 5) { manier = "gebied"; return st; }
    if (!lijst.size) return st;
    manier = "per station";
  }
  const ids = [...lijst.keys()].slice(0, 80);
  const uit: Station[] = [];
  for (let i = 0; i < ids.length; i += 10) {
    const stukken = await Promise.all(ids.slice(i, i + 10).map((id) =>
      metParams((q) => "/locations/" + encodeURIComponent(id) + "?" + q, sleutel).catch(() => ({ status: 0 }))
    ));
    for (const r of stukken) if ("data" in r && r.data) uit.push(...leesMetingen(r.data, lijst));
  }
  if (!uit.length) manier = null;   // de volgende keer weer eerst in één keer proberen
  return uit;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return antwoord({ ok: false, reden: "alleen POST" }, 405);
  try {
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const pas = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
    let uid: string | null = null;
    if (pas) {
      const { data } = await supabase.auth.getUser(pas);
      uid = data && data.user ? data.user.id : null;
    }
    if (!uid) return antwoord({ ok: false, reden: "niet ingelogd" }, 401);
    const { data: profiel } = await supabase.from("profiles").select("geblokkeerd").eq("id", uid).maybeSingle();
    if (profiel && profiel.geblokkeerd) return antwoord({ ok: false, reden: "geblokkeerd" }, 403);
    if (teVeel(uid)) return antwoord({ ok: false, reden: "even wachten" }, 429);

    if (bewaard && Date.now() - bewaard.tijd < VERS_MS) return antwoord({ ok: true, tijd: bewaard.tijd, stations: await metVerwachting(bewaard.stations), zonkracht: await haalZonkracht(), bron: "KNMI" });
    const sleutel = Deno.env.get("KNMI_SLEUTEL") || "";
    if (!sleutel) return antwoord({ ok: false, reden: "geen sleutel" }, 503);
    try {
      bezig ||= haalAlles(sleutel).finally(() => { bezig = null; });
      const stations = await bezig;
      if (stations.length) {
        bewaard = { tijd: Date.now(), stations };
        return antwoord({ ok: true, tijd: bewaard.tijd, stations: await metVerwachting(stations), zonkracht: await haalZonkracht(), bron: "KNMI" });
      }
    } catch (e) {
      if ((e as Error).message === "sleutel") return antwoord({ ok: false, reden: "geen sleutel" }, 503);
    }
    if (bewaard && Date.now() - bewaard.tijd < NOG_GOED_MS) return antwoord({ ok: true, tijd: bewaard.tijd, stations: await metVerwachting(bewaard.stations), zonkracht: await haalZonkracht(), bron: "KNMI", oud: true });
    return antwoord({ ok: false, reden: "niet bereikbaar" }, 502);
  } catch (_e) {
    return antwoord({ ok: false, reden: "niet bereikbaar" }, 502);
  }
});
