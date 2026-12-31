// stuur-push - een pushmelding naar de telefoon(s) van een vriend (v148, 12 oktober 2026; nu v258)
//
// v148: de tekst komt nu van de server, in de taal van de ontvanger (profiles.taal, zie
// sql/taal.sql). Wat de app als title/body meestuurt (oudere versies doen dat nog), telt niet
// meer. Alleen een ingelogde gebruiker kan een melding sturen, en alleen naar een vriend
// (friendships, status accepted; blokkeren haalt de vriendschap weg). Een geblokkeerd account
// stuurt niets. Zo kan niemand meer met een zelfgekozen tekst meldingen naar een account sturen.
// type: 'bericht' (standaard) of 'buzz'. Het type gaat mee naar de service worker (trillen).
// v151 (15 oktober 2026): ook 'oproep', 'oproep-video' en 'gemist' (bellen). Een oproep opent het
// belscherm (bellen.html, inkomend: opnemen of weigeren) en leeft maar 45 s bij de pushdienst: staat
// de telefoon uit, dan komt er later geen 'belt je' meer binnen. 'gemist' vervangt hem (zelfde tag).
// v255 (2 nov 2026): type 'moderatie': na een melding (tabel rapporten) krijgen alle moderators een pushmelding
// "Nieuwe melding in Moderatie", zonder inhoud. Mag alleen als de afzender in de laatste 2 minuten zelf een melding deed.
// v256 (3 nov 2026): de melding bij een nieuw bericht of buzz komt nu van de SERVER: een trigger op messages
// (sql/push-vanaf-server.sql) roept deze functie aan met { message_id }. De app van de afzender doet dat ook nog (als
// reserve), maar elk bericht geeft hoogstens EEN melding: de tabel push_log (message_id als sleutel) is het slot.
// Zo komt de melding ook als de afzender Fibro meteen sluit of zijn internet net wegvalt. Zonder inlogpas: het bericht
// moet bestaan, minder dan 2 minuten oud zijn en nog geen melding hebben gehad; afzender en ontvanger komen uit het
// bericht zelf. Oude versies van de app (receiver_id + type, met inlogpas) gebruiken hetzelfde slot.
// v257 (3 nov 2026): meldingen voor spellen.
//  - 'spel': een uitnodiging ("Bram daagt je uit voor Draughts"). Via { message_id } van het uitnodigingsbericht
//    ('spelinvite:<spel>:<van>:<sessie>'); een tik opent de chat en het spel. Leeft 2 minuten (je vriend wacht).
//  - 'spel-gemist': de uitnodiger stopte met wachten en je kwam niet. Vervangt de uitnodiging (zelfde tag).
//  - 'spel-verlaten': je vriend ging weg uit jullie spel terwijl jij er even niet was.
//    Deze twee met inlogpas en { receiver_id, type, spel }; alleen als er de laatste uren echt een uitnodiging tussen
//    jullie was (gemist: van de afzender aan jou, het laatste half uur).
// v258 (3 nov 2026): makkelijker contact. Twee nieuwe meldingen, allebei alleen vanaf de server (triggers in
// sql/contact-push.sql), met alleen een id; alles komt uit de rij zelf en elke rij geeft hoogstens EEN melding (push_log).
//  - 'vriend-nieuw': { invite_id } "Sanne heeft je uitnodiging aangenomen! Zeg hoi". Naar wie de uitnodiging maakte,
//    zodra iemand hem gebruikt en jullie vrienden zijn. Een tik opent de chat met de nieuwe vriend.
//  - 'gastenboek': { gastenboek_id } "Tijn schreef in je gastenboek". Niet in je eigen gastenboek, en niet opnieuw als
//    dezelfde vriend de laatste 10 minuten al eerder schreef. Wat erin staat gaat niet mee.
//  - 'like': { like_id } "❤️ Tijn reageerde op je foto" (of nummer, video), ook alleen vanaf de server (trigger op
//    profiel_likes, sql/profiel-likes.sql). Dezelfde vriend bij dezelfde eigenaar hoogstens een melding per 10 minuten.
// v266 (5 nov 2026): 'online': { online_id } "🟢 Bram is nu online". Alleen vanaf de server (trigger op profiles in
// sql/pushmeldingen.sql, als iemand online komt na minstens 30 minuten weg), volgens slimme regels zodat het niet
// irritant wordt (kiesOnlineOntvangers).
// v266: zelf kiezen (☰ > Pushmeldingen): chat_instellingen.push_uit is wat de ontvanger uitzette (buzz, spel, vriend,
// gastenboek, like, online). Dan geen melding (PUSH_GROEP, staatUit). Berichten en bellen gaan altijd door.
// groepen (10 nov 2026): { groep_bericht_id } van de trigger op groep_berichten (sql/groep-extra.sql). Alle leden behalve
// de afzender krijgen "Nieuw bericht in een groep" (zoals bij de gewone chat zonder naam of inhoud); een tik opent de
// groep. Een 'stil' bericht (reactie, weggehaald) geeft niets. Elk bericht hoogstens een keer (push_log), en per groep
// vervangt een nieuwe melding de vorige (tag).
// vriendverzoek (18 nov 2026): { vriendverzoek_id } van de trigger op vriendverzoeken (sql/vriendverzoek-push.sql).
// "👋 Lotte wil vrienden worden" naar wie gevraagd wordt; een tik opent Vrienden (daar staat Ja / Nee). Alleen als het
// verzoek nog open en vers is, geen van beiden geblokkeerd is en er geen blokkade tussen hen is; hoogstens een keer per
// verzoek (push_log). Valt onder 'Vrienden' in ☰ > Pushmeldingen.
// groepspel (25 nov 2026): { groep_spel: { groep_id, spel, sessie } } met inlogpas. Iemand opent in de groepschat een
// kaartspel: de andere leden krijgen "🎲 Marcel wil Eenendertigen spelen in de groep". Alleen als de afzender lid is
// van die groep en niet geblokkeerd; niet naar wie hem persoonlijk blokkeerde of 'Spellen' uitzette. Dezelfde persoon in
// dezelfde groep hoogstens eens per 2 minuten (push_log). Een tik opent de groep (de uitnodiging komt dan bovenin).
// Leeft 10 minuten. Ook: spellen uit Stekky Studio die de server nog niet kent, heten "een spel" (zo komt een
// uitnodiging voor een nieuw spel uit de chat toch binnen).
// spelafspraken (2 dec 2026, Marcel): na een gemiste uitnodiging een tijd afspreken (sql/spel-afspraken.sql, spelafspraak.js).
//  - 'spel-gemist' zet nu ook een kaart in de chat ('spelgemist:<spel>:<van>', van de uitnodiger aan jou) met
//    👤 Invite en ⏰ Tijd instellen. Hoogstens een kaart per spel per half uur.
//  - { afspraak_id } (trigger op spel_afspraken): een nieuwe tijd -> 'spel-tijd' naar wie moet bevestigen
//    ("🕒 Bram wil Draughts spelen: vandaag om 20:00"); bevestigd -> 'spel-afgesproken' naar allebei.
//  - { afspraak_nu } (elke minuut, speltijd_meldingen): 'spel-nu' naar allebei ("🎮 Het is tijd voor Draughts met Bram!").
//    Alles komt uit de rij zelf; elke stap hoogstens een melding (push_log). Een tik opent de chat met de ander.
// 16 dec 2026 (Marcel): ook een beltijd na een gemiste oproep. Dat is een afspraak met als spel 'bellen' of 'videobellen';
//    dan heten de meldingen 'bel-tijd' ("🕒 Bram wil met je bellen: vandaag om 20:00"), 'bel-afgesproken' en 'bel-nu'.
import { createClient } from "npm:@supabase/supabase-js@2";
import { geblokkeerden, isGeblokkeerd } from "../_shared/blokkade.js";
import { PUSH_MS, binnenTijd, goedPushAdres, samen } from "../_shared/pushdienst.js";
import webpush from "npm:web-push@3.6.7"; // vaste versie: een nieuwere geeft geen 'default' (boot error 10 nov 2026)

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type Tekst = { title: string; body: string };
const TEKSTEN: Record<string, Record<string, Tekst>> = {
  groep: {
    nl: { title: "Stekky", body: "Nieuw bericht in een groep 👥" },
    en: { title: "Stekky", body: "New message in a group 👥" },
  },
  bericht: {
    nl: { title: "Stekky", body: "Je hebt een nieuw bericht 💬" },
    en: { title: "Stekky", body: "You have a new message 💬" },
  },
  buzz: {
    nl: { title: "⚡ Buzz!", body: "{naam} buzzt je!" },
    en: { title: "⚡ Buzz!", body: "{naam} is buzzing you!" },
  },
  oproep: {
    nl: { title: "Stekky", body: "📞 {naam} belt je" },
    en: { title: "Stekky", body: "📞 {naam} is calling you" },
  },
  "oproep-video": {
    nl: { title: "Stekky", body: "📹 {naam} belt je (video)" },
    en: { title: "Stekky", body: "📹 {naam} is video calling you" },
  },
  gemist: {
    nl: { title: "Stekky", body: "📵 Gemiste oproep van {naam}" },
    en: { title: "Stekky", body: "📵 Missed call from {naam}" },
  },
  spel: {
    nl: { title: "Stekky", body: "🎮 {naam} daagt je uit voor {spel}!" },
    en: { title: "Stekky", body: "🎮 {naam} challenges you to {spel}!" },
  },
  groepspel: {
    nl: { title: "Stekky", body: "🎲 {naam} wil {spel} spelen in de groep" },
    en: { title: "Stekky", body: "🎲 {naam} wants to play {spel} in the group" },
  },
  "spel-gemist": {
    nl: { title: "Stekky", body: "🎮 {naam} wilde {spel} met je spelen" },
    en: { title: "Stekky", body: "🎮 {naam} wanted to play {spel} with you" },
  },
  "spel-verlaten": {
    nl: { title: "Stekky", body: "🎮 {naam} heeft jullie spel {spel} verlaten" },
    en: { title: "Stekky", body: "🎮 {naam} left your game of {spel}" },
  },
  "spel-tijd": {
    nl: { title: "Stekky", body: "🕒 {naam} wil {spel} spelen: {tijd}. Kun je dan?" },
    en: { title: "Stekky", body: "🕒 {naam} wants to play {spel}: {tijd}. Can you make it?" },
  },
  "spel-afgesproken": {
    nl: { title: "Stekky", body: "📅 Afgesproken: {spel} met {naam}, {tijd}" },
    en: { title: "Stekky", body: "📅 It's a date: {spel} with {naam}, {tijd}" },
  },
  "spel-nu": {
    nl: { title: "Stekky", body: "🎮 Het is tijd voor {spel} met {naam}!" },
    en: { title: "Stekky", body: "🎮 Time for {spel} with {naam}!" },
  },
  // 16 dec 2026: een beltijd na een gemiste oproep ({spel} is hier "bellen" of "videobellen")
  "bel-tijd": {
    nl: { title: "Stekky", body: "🕒 {naam} wil met je {spel}: {tijd}. Kun je dan?" },
    en: { title: "Stekky", body: "🕒 {naam} wants to {spel} you: {tijd}. Can you make it?" },
  },
  "bel-afgesproken": {
    nl: { title: "Stekky", body: "📅 Afgesproken: {spel} met {naam}, {tijd}" },
    en: { title: "Stekky", body: "📅 It's a date: {spel} with {naam}, {tijd}" },
  },
  "bel-nu": {
    nl: { title: "Stekky", body: "📞 Het is tijd om {naam} te bellen!" },
    en: { title: "Stekky", body: "📞 Time to call {naam}!" },
  },
  "vriend-nieuw": {
    nl: { title: "Stekky", body: "🎉 {naam} heeft je uitnodiging aangenomen! Zeg hoi 👋" },
    en: { title: "Stekky", body: "🎉 {naam} accepted your invite! Say hi 👋" },
  },
  vriendverzoek: {
    nl: { title: "Stekky", body: "👋 {naam} wil vrienden worden" },
    en: { title: "Stekky", body: "👋 {naam} wants to be friends" },
  },
  gastenboek: {
    nl: { title: "Stekky", body: "📖 {naam} schreef in je gastenboek" },
    en: { title: "Stekky", body: "📖 {naam} wrote in your guestbook" },
  },
  like: {
    nl: { title: "Stekky", body: "{emoji} {naam} reageerde op je {wat}" },
    en: { title: "Stekky", body: "{emoji} {naam} reacted to your {wat}" },
  },
  online: {
    nl: { title: "Stekky", body: "🟢 {naam} is nu online" },
    en: { title: "Stekky", body: "🟢 {naam} is online now" },
  },
  moderatie: {
    nl: { title: "Stekky · Moderatie", body: "🚩 Er is een nieuwe melding. Kijk in Moderatie." },
    en: { title: "Stekky · Moderation", body: "🚩 There is a new report. Check Moderation." },
  },
};
const MELDING_BINNEN_MS = 2 * 60 * 1000
const BERICHT_VERS_MS = 2 * 60 * 1000 // een bericht krijgt alleen kort na het versturen een melding
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
// Hoe lang de pushdienst een melding bewaart als de telefoon even onbereikbaar is (seconden)
const LEVENSDUUR: Record<string, number> = { oproep: 45, "oproep-video": 45, gemist: 24 * 60 * 60, spel: 120, "spel-gemist": 24 * 60 * 60, "spel-verlaten": 60 * 60,
  "spel-tijd": 24 * 60 * 60, "spel-afgesproken": 24 * 60 * 60, "spel-nu": 15 * 60,
  "bel-tijd": 24 * 60 * 60, "bel-afgesproken": 24 * 60 * 60, "bel-nu": 15 * 60, // 16 dec 2026
  "vriend-nieuw": 3 * 24 * 60 * 60, gastenboek: 3 * 24 * 60 * 60, like: 24 * 60 * 60 };
