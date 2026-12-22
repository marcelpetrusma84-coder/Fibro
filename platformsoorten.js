// platformsoorten.js (v1, 22 dec 2026, Marcel) - SOORTEN platformspellen: van dezelfde bouwstenen en knoppen echt
// verschillende spellen maken. Je kiest de soort in Stekky Studio bij 🧱 Kaal platformspel, "🎯 Soort spel"
// (studio-platform-ui.js). Een soort zet drie dingen klaar, en alles is daarna los te veranderen:
//   - de besturing (platformknoppen.js): hoe je loopt en welke knoppen er rechts zitten;
//   - de stijl: { soort, snel, hoog, dubbel, doel, auto } voor de platformmotor (maakWereld):
//       snel / hoog   hoe hard je loopt en hoe hoog je springt (1 = gewoon)
//       dubbel        mag je in de lucht nog een keer springen?
//       doel          wanneer de deur opengaat: 'deur' (altijd open), 'munten' (alle munten), 'vijanden' (iedereen verslagen)
//       auto          je loopt vanzelf en keert om bij een muur (één-knopspel)
//   - een voorbeeldlevel dat laat zien waar de soort leuk in is (tests/platform/test-platformsoorten.mjs: te halen).
import { metKnoppen } from './platformknoppen.js?v=1'

export const GEWOON = { soort: 'klassiek', snel: 1, hoog: 1, dubbel: true, doel: 'deur', auto: false }
export const SNEL = [[0.8, 'Rustig'], [1, 'Gewoon'], [1.25, 'Snel']]
export const HOOG = [[0.88, 'Laag'], [1, 'Gewoon'], [1.15, 'Hoog']]
export const DOELEN = [['deur', 'De deur is altijd open'], ['munten', 'Pak eerst alle munten'], ['vijanden', 'Versla eerst alle vijanden']]
const k = (actie, beeld) => ({ actie, beeld })

