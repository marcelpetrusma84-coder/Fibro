// edelmijn-levels.js - de 30 levels van Edelmijn (24 dec 2026, Marcel). Hoort bij edelmijn.js (de regels) en edelmijn-ui.js.
// Per level: het bord (rijen, zie de tekens in edelmijn.js), eventueel aarde eronder (onder), hoeveel kleuren, hoeveel zetten
// en de doelen. Drie stukken mijn: 1-10 De Bovenmijn, 11-20 De Diepe Gang, 21-30 De Kristalgrot.
// De test (tests/edelmijn) laat een computerspeler elk level vaak spelen: elk level moet te halen zijn.
//   doelen: { soort: 'kleur', k, n }  zoveel stenen van kleur k (0 robijn, 1 saffier, 2 smaragd, 3 topaas, 4 amethist, 5 barnsteen)
//           { soort: 'blok' }         alle rotsblokken en graniet kapot
//           { soort: 'korst' }        alle stenen los uit de rots en alle stutten weg
//           { soort: 'aarde' }        alle aarde weggegraven
//           { soort: 'kar', n }       zoveel mijnkarretjes naar beneden
const L = (rijen, zetten, doelen, extra = {}) => ({ rijen, zetten, doelen, kleuren: 5, ...extra })
const vol = (n = 8) => Array(n).fill('.'.repeat(n))

export const STUKKEN = [
  { van: 1, tot: 10, naam: 'De Bovenmijn' },
  { van: 11, tot: 20, naam: 'De Diepe Gang' },
  { van: 21, tot: 30, naam: 'De Kristalgrot' },
]

// Punten voor 1, 2 en 3 sterren (1 ster = gehaald). Gemeten met de computerspeler van de test: 2 sterren is ongeveer de helft
// van zijn potjes, 3 sterren haalt hij in 15 van de 100.
// 26 dec 2026: opnieuw gemeten (200 potjes per level), door de vleermuis en de goudkoorts krijg je meer punten.
const STERREN = [
  [0,  4100,  5400],
  [0,  6100,  8000],
  [0,  3000,  4100],
  [0,  5700,  7600],
  [0,  4600,  6300],
  [0,  3200,  4600],
  [0,  5600,  10200],
  [0,  2900,  3600],
  [0,  3900,  5200],
  [0,  7200,  9600],
  [0,  8900,  12600],
  [0,  5800,  7600],
  [0,  6100,  8000],
  [0,  7700,  10500],
  [0,  3200,  3900],
  [0,  7300,  9300],
  [0,  4900,  6200],
  [0,  7500,  10400],
  [0,  10500,  13800],
  [0,  7500,  10600],
  [0,  22600,  27900],
  [0,  8600,  11000],
  [0,  6000,  8100],
  [0,  6500,  8800],
  [0,  5400,  6800],
  [0,  7700,  9900],
  [0,  14300,  19000],
  [0,  9400,  12300],
  [0,  7600,  9400],
  [0,  9300,  11900],
]