const GASTENBOEK_RUST_MS = 10 * 60 * 1000; // v258: zelfde vriend, zelfde gastenboek: hoogstens een melding per 10 minuten
// v258: deze meldingen komen alleen van de server (met een id), nooit van een app met receiver_id + type
const ALLEEN_SERVER = new Set(["spel", "vriend-nieuw", "gastenboek", "like", "online", "groep", "vriendverzoek"]);
ALLEEN_SERVER.add("spel-tijd").add("spel-afgesproken").add("spel-nu"); // 2 dec 2026: spelafspraken
ALLEEN_SERVER.add("groepspel").add("moderatie"); // 31 dec 2026: groepspel kan alleen via groep_spel (met zijn eigen grens)
ALLEEN_SERVER.add("bel-tijd").add("bel-afgesproken").add("bel-nu"); // 16 dec 2026: beltijden
// 16 dec 2026: een beltijd is een afspraak met dit als spel (spelafspraak.js, BEL_SPELLEN)
const BEL_NAMEN: Record<string, { nl: string; en: string }> = {
  bellen: { nl: "bellen", en: "call" }, videobellen: { nl: "videobellen", en: "video call" },
};
const isBelAfspraak = (spel: unknown) => typeof spel === "string" && Object.hasOwn(BEL_NAMEN, spel);
// v258: likes onder een foto, nummer of video (zelfde lijst als in sql/profiel-likes.sql en profielreacties.js)
const LIKE_EMOJI = new Set(["❤️", "😂", "🔥", "😍", "😮", "👏"]);
const LIKE_WAT: Record<string, { nl: string; en: string }> = {
  foto: { nl: "foto", en: "photo" }, muziek: { nl: "nummer", en: "song" }, video: { nl: "video", en: "video" },
};
const LIKE_RUST_MS = 10 * 60 * 1000;
// v257: de spellen (zelfde namen als in de chat, SPEL_INFO)
const SPELNAMEN: Record<string, { nl: string; en: string }> = {
  botkaaseiren: { nl: "Tic-Tac-Toe", en: "Tic-Tac-Toe" }, vieroprij: { nl: "Four in a Row", en: "Four in a Row" },
  pesten: { nl: "Pesten", en: "Pesten" }, // 11 nov 2026: het eerste kaartspel
  toepen: { nl: "Toepen", en: "Toepen" }, // 11 nov 2026: kaartspellen uit de Store
  eenentwintigen: { nl: "Black Jack", en: "Black Jack" },
  koningsjacht: { nl: "Koningsjacht", en: "King Hunt" }, // 13 nov 2026
  schaken: { nl: "Schaken", en: "Chess" }, schakendrie: { nl: "Schaken met drie spelers", en: "Three-player chess" },
  dammen: { nl: "Draughts", en: "Draughts" }, pong: { nl: "Neo Paddle", en: "Neo Paddle" }, flappybird: { nl: "Flapper", en: "Flapper" },
  swarm: { nl: "The Swarm", en: "The Swarm" }, pacman: { nl: "Ghost Tag", en: "Ghost Tag" },
  endlessrunner: { nl: "Runner & Gunner", en: "Runner & Gunner" }, pinball: { nl: "Twin Snakes", en: "Twin Snakes" },
  breakout: { nl: "Block It", en: "Block It" }, shmup: { nl: "Neon Raiders", en: "Neon Raiders" },
  eenendertigen: { nl: "Eenendertigen", en: "Thirty-One" }, // 25 nov 2026: uit Stekky Studio
};
// 25 nov 2026: een spel uit Stekky Studio dat hier nog niet staat (alleen letters en cijfers): "een spel"
const STUDIO_ID = /^[a-z][a-z0-9]{1,39}$/;
const ONBEKEND_SPEL = { nl: "een spel", en: "a game" };
const spelBekend = (spel: unknown) => typeof spel === "string" && (Object.hasOwn(SPELNAMEN, spel) || STUDIO_ID.test(spel));
const spelNaam = (spel: string, taal: "nl" | "en") => (Object.hasOwn(SPELNAMEN, spel) ? SPELNAMEN[spel] : ONBEKEND_SPEL)[taal];
const GROEPSPEL_RUST_MS = 2 * 60 * 1000;
const SESSIE = /^[A-Za-z0-9_-]{1,64}$/;
const SPEL_RECENT_MS = 3 * 60 * 60 * 1000, GEMIST_RECENT_MS = 30 * 60 * 1000;
// 'spelinvite:<spel>:<van>:<sessie>' -> { spel, van, sessie } of null
function leesUitnodiging(inhoud: unknown) {
  if (typeof inhoud !== "string" || !inhoud.startsWith("spelinvite:")) return null;
  const [, spel, van, sessie] = inhoud.split(":");
  if (!spelBekend(spel) || !UUID.test(van || "") || !SESSIE.test(sessie || "")) return null;
  return { spel, van, sessie };
}
const IEMAND: Record<string, string> = { nl: "Iemand", en: "Someone" };

