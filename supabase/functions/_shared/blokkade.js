// blokkade.js (31 dec 2026, lijst van dusty van Tweakers) - is dit account nu geblokkeerd door een moderator?
// Moderatie zet een blokkade in de tabel blokkades (met een begin en soms een einde), niet in profiles.geblokkeerd. De
// serverfuncties keken alleen naar profiles.geblokkeerd, dus een geblokkeerd account kon ze gewoon blijven gebruiken.
// Dit is dezelfde regel als public.is_geblokkeerd() in sql/blokkeren.sql, maar dan voor de serverfuncties (service role).
//   geblokkeerden(supabase, [id, ...]) -> Set met de id's die nu geblokkeerd zijn
//   isGeblokkeerd(supabase, id)        -> true/false

// geldt deze rij uit blokkades nu?
export function geldtNu(rij, nu = Date.now()) {
  if (!rij || rij.opgeheven_op) return false;
  if (rij.van && new Date(rij.van).getTime() > nu) return false;
  return !rij.tot || new Date(rij.tot).getTime() > nu;
}

export async function geblokkeerden(supabase, ids, nu = Date.now()) {
  const lijst = [...new Set((ids || []).filter(Boolean))], uit = new Set();
  if (!lijst.length) return uit;
  const { data: vlaggen, error: f1 } = await supabase.from("profiles").select("id, geblokkeerd").in("id", lijst);
  if (f1) throw f1;
  for (const p of vlaggen || []) if (p && p.geblokkeerd) uit.add(p.id);
  const { data: rijen, error: f2 } = await supabase.from("blokkades").select("gebruiker_id, van, tot, opgeheven_op").in("gebruiker_id", lijst);
  if (f2) throw f2;
  for (const r of rijen || []) if (geldtNu(r, nu)) uit.add(r.gebruiker_id);
  return uit;
}

export async function isGeblokkeerd(supabase, id, nu = Date.now()) {
  if (!id) return false;
  const { data: p, error: f1 } = await supabase.from("profiles").select("geblokkeerd").eq("id", id).maybeSingle();
  if (f1) throw f1;
  if (p && p.geblokkeerd) return true;
  const { data: rijen, error: f2 } = await supabase.from("blokkades").select("van, tot, opgeheven_op").eq("gebruiker_id", id);
  if (f2) throw f2;
  return Array.isArray(rijen) && rijen.some((r) => geldtNu(r, nu));
}