export const LEVELS = [
  // ── De Bovenmijn: leren ──
  L(vol(), 15, [{ soort: 'kleur', k: 0, n: 15 }], { kleuren: 4 }),
  L(vol(), 18, [{ soort: 'kleur', k: 1, n: 20 }, { soort: 'kleur', k: 2, n: 20 }], { kleuren: 4 }),
  L(['........', '........', '........', '...RR...', '...RR...', '........', '........', '........'], 14, [{ soort: 'blok' }], { kleuren: 4 }),
  L(['........', '........', '.R....R.', '........', '........', '.R....R.', '........', 'RR....RR'], 22, [{ soort: 'blok' }, { soort: 'kleur', k: 3, n: 15 }]),
  L(vol(), 18, [{ soort: 'aarde' }], { onder: ['........', '........', '..aaaa..', '..aaaa..', '..aaaa..', '..aaaa..', '........', '........'] }),
  L(['........', '........', '..k..k..', '........', '........', '..k..k..', '........', '........'], 16, [{ soort: 'korst' }]),
  L(['...c....', '........', '........', '........', '........', '........', '........', '........'], 18, [{ soort: 'kar', n: 1 }], { kleuren: 4 }),
  L(['........', '........', '........', 'ssssssss', '........', '........', '........', '........'], 16, [{ soort: 'korst' }]),
  L(['#......#', '........', '...GG...', '..G..G..', '..G..G..', '...GG...', '........', '#......#'], 20, [{ soort: 'blok' }]),
  L(['.c....c.', '........', '........', '........', '...RR...', '........', '........', '........'], 26, [{ soort: 'kar', n: 2 }, { soort: 'blok' }]),
  // ── De Diepe Gang: alles door elkaar ──
  L(vol(), 25, [{ soort: 'aarde' }], { onder: ['aaaaaaaa', 'a......a', 'a......a', 'a......a', 'a......a', 'a......a', 'a......a', 'aaaaaaaa'] }),
  L(['RRRRRRRR', '........', '........', '........', '........', '........', '........', '........'], 24, [{ soort: 'blok' }, { soort: 'kleur', k: 4, n: 20 }]),
  L(['........', '.kkkkkk.', '........', '........', '........', '........', '.kkkkkk.', '........'], 25, [{ soort: 'korst' }]),
  L(['...cc...', '........', '........', '..s..s..', '..s..s..', '........', '........', '........'], 26, [{ soort: 'kar', n: 3 }, { soort: 'korst' }]),
  L(['##....##', '#......#', '........', '...GG...', '...GG...', '........', '#......#', '##....##'], 18, [{ soort: 'blok' }, { soort: 'aarde' }], { onder: ['........', '........', '..a..a..', '........', '........', '..a..a..', '........', '........'] }),
  L(vol(), 24, [{ soort: 'kleur', k: 0, n: 25 }, { soort: 'kleur', k: 1, n: 25 }, { soort: 'kleur', k: 2, n: 25 }]),
  L(['........', '........', 'GG....GG', '........', '........', 'GG....GG', '........', '........'], 26, [{ soort: 'blok' }], { kleuren: 6 }),
  L(['........', '........', '........', 'KKKKKKKK', '........', '........', '........', '........'], 28, [{ soort: 'korst' }]),
  L(['c......c', '........', '........', '...RR...', '........', '........', '........', '........'], 26, [{ soort: 'kar', n: 3 }, { soort: 'blok' }]),
  L(['........', '.s....s.', '........', '...kk...', '...kk...', '........', '.s....s.', '........'], 25, [{ soort: 'korst' }, { soort: 'aarde' }], { onder: ['........', '........', '........', '........', '........', '........', 'aaaaaaaa', 'aaaaaaaa'] }),
  // ── De Kristalgrot: moeilijk ──
  L(vol(9), 28, [{ soort: 'aarde' }], { onder: Array(9).fill('AAAAAAAAA').map((r, i) => (i < 3 ? '.........' : r)) }),
  L(['RRRRRRRR', 'R......R', 'R......R', 'R......R', 'R......R', 'R......R', 'R......R', 'RRRRRRRR'], 30, [{ soort: 'blok' }]),
  L(['...cc...', '........', 'ss....ss', '........', '........', 'ss....ss', '........', '........'], 22, [{ soort: 'kar', n: 2 }, { soort: 'korst' }]),
  L(['........', '..kkkk..', '..kKKk..', '..kKKk..', '..kkkk..', '........', '........', '........'], 28, [{ soort: 'korst' }]),
  L(['#..GG..#', '........', 'G......G', '........', '........', 'G......G', '........', '#..GG..#'], 28, [{ soort: 'blok' }, { soort: 'kleur', k: 5, n: 25 }], { kleuren: 6 }),
  L(vol(9), 28, [{ soort: 'kleur', k: 0, n: 35 }, { soort: 'kleur', k: 3, n: 35 }, { soort: 'kleur', k: 4, n: 35 }], { kleuren: 6 }),
  L(['c.......c', '.........', '.........', '..RR.RR..', '.........', '..RR.RR..', '.........', '.........', '.........'], 30, [{ soort: 'kar', n: 3 }, { soort: 'blok' }]),
  L(['........', 'ssssssss', '........', '........', '........', '........', 'kkkkkkkk', '........'], 28, [{ soort: 'korst' }, { soort: 'aarde' }], { onder: ['........', '........', 'aaaaaaaa', 'aaaaaaaa', 'aaaaaaaa', 'aaaaaaaa', '........', '........'] }),
  L(['GGGGGGGG', '........', '........', '...KK...', '...KK...', '........', '........', 'GGGGGGGG'], 36, [{ soort: 'blok' }, { soort: 'korst' }], { kleuren: 6 }),
  L(['.c.....c.', '.........', 'R.......R', '...sss...', '..kKKKk..', '...sss...', 'R.......R', '.........', '.........'], 40, [{ soort: 'kar', n: 2 }, { soort: 'korst' }, { soort: 'blok' }, { soort: 'aarde' }],
    { kleuren: 6, onder: ['.........', '.........', '.........', '.........', '.........', '.........', '.........', 'aaaaaaaaa', 'aaaaaaaaa'] }),
].map((l, i) => ({ ...l, nummer: i + 1, sterren: STERREN[i] }))