// spelafspraken (2 dec 2026): "vandaag om 20:00", "morgen om 19:30", "wo 9 dec om 20:00" (Nederlandse tijd)
function datumDelen(ms: number) {
  const d = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
  return d; // 2026-12-02
}
function speltijdTekst(iso: string, taal: "nl" | "en", nu = Date.now()): string {
  const ms = new Date(iso).getTime();
  if (!Number.isFinite(ms)) return "";
  const locale = taal === "en" ? "en-GB" : "nl-NL";
  const uur = new Intl.DateTimeFormat(locale, { timeZone: "Europe/Amsterdam", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(ms));
  const dag = datumDelen(ms), vandaag = datumDelen(nu), morgen = datumDelen(nu + 24 * 60 * 60 * 1000);
  const om = taal === "en" ? " at " : " om ";
  if (dag === vandaag) return (taal === "en" ? "today" : "vandaag") + om + uur;
  if (dag === morgen) return (taal === "en" ? "tomorrow" : "morgen") + om + uur;
  const datum = new Intl.DateTimeFormat(locale, { timeZone: "Europe/Amsterdam", weekday: "short", day: "numeric", month: "short" }).format(new Date(ms));
  return datum.replace(/\./g, "") + om + uur;
}
const AFSPRAAK_VERS_MS = 2 * 60 * 1000;   // een voorstel of bevestiging krijgt alleen kort erna een melding
const SPELTIJD_RUIM_MS = 15 * 60 * 1000;  // "het is tijd": tot een kwartier na de afgesproken tijd

// v266: welke meldingen kun je uitzetten (soort -> groep in chat_instellingen.push_uit). Niet: bericht en bellen.
const PUSH_GROEP: Record<string, string> = {
  buzz: "buzz", spel: "spel", groepspel: "spel", "spel-gemist": "spel", "spel-verlaten": "spel",
  "spel-tijd": "spel", "spel-afgesproken": "spel", "spel-nu": "spel", "vriend-nieuw": "vriend", vriendverzoek: "vriend",
  gastenboek: "gastenboek", like: "like", online: "online",
};
// Heeft de ontvanger deze soort uitgezet? Lukt het opzoeken niet (kolom bestaat nog niet), dan gewoon sturen.
async function staatUit(supabase: any, ontvanger: string, soort: string): Promise<boolean> {
  const groep = PUSH_GROEP[soort];
  if (!groep) return false;
  try {
    const { data, error } = await supabase.from("chat_instellingen").select("push_uit").eq("gebruiker_id", ontvanger).maybeSingle();
    if (error) { console.error("push_uit:", error.code || error); return false; }
    return Array.isArray(data && data.push_uit) && data.push_uit.includes(groep);
  } catch (e) { console.error("push_uit:", e); return false; }
}

// v266: de regels voor 'online', zodat zo'n melding niet irritant wordt. (Even weg en terug, korter dan 30 minuten,
// komt hier niet eens: dat houdt de trigger al tegen.)
const ONLINE_REGELS = {
  versMs: 2 * 60 * 1000,           // de vriend moet nu echt online zijn (laatste teken minder dan 2 minuten geleden)
  zelfOnlineMs: 5 * 60 * 1000,     // ben je zelf online (teken minder dan 5 minuten geleden), dan zie je het al in Fibro
  paarRustMs: 3 * 60 * 60 * 1000,  // dezelfde vriend hoogstens eens per 3 uur
  ontvangerRustMs: 20 * 60 * 1000, // hoogstens een online-melding per 20 minuten (wie dan ook)
  maxPerDag: 6,                    // en hoogstens 6 per 24 uur
  stilVan: 23, stilTot: 8,         // 's nachts (23:00 tot 8:00, Nederlandse tijd) niets
  levensduurS: 10 * 60,            // staat de telefoon uit, dan na 10 minuten niet meer bezorgen (dan klopt het niet meer)
};
function uurInNederland(nu: number): number {
  try {
    return Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Amsterdam", hour: "numeric", hourCycle: "h23" }).format(new Date(nu)));
  } catch (_e) { return new Date(nu).getUTCHours() + 1; }
}
// Wie krijgt een melding dat 'vriend' online kwam? kandidaten: vrienden (beide kanten 'accepted') die de schakelaar
// aan hebben, met hun profiel. log: verstuurde online-meldingen van de laatste 24 uur aan deze kandidaten.
// Geeft [{ id, taal }] terug, of [] (bijvoorbeeld 's nachts).
function kiesOnlineOntvangers(
  { nu, vriend, kandidaten, log }: {
    nu: number; vriend: string;
    kandidaten: { id: string; taal?: string; online_status?: boolean; laatst_gezien?: string | null; geblokkeerd?: boolean }[];
    log: { ontvanger: string; vriend: string; tijd: string }[];
  },
) {
  const R = ONLINE_REGELS;
  const uur = uurInNederland(nu);
  if (uur >= R.stilVan || uur < R.stilTot) return [];
  const uit: { id: string; taal?: string }[] = [];
  for (const k of kandidaten) {
    if (!k || k.id === vriend || k.geblokkeerd) continue;
    const gezien = k.laatst_gezien ? new Date(k.laatst_gezien).getTime() : 0;
    if (k.online_status && nu - gezien < R.zelfOnlineMs) continue; // zit zelf al in Fibro
    const mijn = log.filter((l) => l.ontvanger === k.id).map((l) => ({ ...l, t: new Date(l.tijd).getTime() }));
    if (mijn.some((l) => l.vriend === vriend && nu - l.t < R.paarRustMs)) continue;
    if (mijn.some((l) => nu - l.t < R.ontvangerRustMs)) continue;
    if (mijn.filter((l) => nu - l.t < 24 * 60 * 60 * 1000).length >= R.maxPerDag) continue;
    uit.push({ id: k.id, taal: k.taal });
  }
  return uit;
}

// v266: iemand kwam online (trigger op profiles). Alles komt uit de database zelf, niet uit de vraag.
async function meldOnline(supabase: any, vriend: string) {
  const nu = Date.now();
  const { data: p, error: fp } = await supabase.from("profiles")
    .select("id, username, online_status, laatst_gezien, toon_online, geblokkeerd").eq("id", vriend).maybeSingle();
  if (fp) throw fp;
  if (!p) return antwoord({ ok: false, reden: "onbekend account" }, 404);
  if (!p.online_status || p.toon_online === false || await isGeblokkeerd(supabase, vriend)) return antwoord({ ok: true, verstuurd: 0, reden: "niet online" });
  if (!p.laatst_gezien || nu - new Date(p.laatst_gezien).getTime() > ONLINE_REGELS.versMs) return antwoord({ ok: true, verstuurd: 0, reden: "te oud" });
  // Vrienden, van beide kanten bevestigd (blokkeren haalt de vriendschap weg)
  const { data: heen, error: f1 } = await supabase.from("friendships").select("friend_id").eq("user_id", vriend).eq("status", "accepted");
  if (f1) throw f1;
  const ids = [...new Set((heen || []).map((r: { friend_id: string }) => r.friend_id))].filter((id) => id !== vriend);
  if (!ids.length) return antwoord({ ok: true, verstuurd: 0, reden: "geen vrienden" });
  const { data: terug, error: f2 } = await supabase.from("friendships").select("user_id").in("user_id", ids).eq("friend_id", vriend).eq("status", "accepted");
  if (f2) throw f2;
  const wederzijds = new Set((terug || []).map((r: { user_id: string }) => r.user_id));
  // Wie heeft 'online' uitgezet? Standaard (geen rij) staat hij aan. (Bestaat de kolom nog niet, dan niemand.)
  const vrienden = ids.filter((id) => wederzijds.has(id));
  const { data: keuzes, error: f3 } = await supabase.from("chat_instellingen").select("gebruiker_id, push_uit").in("gebruiker_id", vrienden);
  if (f3) { console.error("chat_instellingen:", f3.code || f3); return antwoord({ ok: true, verstuurd: 0, reden: "geen schakelaar" }); }
  const uitIds = new Set((keuzes || []).filter((r: { push_uit?: string[] }) => Array.isArray(r.push_uit) && r.push_uit.includes("online"))
    .map((r: { gebruiker_id: string }) => r.gebruiker_id));
  const aanIds = vrienden.filter((id) => !uitIds.has(id));
  if (!aanIds.length) return antwoord({ ok: true, verstuurd: 0, reden: "niemand wil het" });
  let { data: kandidaten, error: f4 } = await supabase.from("profiles")
    .select("id, taal, online_status, laatst_gezien, geblokkeerd").in("id", aanIds);
  if (f4 && f4.code === "42703") ({ data: kandidaten, error: f4 } = await supabase.from("profiles").select("id, online_status, laatst_gezien, geblokkeerd").in("id", aanIds));
  if (f4) throw f4;
  const { data: log, error: f5 } = await supabase.from("online_meldingen").select("ontvanger, vriend, tijd")
    .in("ontvanger", aanIds).gte("tijd", new Date(nu - 24 * 60 * 60 * 1000).toISOString());
  if (f5) { console.error("online_meldingen:", f5.code || f5); return antwoord({ ok: true, verstuurd: 0, reden: "geen logboek" }); }
  const ontvangers = kiesOnlineOntvangers({ nu, vriend, kandidaten: kandidaten || [], log: log || [] });
  if (!ontvangers.length) return antwoord({ ok: true, verstuurd: 0, reden: "rustig houden" });

  webpush.setVapidDetails("mailto:fibro.contact@proton.me", Deno.env.get("VAPID_PUBLIC_KEY"), Deno.env.get("VAPID_PRIVATE_KEY"));
  let verstuurd = 0;
  for (const o of ontvangers) {
    // Eerst opschrijven, dan sturen: liever een melding te weinig dan twee keer dezelfde
    const { error: fl } = await supabase.from("online_meldingen").insert({ ontvanger: o.id, vriend });
    if (fl) { console.error("online_meldingen:", fl.code || fl); continue; }
    const taal = o.taal === "en" ? "en" : "nl";
    const naam = String(p.username || IEMAND[taal]).slice(0, 40);
    const payload = JSON.stringify({
      title: TEKSTEN.online[taal].title, body: TEKSTEN.online[taal].body.replace("{naam}", naam),
      url: "/Fibro/chat.html?vriend=" + encodeURIComponent(vriend), type: "online",
      tag: "online", // een nieuwe online-melding vervangt de vorige: nooit een rij op je scherm
    });
    const { data: subs } = await supabase.from("push_subscriptions").select("id, subscription").eq("user_id", o.id);
    verstuurd += await stuurTelefoons(supabase, subs, payload, { TTL: ONLINE_REGELS.levensduurS, urgency: "low" });
  }
  return antwoord({ ok: true, verstuurd, ontvangers: ontvangers.length });
}

function antwoord(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// Iets vapid instellen en een melding naar alle telefoons van een lijst accounts sturen
async function stuurNaar(supabase: any, ontvangers: { id: string; taal?: string }[], soort: string, url: string) {
  webpush.setVapidDetails("mailto:fibro.contact@proton.me", Deno.env.get("VAPID_PUBLIC_KEY"), Deno.env.get("VAPID_PRIVATE_KEY"));
  let verstuurd = 0;
  for (const o of ontvangers) {
    const taal = o.taal === "en" ? "en" : "nl";
    const payload = JSON.stringify({ ...TEKSTEN[soort][taal], url, type: soort, tag: soort });
    const { data: subs } = await supabase.from("push_subscriptions").select("id, subscription").eq("user_id", o.id);
    verstuurd += await stuurTelefoons(supabase, subs, payload, { TTL: 24 * 60 * 60 });
  }
  return verstuurd;
}

// 31 dec 2026: een melding naar de telefoons van één persoon, allemaal tegelijk en elk hoogstens 8 seconden. Eerst ging het
// na elkaar zonder tijdslimiet: één adres dat nooit antwoordt, hield de meldingen voor een hele groep tegen. Een adres dat
// niet van een pushdienst is, slaan we over. Weg (404/410): opruimen. Geeft terug hoeveel er gelukt zijn.
async function stuurTelefoons(supabase: any, subs: any[] | null, payload: string, opties?: Record<string, unknown>): Promise<number> {
  const gelukt = await samen((subs || []).slice(0, 20), 10, async (rij: any) => {
    if (!goedPushAdres(rij?.subscription?.endpoint)) { console.error("Push fout: geen pushdienst"); return false; }
    try {
      await binnenTijd(webpush.sendNotification(rij.subscription, payload, { ...(opties || {}), timeout: PUSH_MS }), PUSH_MS + 500);
      return true;
    } catch (e: any) {
      console.error("Push fout:", e && e.statusCode ? e.statusCode : e);
      if (e && (e.statusCode === 404 || e.statusCode === 410)) await supabase.from("push_subscriptions").delete().eq("id", rij.id);
      return false;
    }
  });
  return gelukt.filter(Boolean).length;
}

// 31 dec 2026: een grens op meldingen die de app zelf vraagt (bellen, gemist, spel verlaten): hoogstens 'aantal' per 10
// minuten van deze afzender aan deze vriend. Elke melding pakt een plekje in push_log; zijn ze op, dan even niet.
const GRENS_MS = 10 * 60 * 1000;
const GRENZEN: Record<string, number> = { oproep: 10, "oproep-video": 10, gemist: 10, "spel-gemist": 5, "spel-verlaten": 5 };
async function magNog(supabase: any, soort: string, van: string, naar: string): Promise<boolean> {
  const aantal = GRENZEN[soort];
  if (!aantal) return true;
  const groep = soort === "oproep-video" ? "oproep" : soort, blok = Math.floor(Date.now() / GRENS_MS);
  for (let i = 0; i < aantal; i++) {
    if (await pakSlot(supabase, await slotId("grens:" + groep + ":" + van + ":" + naar + ":" + blok + ":" + i))) return true;
  }
  return false;
}

// v256: welke melding hoort bij de inhoud van een bericht (de inhoud zelf is versleuteld: alleen het begin telt)
function soortVanBericht(inhoud: unknown): string | null {
  if (inhoud === "buzz:") return "buzz";
  if (leesUitnodiging(inhoud)) return "spel"; // v257
  if (typeof inhoud === "string" && inhoud.startsWith("e2e:")) return "bericht";
  return null; // speluitnodiging, belregel, ... : daar hoort geen berichtmelding bij
}

async function chatMeldingData(supabase: any, ontvanger: string, taal: "nl" | "en", berichtId?: string) {
  if (!berichtId || !UUID.test(berichtId)) return { ontvanger, taal };
  // De oude melding blijft werken als de teller nog niet op de server staat.
  let chatTeller: { aantal: number; gemeten: number } | undefined;
  try {
    const { data, error } = await supabase.rpc("chat_melding_teller_voor", { p_gebruiker: ontvanger });
    if (!error && Number.isSafeInteger(data?.aantal) && data.aantal >= 0 && data.aantal <= 2147483647 &&
      Number.isSafeInteger(data.gemeten) && data.gemeten > 0) {
      chatTeller = { aantal: data.aantal, gemeten: data.gemeten };
    }
  } catch (_) { /* de melding heeft geen teller nodig om te kunnen worden afgeleverd */ }
  return { ontvanger, taal, berichtId, chatTeller };
}

// v256: het slot. true = deze functie mag de melding voor dit bericht sturen (en niemand anders meer).
async function pakSlot(supabase: any, messageId: string): Promise<boolean> {
  let error;
  try { ({ error } = await supabase.from("push_log").insert({ message_id: messageId })); } catch (e) { error = e as any; }
  if (!error) return true;
  if (error.code === "23505") return false; // al verstuurd
  // Iets anders mis met het slot (bijvoorbeeld de tabel bestaat nog niet): liever een melding te veel dan geen
  console.error("push_log:", error.code || error);
  return true;
}

// v255: een nieuwe melding: alle moderators een seintje (niet de melder zelf), zonder te zeggen wat of over wie
async function meldModerators(supabase: any, afzender: string) {
  const sinds = new Date(Date.now() - MELDING_BINNEN_MS).toISOString();
  const { data: recent, error: f1 } = await supabase.from("rapporten").select("id").eq("melder_id", afzender).gte("created_at", sinds).limit(1);
  if (f1) throw f1;
  if (!recent || recent.length === 0) return antwoord({ ok: false, reden: "geen melding" }, 403);
  let { data: mods, error: f2 } = await supabase.from("profiles").select("id, taal").eq("is_moderator", true);
  if (f2 && f2.code === "42703") ({ data: mods, error: f2 } = await supabase.from("profiles").select("id").eq("is_moderator", true));
  if (f2) throw f2;
  const ontvangers = (mods || []).filter((m: { id: string }) => m.id !== afzender);
  const verstuurd = await stuurNaar(supabase, ontvangers, "moderatie", "/Fibro/moderatie.html");
  return antwoord({ ok: true, verstuurd });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const invoer = await req.json();
    const { type } = invoer;
    const { receiver_id } = invoer;

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL"),
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),
    );

    // v256: melding bij een bericht (van de trigger of van de app): alles komt uit het bericht zelf
    if (invoer.message_id) {
      const id = String(invoer.message_id);
      if (!UUID.test(id)) return antwoord({ ok: false, reden: "ongeldig bericht" }, 400);
      const { data: b, error: fb } = await supabase.from("messages")
        .select("id, sender_id, receiver_id, content, created_at").eq("id", id).maybeSingle();
      if (fb) throw fb;
      if (!b) return antwoord({ ok: false, reden: "geen bericht" }, 404);
      if (Date.now() - new Date(b.created_at).getTime() > BERICHT_VERS_MS) return antwoord({ ok: false, reden: "te oud" });
      const soort = soortVanBericht(b.content);
      if (!soort) return antwoord({ ok: false, reden: "geen melding nodig" });
      if (!(await pakSlot(supabase, b.id))) return antwoord({ ok: true, verstuurd: 0, reden: "al verstuurd" });
      const uitn = soort === "spel" ? leesUitnodiging(b.content) : null;
      if (uitn && uitn.van !== b.sender_id) return antwoord({ ok: false, reden: "ongeldige uitnodiging" }, 400);
      return await stuurVriendMelding(supabase, b.sender_id, b.receiver_id, soort, uitn, null, b.id);
    }

    // groepen: een nieuw bericht in een groep (trigger op groep_berichten)
    if (invoer.groep_bericht_id) {
      const id = String(invoer.groep_bericht_id);
      if (!UUID.test(id)) return antwoord({ ok: false, reden: "ongeldig bericht" }, 400);
      const { data: b, error: fb } = await supabase.from("groep_berichten")
        .select("id, groep_id, sender_id, stil, created_at").eq("id", id).maybeSingle();
      if (fb) throw fb;
      if (!b) return antwoord({ ok: false, reden: "geen bericht" }, 404);
      if (b.stil) return antwoord({ ok: false, reden: "geen melding nodig" });
      if (Date.now() - new Date(b.created_at).getTime() > BERICHT_VERS_MS) return antwoord({ ok: false, reden: "te oud" });
      if (await isGeblokkeerd(supabase, b.sender_id)) return antwoord({ ok: false, reden: "geblokkeerd" }, 403);
      if (!(await pakSlot(supabase, b.id))) return antwoord({ ok: true, verstuurd: 0, reden: "al verstuurd" });
      const { data: leden, error: fl } = await supabase.from("groep_leden").select("user_id").eq("groep_id", b.groep_id);
      if (fl) throw fl;
      let ids = (leden || []).map((l: any) => l.user_id).filter((u: string) => u !== b.sender_id);
      // 17 nov 2026: wie de afzender persoonlijk blokkeerde, krijgt van zijn groepsberichten geen melding
      if (ids.length) {
        const { data: blokkers } = await supabase.from("mijn_blokkades").select("blokkeerder_id")
          .eq("geblokkeerde_id", b.sender_id).in("blokkeerder_id", ids);
        const weg = new Set((blokkers || []).map((r: any) => r.blokkeerder_id));
        ids = ids.filter((u: string) => !weg.has(u));
      }
      if (!ids.length) return antwoord({ ok: true });
      const { data: profielen } = await supabase.from("profiles").select("id, taal").in("id", ids);
      webpush.setVapidDetails("mailto:fibro.contact@proton.me", Deno.env.get("VAPID_PUBLIC_KEY"), Deno.env.get("VAPID_PRIVATE_KEY"));
      await samen(profielen || [], 10, async (p: any) => { // 31 dec 2026: tien leden tegelijk
        const taal = p.taal === "en" ? "en" : "nl";
        const { data: subs } = await supabase.from("push_subscriptions").select("id, subscription").eq("user_id", p.id);
        if (!subs?.length) return;
        const chat = await chatMeldingData(supabase, p.id, taal, b.id);
        if (chat.chatTeller?.aantal === 0) return;
        const payload = JSON.stringify({
          ...TEKSTEN.groep[taal],
          ...chat,
          url: "/Fibro/groep.html?id=" + encodeURIComponent(b.groep_id),
          type: "groep",
          tag: "groep-" + b.groep_id,
        });
        await stuurTelefoons(supabase, subs, payload, { TTL: 24 * 60 * 60 });
      });
      return antwoord({ ok: true });
    }

    // vriendverzoek (18 nov 2026): iemand uit een groep wil vrienden worden (trigger op vriendverzoeken)
    if (invoer.vriendverzoek_id) {
      const id = String(invoer.vriendverzoek_id);
      if (!UUID.test(id)) return antwoord({ ok: false, reden: "ongeldig verzoek" }, 400);
      const { data: v, error: fv } = await supabase.from("vriendverzoeken")
        .select("id, van, naar, status, created_at").eq("id", id).maybeSingle();
      if (fv) throw fv;
      if (!v || v.status !== "open") return antwoord({ ok: false, reden: "geen open verzoek" }, 404);
      if (Date.now() - new Date(v.created_at).getTime() > BERICHT_VERS_MS) return antwoord({ ok: false, reden: "te oud" });
      const { data: blok } = await supabase.from("mijn_blokkades").select("blokkeerder_id")
        .or("and(blokkeerder_id.eq." + v.van + ",geblokkeerde_id.eq." + v.naar + "),and(blokkeerder_id.eq." + v.naar + ",geblokkeerde_id.eq." + v.van + ")").limit(1);
      if (blok && blok.length) return antwoord({ ok: true, verstuurd: 0, reden: "blokkade" });
      if (await staatUit(supabase, v.naar, "vriendverzoek")) return antwoord({ ok: true, verstuurd: 0, reden: "uitgezet" });
      let { data: profielen, error: fp } = await supabase.from("profiles").select("id, username, taal, geblokkeerd").in("id", [v.van, v.naar]);
      if (fp && fp.code === "42703") ({ data: profielen, error: fp } = await supabase.from("profiles").select("id, username, geblokkeerd").in("id", [v.van, v.naar]));
      if (fp) throw fp;
      const vrager = (profielen || []).find((p: any) => p.id === v.van);
      const ontvanger = (profielen || []).find((p: any) => p.id === v.naar);
      if (!vrager || !ontvanger || (await geblokkeerden(supabase, [v.van, v.naar])).size) return antwoord({ ok: false, reden: "geblokkeerd" }, 403);
      if (!(await pakSlot(supabase, v.id))) return antwoord({ ok: true, verstuurd: 0, reden: "al verstuurd" });
      const taal = ontvanger.taal === "en" ? "en" : "nl";
      const naam = String(vrager.username || IEMAND[taal]).slice(0, 40);
      const payload = JSON.stringify({
        title: TEKSTEN.vriendverzoek[taal].title, body: TEKSTEN.vriendverzoek[taal].body.replace("{naam}", naam),
        url: "/Fibro/vrienden.html", type: "vriendverzoek", tag: "vriendverzoek-" + v.van,
      });
      webpush.setVapidDetails("mailto:fibro.contact@proton.me", Deno.env.get("VAPID_PUBLIC_KEY"), Deno.env.get("VAPID_PRIVATE_KEY"));
      const { data: subs } = await supabase.from("push_subscriptions").select("id, subscription").eq("user_id", v.naar);
      const verstuurd = await stuurTelefoons(supabase, subs, payload, { TTL: 3 * 24 * 60 * 60 });
      return antwoord({ ok: true, verstuurd });
    }

    // v258: iemand gebruikte een uitnodiging (trigger op invite_tokens): de maker hoort dat hij een nieuwe vriend heeft
    if (invoer.invite_id) {
      const id = String(invoer.invite_id);
      if (!UUID.test(id)) return antwoord({ ok: false, reden: "ongeldige uitnodiging" }, 400);
      const { data: u, error: fu } = await supabase.from("invite_tokens")
        .select("id, created_by, used_by, used_at").eq("id", id).maybeSingle();
      if (fu) throw fu;
      if (!u || !u.created_by || !u.used_by || !u.used_at) return antwoord({ ok: false, reden: "geen uitnodiging" }, 404);
      if (Date.now() - new Date(u.used_at).getTime() > BERICHT_VERS_MS) return antwoord({ ok: false, reden: "te oud" });
      if (!(await pakSlot(supabase, u.id))) return antwoord({ ok: true, verstuurd: 0, reden: "al verstuurd" });
      return await stuurVriendMelding(supabase, u.used_by, u.created_by, "vriend-nieuw");
    }

    // v258: een nieuw bericht in een gastenboek (trigger op guestbook_entries)
    if (invoer.gastenboek_id) {
      const id = String(invoer.gastenboek_id);
      if (!UUID.test(id)) return antwoord({ ok: false, reden: "ongeldig gastenboekbericht" }, 400);
      const { data: g, error: fg } = await supabase.from("guestbook_entries")
        .select("id, profile_id, author_id, created_at").eq("id", id).maybeSingle();
      if (fg) throw fg;
      if (!g || !g.profile_id || !g.author_id) return antwoord({ ok: false, reden: "geen gastenboekbericht" }, 404);
      if (g.author_id === g.profile_id) return antwoord({ ok: false, reden: "geen melding nodig" });
      const tijd = new Date(g.created_at).getTime();
      if (Date.now() - tijd > BERICHT_VERS_MS) return antwoord({ ok: false, reden: "te oud" });
      const { data: eerder, error: fe } = await supabase.from("guestbook_entries").select("id")
        .eq("profile_id", g.profile_id).eq("author_id", g.author_id).neq("id", g.id)
        .gte("created_at", new Date(tijd - GASTENBOEK_RUST_MS).toISOString()).lte("created_at", g.created_at).limit(1);
      if (fe) throw fe;
      if (eerder && eerder.length) return antwoord({ ok: true, verstuurd: 0, reden: "net al gemeld" });
      if (!(await pakSlot(supabase, g.id))) return antwoord({ ok: true, verstuurd: 0, reden: "al verstuurd" });
      return await stuurVriendMelding(supabase, g.author_id, g.profile_id, "gastenboek");
    }

    // v258: een like onder een foto, nummer of video (trigger op profiel_likes)
    if (invoer.like_id) {
      const id = String(invoer.like_id);
      if (!UUID.test(id)) return antwoord({ ok: false, reden: "ongeldige like" }, 400);
      const { data: l, error: fl } = await supabase.from("profiel_likes")
        .select("id, eigenaar, liker, soort, emoji, created_at").eq("id", id).maybeSingle();
      if (fl) throw fl;
      if (!l || !l.eigenaar || !l.liker) return antwoord({ ok: false, reden: "geen like" }, 404);
      if (!Object.hasOwn(LIKE_WAT, l.soort) || !LIKE_EMOJI.has(l.emoji)) return antwoord({ ok: false, reden: "ongeldige like" }, 400);
      const tijd = new Date(l.created_at).getTime();
      if (Date.now() - tijd > BERICHT_VERS_MS) return antwoord({ ok: false, reden: "te oud" });
      const { data: eerder, error: fe } = await supabase.from("profiel_likes").select("id")
        .eq("eigenaar", l.eigenaar).eq("liker", l.liker).neq("id", l.id)
        .gte("created_at", new Date(tijd - LIKE_RUST_MS).toISOString()).lte("created_at", l.created_at).limit(1);
      if (fe) throw fe;
      if (eerder && eerder.length) return antwoord({ ok: true, verstuurd: 0, reden: "net al gemeld" });
      if (!(await pakSlot(supabase, l.id))) return antwoord({ ok: true, verstuurd: 0, reden: "al verstuurd" });
      return await stuurVriendMelding(supabase, l.liker, l.eigenaar, "like", null, { emoji: l.emoji, soort: l.soort });
    }

    // v266: iemand kwam online (trigger op profiles)
    if (invoer.online_id) {
      const id = String(invoer.online_id);
      if (!UUID.test(id)) return antwoord({ ok: false, reden: "ongeldig account" }, 400);
      // 31 dec 2026: altijd hetzelfde antwoord, meteen. Eerst kon iedereen aan het antwoord zien of iemand nu online is.
      const werk = meldOnline(supabase, id).catch((e: unknown) => console.error("online:", e));
      const achter = (globalThis as any).EdgeRuntime;
      if (achter && typeof achter.waitUntil === "function") achter.waitUntil(werk); else await werk;
      return antwoord({ ok: true });
    }

    // 2 dec 2026: spelafspraken (trigger op spel_afspraken, en elke minuut voor "het is tijd")
    if (invoer.afspraak_id) return await meldAfspraak(supabase, String(invoer.afspraak_id), false);
    if (invoer.afspraak_nu) return await meldAfspraak(supabase, String(invoer.afspraak_nu), true);

    // 25 nov 2026: iemand opent een kaartspel in de groepschat (met inlogpas)
    if (invoer.groep_spel) return await meldGroepSpel(supabase, req, invoer.groep_spel);

    if (!receiver_id && type !== "moderatie") throw new Error("receiver_id ontbreekt");

    // 1. Wie stuurt er? Alleen met een geldige inlogpas.
    const pas = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
    let afzender: string | null = null;
    if (pas) {
      const { data } = await supabase.auth.getUser(pas);
      afzender = data && data.user ? data.user.id : null;
    }
    if (!afzender) return antwoord({ ok: false, reden: "niet ingelogd" }, 401);
    if (type === "moderatie") return await meldModerators(supabase, afzender);
    if (afzender === receiver_id) return antwoord({ ok: false, reden: "niet naar jezelf" }, 400);

    // v257: gemiste uitnodiging en verlaten spel: alleen als er echt een uitnodiging tussen jullie was
    if (type === "spel-gemist" || type === "spel-verlaten") {
      const spel = String(invoer.spel || "");
      if (!spelBekend(spel)) return antwoord({ ok: false, reden: "onbekend spel" }, 400);
      const gemist = type === "spel-gemist";
      const sinds = new Date(Date.now() - (gemist ? GEMIST_RECENT_MS : SPEL_RECENT_MS)).toISOString();
      let q = supabase.from("messages").select("id").like("content", "spelinvite:" + spel + ":%").gte("created_at", sinds);
      q = gemist ? q.eq("sender_id", afzender).eq("receiver_id", receiver_id)
        : q.or("and(sender_id.eq." + afzender + ",receiver_id.eq." + receiver_id + "),and(sender_id.eq." + receiver_id + ",receiver_id.eq." + afzender + ")");
      const { data: was, error: fw } = await q.limit(1);
      if (fw) throw fw;
      if (!was || !was.length) return antwoord({ ok: false, reden: "geen spel" }, 403);
      if (!(await magNog(supabase, type, afzender, receiver_id))) return antwoord({ ok: false, reden: "even wachten" }, 429);
      if (gemist && !(await isGeblokkeerd(supabase, afzender))) await zetGemistKaart(supabase, afzender, receiver_id, spel);
      return await stuurVriendMelding(supabase, afzender, receiver_id, type, { spel, van: afzender, sessie: "" });
    }
    if (ALLEEN_SERVER.has(String(type))) return antwoord({ ok: false, reden: "alleen vanaf de server" }, 400);

    // v256: oude versies van de app vragen zelf om een berichtmelding. Hetzelfde slot als de trigger: het nieuwste
    // bericht van de laatste 2 minuten van deze afzender aan deze ontvanger. Had dat al een melding, dan niets.
    const oudeSoort = Object.hasOwn(TEKSTEN, String(type)) ? String(type) : "bericht";
    let berichtId: string | undefined;
    if (oudeSoort === "bericht" || oudeSoort === "buzz") {
      let alVerstuurd = false;
      try { // het slot is een extraatje: lukt het opzoeken niet, dan gewoon sturen zoals vroeger
        const sinds = new Date(Date.now() - BERICHT_VERS_MS).toISOString();
        const { data: laatste, error: fl } = await supabase.from("messages").select("id, content")
          .eq("sender_id", afzender).eq("receiver_id", receiver_id).gte("created_at", sinds)
          .order("created_at", { ascending: false }).limit(5);
        if (fl) throw fl;
        const bericht = (laatste || []).find((m: { content: string }) => soortVanBericht(m.content) === oudeSoort);
        if (!bericht) return antwoord({ ok: false, reden: "geen bericht" }); // 31 dec 2026: zonder bericht geen melding
        berichtId = bericht.id;
        alVerstuurd = !(await pakSlot(supabase, bericht.id));
      } catch (e) { console.error("slot (oude app):", e); }
      if (alVerstuurd) return antwoord({ ok: true, verstuurd: 0, reden: "al verstuurd" });
    } else if (!(await magNog(supabase, oudeSoort, afzender, receiver_id))) {
      return antwoord({ ok: false, reden: "even wachten" }, 429); // 31 dec 2026
    }
    return await stuurVriendMelding(supabase, afzender, receiver_id, type, null, null, berichtId);
  } catch (e) {
    // 11 dec 2026: de echte fout (bijv. van de database) alleen in het logboek, niet terug naar wie belt.
    // Alleen onze eigen melding "receiver_id ontbreekt" gaat terug zoals vroeger (de oude app kent hem).
    console.error("stuur-push:", e);
    const eigen = e instanceof Error && e.message === "receiver_id ontbreekt";
    return antwoord({ error: eigen ? String(e) : "Er ging iets mis" }, 500);
  }
});

