// test-stadsuitleg.mjs (30 dec 2026): de uitleg in stappen van Citera, zonder scherm.
import assert from 'node:assert/strict'
import * as U from '../../stadsuitleg.js'
let n = 0
const ok = (w, wat) => { assert.ok(w, wat); n++; console.log('OK   ' + wat) }
const stad = () => ({ stats: { population: 0 }, grid: Array.from({ length: 12 }, () => Array.from({ length: 12 }, () => ({ zone: 'none', building: { type: 'grass' } }))) })
const s = stad(), zet = (rij, k, type) => { for (let i = 0; i < k; i++) s.grid[rij][i].building.type = type }, wijk = (rij, k, zone) => { for (let i = 0; i < k; i++) s.grid[rij][i].zone = zone }
let u = U.begin(s)
ok(U.STAPPEN.length === 8 && u.stap === 0 && u.open && !U.isGelukt(u, s, 0) && U.isGelukt(u, s, 1), 'stap 1: even rondkijken')
u = U.volgende(u, s); zet(0, 4, 'road'); ok(!U.isGelukt(u, s) && U.voortgang(u, s).nu === 4, 'stap 2: vier stukken weg is nog niet genoeg'); zet(0, 5, 'road'); ok(U.isGelukt(u, s), 'vijf wel')
const weer = U.begin(s, 1); ok(!U.isGelukt(weer, s) && weer.basis === 5, 'opnieuw in een stad die er al staat: je moet het echt zelf doen')
zet(0, 2, 'grass'); ok(U.voortgang(U.zakMee(weer, s), s).nu === 0 && U.zakMee(weer, s).basis === 3, 'iets gesloopt: de telling zakt mee')
u = U.volgende(u, s); wijk(1, 4, 'residential'); ok(U.isGelukt(u, s), 'stap 3: huizen'); u = U.volgende(u, s); zet(2, 1, 'power_plant'); ok(U.isGelukt(u, s), 'stap 4: stroom')
u = U.volgende(u, s); zet(3, 1, 'water_tower'); ok(U.isGelukt(u, s), 'stap 5: water'); u = U.volgende(u, s)
wijk(4, 9, 'commercial'); ok(!U.isGelukt(u, s) && U.voortgang(u, s).nu === 2 && U.gereedschap(u, s) === 'zone_industrial', 'stap 6: alleen winkels is niet genoeg, nu de fabrieken')
wijk(5, 2, 'industrial'); ok(U.isGelukt(u, s), 'winkels en fabrieken'); u = U.volgende(u, s); s.stats.population = 10; ok(U.isGelukt(u, s), 'stap 7: tien inwoners')
u = U.volgende(u, s); ok(!U.isGelukt(u, s) && U.STAPPEN[u.stap].id === 'klaar' && U.staat(u) === 'bezig', 'stap 8 wacht op jou'); u = U.volgende(u, s); ok(!u.open && U.staat(u) === 'klaar', 'en dan is de uitleg klaar')
ok(U.tipsMogen(null) && U.tipsMogen(u) && !U.tipsMogen({ ...U.begin(s), open: false }), 'halverwege weggeklikt: ook geen losse tips')
ok(U.schoon(null) === null && U.schoon({ stap: 99 }) === null && U.schoon({ stap: 5, basis: [1, 2], open: 1 }).open === true && U.staat(null) === 'nieuw', 'een kapotte of lege stand')
console.log(n + ' controles goed')
