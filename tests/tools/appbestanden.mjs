// appbestanden.mjs (11 dec 2026) - hulp voor de beveiligings- en snelheidstests (tests/security, tests/prestaties).
// Geeft de bestanden die echt bij de app horen (wat op stekky.online komt), zonder tests, gereedschap en documentatie.
//   REPO                  de map van de repo
//   gevolgd()             alle bestanden die git volgt (relatieve paden met /)
//   appBestanden()        alleen de bestanden van de app (geen tests/, android/, docs/, ...)
//   eigenCode()           de scripts en pagina's die we zelf schrijven (.js, .html, .css), zonder ingepakte bibliotheken
//   BIBLIOTHEKEN          ingepakte bibliotheken van anderen (die controleren we niet regel voor regel)
//   lees(pad)             de tekst van een bestand
import { readFileSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

// Bibliotheken van anderen (zie BIBLIOTHEKEN.txt). Groot en geminimaliseerd: daar zoeken we niet naar patronen in.
export const BIBLIOTHEKEN = new Set(['phaser.min.js', 'lame.min.js', 'mediabunny.js', 'supabase-lib.js', 'qrcode.min.js'])
const NIET_APP = /^(tests|android|docs|_PLAYWRIGHT|tools|server|\.github|\.vscode|supabase|sql)\//

let _gevolgd = null
export function gevolgd() {
  if (_gevolgd) return _gevolgd
  try {
    _gevolgd = execFileSync('git', ['ls-files', '-z'], { cwd: REPO, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
      .split('\0').filter(Boolean).filter(p => existsSync(path.join(REPO, p)))
  } catch (e) {
    throw new Error('git ls-files lukt niet (draai de test vanuit de repo): ' + e.message)
  }
  return _gevolgd
}

export const appBestanden = () => gevolgd().filter(p => !NIET_APP.test(p) && !/\.(md|txt|py|sh|toml|yml)$/.test(p))

export const eigenCode = () => appBestanden().filter(p => /\.(js|mjs|html|css)$/.test(p) && !BIBLIOTHEKEN.has(p) &&
  !p.startsWith('vendor/') && !p.startsWith('onderwerp/'))

export const lees = p => readFileSync(path.join(REPO, p), 'utf8')

// Regelnummer bij een plek in een tekst (voor duidelijke foutmeldingen)
export const regelVan = (tekst, index) => tekst.slice(0, index).split('\n').length