// 2 dec 2026: de kaart "Je hebt een spel-uitnodiging gemist!" in de chat van de ontvanger (van de uitnodiger aan hem).
// Alleen tussen vrienden, en hoogstens een kaart per spel per half uur (de app vraagt soms twee keer).
async function zetGemistKaart(supabase: any, van: string, naar: string, spel: string) {
  try {
    const { data: vriend } = await supabase.from("friendships").select("user_id").eq("user_id", van).eq("friend_id", naar).eq("status", "accepted").limit(1);
    if (!vriend || !vriend.length) return;
    const inhoud = "spelgemist:" + spel + ":" + van;
    const { data: al } = await supabase.from("messages").select("id").eq("sender_id", van).eq("receiver_id", naar).eq("content", inhoud)
      .gte("created_at", new Date(Date.now() - GEMIST_RECENT_MS).toISOString()).limit(1);
    if (al && al.length) return;
    const { error } = await supabase.from("messages").insert({ sender_id: van, receiver_id: naar, content: inhoud });
    if (error) console.error("spelgemist:", error.code || error);
  } catch (e) { console.error("spelgemist:", e); }
}

// 2 dec 2026: een melding over een spelafspraak. nu = false: een nieuwe tijd (naar wie moet bevestigen) of bevestigd
// (naar allebei); nu = true: het is tijd (naar allebei). Alles uit de rij; elke stap hoogstens een keer (push_log).
async function meldAfspraak(supabase: any, id: string, nu: boolean) {
  if (!UUID.test(id)) return antwoord({ ok: false, reden: "ongeldige afspraak" }, 400);
  const { data: a, error: fa } = await supabase.from("spel_afspraken")
    .select("id, spel, speler_a, speler_b, tijd, voorgesteld_door, status, updated_at").eq("id", id).maybeSingle();
  if (fa) throw fa;
  if (!a) return antwoord({ ok: false, reden: "geen afspraak" }, 404);
  if (!spelBekend(a.spel)) return antwoord({ ok: false, reden: "onbekend spel" }, 400);
  const pre = isBelAfspraak(a.spel) ? "bel-" : "spel-"; // 16 dec 2026: beltijd of speltijd
  const tijd = new Date(a.tijd).getTime();
  let soort: string, paren: [string, string][];
  if (nu) {
    if (a.status !== "bevestigd") return antwoord({ ok: false, reden: "niet bevestigd" });
    if (Date.now() < tijd - 60 * 1000 || Date.now() - tijd > SPELTIJD_RUIM_MS) return antwoord({ ok: false, reden: "niet nu" });
    soort = pre + "nu";
    paren = [[a.speler_a, a.speler_b], [a.speler_b, a.speler_a]];
  } else {
    if (Date.now() - new Date(a.updated_at).getTime() > AFSPRAAK_VERS_MS) return antwoord({ ok: false, reden: "te oud" });
    if (tijd < Date.now()) return antwoord({ ok: false, reden: "voorbij" });
    const ander = a.voorgesteld_door === a.speler_a ? a.speler_b : a.speler_a;
    if (a.status === "bevestigd") { soort = pre + "afgesproken"; paren = [[a.speler_a, a.speler_b], [a.speler_b, a.speler_a]]; }
    else { soort = pre + "tijd"; paren = [[a.voorgesteld_door, ander]]; }
  }
  const slot = await slotId("afspraak:" + soort + ":" + a.id + ":" + a.tijd + ":" + a.voorgesteld_door + (nu ? "" : ":" + a.updated_at)); // 31 dec 2026: updated_at: komt een oude tijd terug, dan ook een melding
  if (!(await pakSlot(supabase, slot))) return antwoord({ ok: true, verstuurd: 0, reden: "al verstuurd" });
  let verstuurd = 0;
  for (const [van, naar] of paren) {
    const r = await stuurVriendMelding(supabase, van, naar, soort, { spel: a.spel, van, sessie: "" }, null, undefined, a.tijd);
    try { const d = await r.json(); verstuurd += Number(d && d.verstuurd) || 0; } catch (_e) { /* telt niet mee */ }
  }
  return antwoord({ ok: true, verstuurd });
}

