// gedeeld-server.mjs (31 dec 2026) - voor tests die een serverfunctie (supabase/functions/<naam>/index.ts) draaien met een
// nep-Supabase: de gedeelde bestanden uit supabase/functions/_shared die de functie met import haalt.
//   js = zonderGedeeld(js)   zet elke  import { a, b } from "../_shared/x.js"  om in  const { a, b } = globalThis.__gedeeld
//   globalThis.__gedeeld     heeft alles uit blokkade.js en pushdienst.js. goedPushAdres zegt hier altijd ja, want in de
//                            tests heten de telefoons 'tel-mod1' (het echte staat in tests/security/test-server-ronde-4.mjs)
import * as blokkade from '../../supabase/functions/_shared/blokkade.js'
import * as pushdienst from '../../supabase/functions/_shared/pushdienst.js'
export const GEDEELD = { ...blokkade, ...pushdienst, goedPushAdres: () => true }
globalThis.__gedeeld = GEDEELD
export const zonderGedeeld = js => js.replace(/^import \{([^}]+)\} from "\.\.\/_shared\/(?:blokkade|pushdienst)\.js";.*$/gm, 'const {$1} = globalThis.__gedeeld;')
