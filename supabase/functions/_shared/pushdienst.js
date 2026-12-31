// pushdienst.js (31 dec 2026, lijst van dusty van Tweakers) - een pushmelding versturen zonder dat één trage of vreemde
// ontvanger de rest ophoudt. Gebruikt door stuur-push.
//   goedPushAdres(endpoint)          -> alleen de echte pushdiensten (Google, Apple, Mozilla, Microsoft)
//   binnenTijd(belofte, ms)          -> geeft een fout als het langer duurt dan ms
//   samen(lijst, tegelijk, doe)      -> doe(item) voor alles, hoogstens zoveel tegelijk; geeft de uitkomsten terug
export const PUSH_MS = 8000;
const DIENSTEN = ["fcm.googleapis.com", "android.googleapis.com", "web.push.apple.com", "updates.push.services.mozilla.com"];
const ACHTER = [".push.apple.com", ".push.services.mozilla.com", ".notify.windows.com"];

export function goedPushAdres(endpoint) {
  let u;
  try { u = new URL(String(endpoint)); } catch (_e) { return false; }
  if (u.protocol !== "https:" || u.username || u.password || (u.port && u.port !== "443")) return false;
  const h = u.hostname.toLowerCase();
  return DIENSTEN.includes(h) || ACHTER.some((a) => h.endsWith(a) && h.length > a.length);
}

export function binnenTijd(belofte, ms = PUSH_MS) {
  let klok;
  const teLaat = new Promise((_ok, mis) => { klok = setTimeout(() => mis(new Error("te traag")), ms); });
  return Promise.race([belofte, teLaat]).finally(() => clearTimeout(klok));
}

export async function samen(lijst, tegelijk, doe) {
  const uit = new Array(lijst.length);
  let i = 0;
  const werker = async () => { while (i < lijst.length) { const nr = i++; uit[nr] = await doe(lijst[nr], nr); } };
  await Promise.all(Array.from({ length: Math.min(tegelijk, lijst.length) }, werker));
  return uit;
}