// 25 nov 2026: een vast id (uuid-vorm) voor het slot in push_log: deze persoon, deze groep, dit blok van 2 minuten
async function slotId(tekst: string): Promise<string> {
  const h = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(tekst)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  return h.slice(0, 8) + "-" + h.slice(8, 12) + "-4" + h.slice(13, 16) + "-8" + h.slice(17, 20) + "-" + h.slice(20, 32);
}

// 25 nov 2026: "🎲 Marcel wil Eenendertigen spelen in de groep" naar de andere leden van de groep
async function meldGroepSpel(supabase: any, req: Request, v: any) {
  const groepId = String(v && v.groep_id || ""), spel = String(v && v.spel || "");
  if (!UUID.test(groepId)) return antwoord({ ok: false, reden: "ongeldige groep" }, 400);
  if (!spelBekend(spel)) return antwoord({ ok: false, reden: "onbekend spel" }, 400);
  const pas = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  let afzender: string | null = null;
  if (pas) { const { data } = await supabase.auth.getUser(pas); afzender = data && data.user ? data.user.id : null; }
  if (!afzender) return antwoord({ ok: false, reden: "niet ingelogd" }, 401);
  const { data: afz } = await supabase.from("profiles").select("username").eq("id", afzender).maybeSingle();
  if (!afz || await isGeblokkeerd(supabase, afzender)) return antwoord({ ok: false, reden: "geblokkeerd" }, 403);
  const { data: leden, error: fl } = await supabase.from("groep_leden").select("user_id").eq("groep_id", groepId);
  if (fl) throw fl;
  const alle = (leden || []).map((l: any) => l.user_id);
  if (!alle.includes(afzender)) return antwoord({ ok: false, reden: "geen lid" }, 403);
  let ids = alle.filter((u: string) => u !== afzender);
  if (ids.length) {
    const { data: blokkers } = await supabase.from("mijn_blokkades").select("blokkeerder_id")
      .eq("geblokkeerde_id", afzender).in("blokkeerder_id", ids);
    const weg = new Set((blokkers || []).map((r: any) => r.blokkeerder_id));
    ids = ids.filter((u: string) => !weg.has(u));
  }
  if (!ids.length) return antwoord({ ok: true, verstuurd: 0 });
  if (!(await pakSlot(supabase, await slotId("groepspel:" + groepId + ":" + afzender + ":" + Math.floor(Date.now() / GROEPSPEL_RUST_MS))))) {
    return antwoord({ ok: true, verstuurd: 0, reden: "net al gemeld" });
  }
  const { data: profielen } = await supabase.from("profiles").select("id, taal").in("id", ids);
  const dicht = await geblokkeerden(supabase, ids);
  webpush.setVapidDetails("mailto:fibro.contact@proton.me", Deno.env.get("VAPID_PUBLIC_KEY"), Deno.env.get("VAPID_PRIVATE_KEY"));
  const aantallen = await samen(profielen || [], 10, async (p: any) => {
    if (dicht.has(p.id) || await staatUit(supabase, p.id, "groepspel")) return 0;
    const taal = p.taal === "en" ? "en" : "nl";
    const naam = String(afz.username || IEMAND[taal]).slice(0, 40);
    const payload = JSON.stringify({
      title: TEKSTEN.groepspel[taal].title,
      body: TEKSTEN.groepspel[taal].body.replace("{naam}", naam).replace("{spel}", spelNaam(spel, taal)),
      url: "/Fibro/groep.html?id=" + encodeURIComponent(groepId), type: "groepspel", tag: "groepspel-" + groepId,
    });
    const { data: subs } = await supabase.from("push_subscriptions").select("id, subscription").eq("user_id", p.id);
    return await stuurTelefoons(supabase, subs, payload, { TTL: 10 * 60 });
  });
  return antwoord({ ok: true, verstuurd: aantallen.reduce((a: number, b: number) => a + b, 0) });
}