export const SOORTEN = [
  { id: 'klassiek', naam: 'Klassiek', icoon: '🍄', uitleg: 'Lopen, rennen, springen en munten pakken',
    besturing: { lopen: 'rond', knoppen: [k('spring', 'schoen'), k('ren', 'ren')] }, stijl: {},
    level: ['........................................', '........................................', '..............o.o.......................', '.............-----........o.............', '.......oo................---......oo....', '......----.........................--...', '..............x...............x.........', '.S.......................T............D.', '#################..#############..######', '#################..#############..######'] },
  { id: 'snel', naam: 'Rennen en glijden', icoon: '💨', uitleg: 'Hard rennen, ver springen, glijden tegen vijanden',
    besturing: { lopen: 'balk', knoppen: [k('spring', 'pijl'), k('ren', 'ren'), k('glij', 'glij')] }, stijl: { snel: 1.25 },
    level: ['..................................................', '..................................................', '..................................................', '..................................................', '...........o..o............o.o..............oo....', '..........................-----...................', '...............x..x................x...x..........', '.S..............................................D.', '#########....#############....########....########', '#########....#############....########....########'] },
  { id: 'zwaard', naam: 'Zwaardheld', icoon: '⚔️', uitleg: 'Versla alle vijanden, dan gaat de deur open',
    besturing: { lopen: 'kruis', knoppen: [k('spring', 'a'), k('slaan', 'zwaard'), k('dash', 'dash')] }, stijl: { snel: 0.8, doel: 'vijanden' },
    level: ['..................................', '..................................', '.............o.o..................', '..............x...........h.......', '...........-------.......---......', '..................................', '..................................', '.S.....x............x..x........D.', '##################################', '##################################'] },
  { id: 'schiet', naam: 'Schietspel', icoon: '🔫', uitleg: 'Rennen en schieten, met een joystick',
    besturing: { lopen: 'stok', knoppen: [k('spring', 'vleugel'), k('schiet', 'schiet'), k('glij', 'glij')] }, stijl: {},
    level: ['............................................', '............................................', '............................................', '.................x..................x.......', '...............-----..............----......', '.........................C..................', '.........-----..............................', '.S....x.......x....x..x......x..x..x......D.', '#######################..###################', '#######################..###################'] },
  { id: 'klim', naam: 'Klimspel', icoon: '🪜', uitleg: 'Ladders op en af; pak alle munten voor de deur',
    besturing: { lopen: 'ladder', knoppen: [k('spring', 'pijl')] }, stijl: { snel: 0.8, hoog: 0.88, dubbel: false, doel: 'munten' },
    level: ['....................', '....................', '.o........x.......D.', '-----H--------------', '.....H..............', '.....H..............', '.....H....x......o..', '---------------H----', '...............H....', '...............H....', '.S....o........H....', '####################'] },
  { id: 'dash', naam: 'Dash-parcours', icoon: '⚡', uitleg: 'Kloven die je alleen met een dash haalt',
    besturing: { lopen: 'wijd', knoppen: [k('spring', 'a'), k('dash', 'b')] }, stijl: { dubbel: false },
    level: ['............................................', '............................................', '............................................', '............................................', '..........o...............o..............o..', '............................................', '............................................', '.S.................C................^.....D.', '#######.......#########.......##############', '#######.......#########.......##############'] },
  { id: 'eenknop', naam: 'Eén knop', icoon: '👍', uitleg: 'Je loopt vanzelf; spring en glij op tijd',
    besturing: { lopen: 'geen', knoppen: [k('spring', 'schoen'), k('glij', 'glij')] }, stijl: { auto: true },
    level: ['........................................', '........................................', '........................................', '........................................', '..........o............o...........o....', '........................................', '.............x...............x..........', '.S......^...........^................D..', '################..############..########', '################..############..########'] },
  { id: 'gooi', naam: 'Pakken en gooien', icoon: '🫳', uitleg: 'Pak een vijand op en gooi hem tegen de rest',
    besturing: { lopen: 'rond', knoppen: [k('spring', 'pijl'), k('pak', 'pak')] }, stijl: { doel: 'vijanden' },
    level: ['................................', '................................', '...............o................', '..............x.................', '............-----...............', '................................', '................................', '.S......x............x...x....D.', '################################', '################################'] },
]
export const soortVan = id => SOORTEN.find(s => s.id === id) || SOORTEN[0]
const kopie = x => JSON.parse(JSON.stringify(x))
export const stijlVan = id => ({ ...GEWOON, ...soortVan(id).stijl, soort: soortVan(id).id })
export const besturingVan = id => kopie(soortVan(id).besturing)
export const levelVan = id => { const s = soortVan(id); return { naam: ['Voorbeeld ' + s.naam, 'Example level'], kaart: s.level.slice(), decor: [] } }
// wat de platformmotor nodig heeft (maakWereld en uitTeSpelen)
export const wereldOpties = (stijl, besturing) => {
  const s = { ...GEWOON, ...(stijl || {}) }, heeft = a => metKnoppen(besturing) && besturing.knoppen.some(x => x.actie === a)
  return { wereld: { snel: s.snel, hoog: s.hoog, dubbel: s.dubbel, doel: s.doel, auto: s.auto }, zoek: { snel: s.snel, hoog: s.hoog, dubbel: s.dubbel, auto: s.auto, ren: heeft('ren'), dash: heeft('dash') } }
}
export function valideerStijl(s, besturing) {
  if (!s || typeof s !== 'object' || !SOORTEN.some(x => x.id === s.soort) || !SNEL.some(x => x[0] === s.snel) || !HOOG.some(x => x[0] === s.hoog)
    || typeof s.dubbel !== 'boolean' || typeof s.auto !== 'boolean' || !DOELEN.some(x => x[0] === s.doel)) return ['De soort spel klopt niet.']
  return besturing && besturing.lopen === 'geen' && !s.auto ? ['Zonder loopknoppen moet je vanzelf lopen.'] : []
}