// Een melding van afzender aan een vriend (bericht, buzz, oproep, gemist). Alleen naar een vriend, niet als de
// afzender geblokkeerd is; tekst in de taal van de ontvanger.
async function stuurVriendMelding(supabase: any, afzender: string, receiver_id: string, type: unknown,
  uitn: { spel: string; van: string; sessie: string } | null = null, like: { emoji: string; soort: string } | null = null,
  berichtId?: string, speltijd?: string) {
  {
    if (afzender === receiver_id) return antwoord({ ok: false, reden: "niet naar jezelf" }, 400);
    // 2. Alleen naar een vriend.
    const { data: vriendschap, error: fout1 } = await supabase
      .from("friendships")
      .select("user_id")
      .eq("user_id", afzender)
      .eq("friend_id", receiver_id)
      .eq("status", "accepted")
      .limit(1);
    if (fout1) throw fout1;
    if (!vriendschap || vriendschap.length === 0) {
      return antwoord({ ok: false, reden: "geen vrienden" }, 403);
    }

    // 2b. v266: heeft de ontvanger deze soort uitgezet (☰ > Pushmeldingen)? Berichten en bellen gaan altijd door.
    if (await staatUit(supabase, receiver_id, String(type))) return antwoord({ ok: true, verstuurd: 0, reden: "uitgezet" });

    // 3. De naam van de afzender en de taal van de ontvanger, in een keer.
    // (Bestaat de kolom taal nog niet, 42703, dan zonder: alles in het Nederlands, zoals vroeger.)
    let { data: profielen, error: fout2 } = await supabase
      .from("profiles")
      .select("id, username, taal, geblokkeerd")
      .in("id", [afzender, receiver_id]);
    if (fout2 && fout2.code === "42703") {
      ({ data: profielen, error: fout2 } = await supabase
        .from("profiles")
        .select("id, username, geblokkeerd")
        .in("id", [afzender, receiver_id]));
    }
    if (fout2) throw fout2;
    const ik = (profielen || []).find((p) => p.id === afzender);
    const ontvanger = (profielen || []).find((p) => p.id === receiver_id);
    if (!ik || !ontvanger) return antwoord({ ok: false, reden: "onbekend account" }, 404);
    if (await isGeblokkeerd(supabase, afzender)) return antwoord({ ok: false, reden: "geblokkeerd" }, 403);

    // Bij bevestigde chatberichten zegt het HTTP-antwoord niets over de ongelezen berichten van de ontvanger.
    const soort = Object.hasOwn(TEKSTEN, String(type)) ? String(type) : "bericht";
    const chatBericht = soort === "bericht" && berichtId && UUID.test(berichtId);
    // 4. De telefoons van de ontvanger.
    const { data: subs, error } = await supabase
      .from("push_subscriptions")
      .select("id, subscription")
      .eq("user_id", receiver_id);
    if (error) throw error;
    if (!subs || subs.length === 0) {
      return chatBericht ? antwoord({ ok: true }) : antwoord({ ok: false, reden: "geen abonnementen" });
    }

    // 5. De tekst, in de taal van de ontvanger.
    const taal = ontvanger.taal === "en" ? "en" : "nl";
    const tekst = TEKSTEN[soort][taal];
    const naam = String(ik.username || IEMAND[taal]).slice(0, 40);
    const bellen = soort === "oproep" || soort === "oproep-video";
    const isBelTijd = soort === "bel-tijd" || soort === "bel-afgesproken" || soort === "bel-nu"; // 16 dec 2026
    if (isBelTijd && !(uitn && isBelAfspraak(uitn.spel))) return antwoord({ ok: false, reden: "geen beltijd" }, 400);
    const naamVanSpel = isBelTijd ? BEL_NAMEN[uitn!.spel][taal] : uitn && spelBekend(uitn.spel) ? spelNaam(uitn.spel, taal) : "";
    const isAfspraak = soort === "spel-tijd" || soort === "spel-afgesproken" || soort === "spel-nu" || isBelTijd; // 2 dec 2026
    const isSpel = soort === "spel" || soort === "spel-gemist" || soort === "spel-verlaten" || isAfspraak; // ook een beltijd: opent de chat
    if (isSpel && !naamVanSpel) return antwoord({ ok: false, reden: "onbekend spel" }, 400);
    const chat = soort === "bericht" ? await chatMeldingData(supabase, receiver_id, taal, berichtId) : null;
    if (chat?.chatTeller?.aantal === 0) return antwoord({ ok: true });
    const melding: Record<string, string> = {
      title: tekst.title,
      body: tekst.body.replace("{naam}", naam).replace("{spel}", naamVanSpel)
        .replace("{tijd}", speltijd ? speltijdTekst(speltijd, taal) : "")
        .replace("{emoji}", like ? like.emoji : "").replace("{wat}", like && LIKE_WAT[like.soort] ? LIKE_WAT[like.soort][taal] : ""),
      url: bellen
        ? "/Fibro/bellen.html?vriend=" + encodeURIComponent(afzender) + "&naam=" + encodeURIComponent(naam) +
          "&inkomend=1" + (soort === "oproep-video" ? "&video=1" : "")
        : soort === "spel" && uitn
        ? "/Fibro/chat.html?spelVriend=" + encodeURIComponent(afzender) + "&spelType=" + encodeURIComponent(uitn.spel) +
          "&sessieId=" + encodeURIComponent(uitn.sessie) + "&starterId=" + encodeURIComponent(afzender)
        : isSpel || soort === "vriend-nieuw" ? "/Fibro/chat.html?vriend=" + encodeURIComponent(afzender)
        : soort === "gastenboek" || soort === "like" ? "/Fibro/index.html" // v258: je gastenboek en je profiel staan op je beginscherm
        : "/Fibro/chat.html",
      type: soort,
    };
    if (bellen || soort === "gemist") melding.tag = "oproep-" + afzender;
    if (isSpel) melding.tag = "spel-" + afzender; // v257: gemist en verlaten vervangen de uitnodiging
    if (isAfspraak) melding.tag = "afspraak-" + afzender; // 2 dec 2026: een afspraak vervangt de uitnodiging niet
    if (soort === "vriend-nieuw") melding.tag = "vriend-" + afzender; // v258
    if (soort === "gastenboek") melding.tag = "gastenboek-" + afzender;
    if (soort === "like") melding.tag = "like-" + afzender;
    const payload = JSON.stringify({ ...melding, ...chat });
    const opties = LEVENSDUUR[soort] ? { TTL: LEVENSDUUR[soort], urgency: bellen || soort === "spel" || soort === "spel-nu" || soort === "bel-nu" ? "high" : "normal" } : undefined;

    webpush.setVapidDetails(
      "mailto:fibro.contact@proton.me",
      Deno.env.get("VAPID_PUBLIC_KEY"),
      Deno.env.get("VAPID_PRIVATE_KEY"),
    );

    const verstuurd = await stuurTelefoons(supabase, subs, payload, opties);
    return chatBericht ? antwoord({ ok: true }) : antwoord({ ok: true, verstuurd });
  }
}
