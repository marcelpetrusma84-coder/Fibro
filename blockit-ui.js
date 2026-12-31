// blockit-ui.js - Block It voor Fibro, multiplayer via het spelkanaal.
// Spelvormen: gedeelde bak (gemengde of eigen kleuren) en twee velden.
// Gedeelde bak: de host beheert de bak, de wachtrij en de punten.
// Twee velden: ieder beheert zijn eigen bak; vierkanten sturen rijen naar je vriend.
// Een vierkant laadt je volgende steen: veeg hem omlaag en hij boort door alles heen en ontploft.
// Hoe groter het vierkant dat je weghaalt, hoe groter die explosie.
// Bomstenen zitten willekeurig in de wachtrij en ontploffen zodra ze landen.
// v147: teksten ook in het Engels (taal.js)
// v149: spelvorm 'zwarte blokken' (schakelaar in het menu): om de paar stenen vallen er zwarte blokken in de bak. Ze horen
//       bij geen kleur (tellen nooit mee in een vierkant) en gaan alleen weg door een explosie: een bom, een geladen steen
//       of de schokgolf van een vierkant van 4x4 of groter. En een uitleg (knop ❓, de eerste keer vanzelf).
// v148: de lading van een steen blijft een getal (er stond 'CRUSH true' en 'explosie true'); '+n RIJEN!' ook in het Engels
// v150 (2 nov 2026): alleen spelen kan ook TEGEN DE COMPUTER (makkelijk, normaal, moeilijk), met twee velden zoals samen.
//       De computer denkt in blockit-computer.js; hier beweegt en landt zijn steen met precies dezelfde regels als die van jou.
//       Nieuw ook: ZWARTE AANVAL. Je vierkanten sturen dan geen rijen maar zwarte blokken naar je tegenstander
//       (2 per rij die je anders zou sturen). Samen: spelvorm 'Twee velden, zwarte aanval'. Tegen de computer: een schakelaar.
import { kiesZet, draaiingen, PC_NIVEAUS, PC_NIVEAU_NAMEN } from './blockit-computer.js?v=1'
const vertaal = window.T || ((s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && k in v) ? v[k] : m)) // taal.js (v147); T is hier al een steenvorm

// Tekst veilig in HTML zetten (namen komen van andere gebruikers)
const htmlVeilig = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function start({ spelKanaal, benIkSpeler1, vriendNaam, isActief, solo }) {
    vriendNaam = vriendNaam || vertaal('vriend')
    // solo: alleen spelen (spel.html). Eén eigen bak; rechtsboven staat je record.
    if (solo) vriendNaam = vertaal('Record')
    isActief = isActief || (() => true)
    document.getElementById('spelTitelBar').textContent = '🟪 Block It'
    const inhoud = document.getElementById('spelInhoud')
    const benIkHost = benIkSpeler1
    const IK = benIkHost ? 0 : 1
    const ANDER = 1 - IK

    // ── Instellingen ──
    const KOL_SAMEN = 20, KOL_VERSUS = 10, RIJ = 20
    const LOCK_MS = 380
    const BOM_STRAAL = 3              // straal van het gat in blokjes (3 = rond gat van ongeveer 7 breed)
    const BOM_KANS = 1 / 12           // hoe vaak er een bomsteen in de wachtrij zit
    const HUD_H = 66
    const CRUSH_KLEUR = '#ffe066'
    const ZWART = 9                   // v149: een zwart blok in het rooster (als teken '9')
    const ZWART_KLEUR = { basis: '#26262f', licht: '#4b4b5c', donker: '#0b0b10' }
    const ZWART_ELKE = 5              // om de zoveel gelande stenen vallen er zwarte blokken bij
    const BOM_KLEUR = '#ff9f1c'
    const KLEUREN = [
        { basis: '#ff4d6d', licht: '#ff9aae', donker: '#9d1537' },
        { basis: '#ffb627', licht: '#ffd98a', donker: '#a86a0c' },
        { basis: '#2ee6a6', licht: '#98f6d4', donker: '#0b8560' },
        { basis: '#4d9dff', licht: '#a5ccff', donker: '#1c49b8' }
    ]
    const EIGEN_KLEUREN = [[0, 1], [2, 3]]   // speler 1: koraal en amber, speler 2: mint en blauw
    const VORMEN = {
        I: [[0, 1], [1, 1], [2, 1], [3, 1]],
        O: [[1, 0], [2, 0], [1, 1], [2, 1]],
        T: [[0, 1], [1, 1], [2, 1], [1, 0]],
        L: [[0, 1], [1, 1], [2, 1], [2, 0]],
        J: [[0, 1], [1, 1], [2, 1], [0, 0]],
        S: [[1, 0], [2, 0], [0, 1], [1, 1]],
        Z: [[0, 0], [1, 0], [1, 1], [2, 1]],
        B: [[0, 0]]
    }
    const VORM_NAMEN = ['I', 'O', 'T', 'L', 'J', 'S', 'Z']
    const MIJN_KLEUR = '#c6b8ff', VRIEND_KLEUR = '#ffc9a3'
    const SPELER_KLEUR = [IK === 0 ? MIJN_KLEUR : VRIEND_KLEUR, IK === 0 ? VRIEND_KLEUR : MIJN_KLEUR]
    const FONT = "'Chakra Petch', 'Segoe UI', system-ui, sans-serif"
    const KNOP_STIJL = 'background:linear-gradient(135deg,var(--accent),var(--accent2));border:none;border-radius:10px;padding:10px 18px;color:#1a0a2e;font-weight:700;cursor:pointer;text-align:left;'
    const nu = () => performance.now()

    inhoud.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;gap:8px;width:100%;">
    <div id="bi-status" style="color:white;font-size:13px;font-weight:600;min-height:18px;text-align:center;"></div>
    <div id="bi-keuze" style="display:none;flex-direction:column;gap:8px;width:min(340px,100%);"></div>
    <canvas id="bi-canvas" style="display:block;touch-action:none;border-radius:12px;"></canvas>
    <div style="display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;">
    <button id="bi-geluid" style="background:rgba(255,255,255,0.12);border:none;border-radius:8px;color:white;padding:4px 12px;font-size:16px;cursor:pointer;">🔊</button>
    <button id="bi-uitleg" aria-label="${htmlVeilig(vertaal('Hoe speel je Block It?'))}" style="background:rgba(255,255,255,0.12);border:none;border-radius:8px;color:white;padding:4px 12px;font-size:16px;cursor:pointer;">❓</button>
    <div style="color:rgba(255,255,255,0.45);font-size:11px;text-align:center;">${vertaal('Veeg om te schuiven, tik om te draaien, veeg snel omlaag om te laten vallen')}</div>
    </div>
    </div>`

    const canvas = document.getElementById('bi-canvas')
    const ctx = canvas.getContext('2d')
    const hoofdCtx = ctx
    const statusEl = document.getElementById('bi-status')
    const keuzeEl = document.getElementById('bi-keuze')
    const geluidKnop = document.getElementById('bi-geluid')

    // ── Geluid ──
    const geluid = maakGeluid()
    geluidKnop.textContent = geluid.aan ? '🔊' : '🔇'
    geluidKnop.onclick = (e) => {
        e.stopPropagation()
        geluidKnop.textContent = geluid.wissel() ? '🔊' : '🔇'
    }

    // ── Spelstaat ──
    // Index 0 = host (speler 1), index 1 = gast (speler 2)
    let modus = null                  // null (kiezen) | 'samen' | 'eigen' | 'versus'
    let KOL = KOL_SAMEN
    let rooster, pop, wachtrij, scores
    let lading, ladingStuk, bom, bomStuk   // lading = verdiende explosiestraal voor je volgende steen (0 = geen)
    let vriendRooster = null          // twee velden: de bak van je vriend, alleen om te tekenen
    let mijnStuk, vriendStuk, wachtOpSteen, vraagNr, vraagTijd, wachtendeData
    let spawnWacht, valTimer, lockTimer, bezig, gameOver, starttijd
    let schud = 0, stoot = 0, flits = null, deeltjes = [], teksten = [], ringen = []
    let laatsteStukSync = 0, laatste = 0, animFrame = null, aftelInterval = null, pingInterval = null
    let gastAntwoorden = new Map()
    let vriendAanwezig = false
    let zwartAan = false              // v149: spelvorm zwarte blokken aan?
    try { zwartAan = localStorage.getItem('bi-zwart') === 'aan' } catch (e) {}
    let zwartTeller = 0, zwartGolven = 0
    // v150: zwarte aanval (vierkanten sturen zwarte blokken in plaats van rijen) en de computer als tegenstander
    let zwartAanval = false
    let pcNiveau = null               // null = geen computer | 'makkelijk' | 'normaal' | 'moeilijk'
    let pc = null                     // het veld van de computer: { rooster, wachtrij, zt, zg, stuk, zet, fase, timer }
    const PC_EMOJI = { makkelijk: '🙂', normaal: '😐', moeilijk: '😈' }
    const ZWART_PER_RIJ = 2           // zwarte aanval: zoveel zwarte blokken per rij die je anders zou sturen
    let cel = 16, celV = 10, B = 300, H = 400, gx = 6, gy = HUD_H + 6, vgx = 0, vgy = 0

    function leegRooster(kol) {
        return Array.from({ length: RIJ }, () => new Array(kol).fill(null))
    }

    function resetStaat(nieuweModus) {
        modus = nieuweModus
        KOL = modus === 'versus' ? KOL_VERSUS : KOL_SAMEN
        rooster = leegRooster(KOL)
        pop = Array.from({ length: RIJ }, () => new Array(KOL).fill(0))
        wachtrij = benIkHost || modus === 'versus' ? [nieuwStukData(), nieuwStukData(), nieuwStukData()] : []
        vriendRooster = modus === 'versus' ? leegRooster(KOL) : null
        scores = [0, 0]
        if (solo && !pcNiveau) scores[ANDER] = solo.record()
        lading = [0, 0]
        ladingStuk = [0, 0]
        bom = [false, false]
        bomStuk = [false, false]
        mijnStuk = null
        vriendStuk = null
        wachtOpSteen = false
        vraagNr = 0
        vraagTijd = 0
        wachtendeData = null
        spawnWacht = 300
        valTimer = 0
        lockTimer = 0
        bezig = false
        gameOver = false
        starttijd = nu()
        stoot = 0
        gastAntwoorden = new Map()
        zwartTeller = 0
        zwartGolven = 0
        deeltjes = []
        teksten = []
        ringen = []
        flits = null
        // v150: tegen de computer heeft de computer een eigen bak en een eigen wachtrij
        pc = null
        if (modus === 'versus' && pcNiveau) {
            pc = { rooster: vriendRooster, wachtrij: [nieuwStukData(), nieuwStukData(), nieuwStukData()], zt: 0, zg: 0, stuk: null, zet: null, fase: null, timer: 700, geland: 0 }
        }
    }
    resetStaat(null)

    // v150: twee velden naast elkaar: samen spelen of tegen de computer (alleen spelen zonder computer is één veld)
    function tweeVelden() {
        return modus === 'versus' && (!solo || !!pcNiveau)
    }

    // In twee velden ben je zelf de baas over je bak; in de gedeelde bak is de host de baas
    function isBaas() {
        return modus === 'versus' || benIkHost
    }

    function nieuwStukData() {
        if (Math.random() < BOM_KANS) return { vorm: 'B', k: 0, keuze: 0 }
        return {
            vorm: VORM_NAMEN[Math.floor(Math.random() * VORM_NAMEN.length)],
            k: Math.floor(Math.random() * KLEUREN.length),
            keuze: Math.floor(Math.random() * 2)
        }
    }

    function kleurVoor(data, speler) {
        return modus === 'eigen' ? EIGEN_KLEUREN[speler][data.keuze] : data.k
    }

    // ── Stenen en rooster ──
    function grootteVan(vorm) {
        return vorm === 'I' || vorm === 'O' ? 4 : vorm === 'B' ? 1 : 3
    }

    function draai(cellen, grootte) {
        return cellen.map(([x, y]) => [grootte - 1 - y, x])
    }

    function maakStuk(data, x) {
        return {
            vorm: data.vorm, k: data.k, crush: Number(data.crush) || 0, bom: !!data.bom,
            cellen: VORMEN[data.vorm].map(c => [c[0], c[1]]), x, y: 0
        }
    }

    function absoluut(stuk, dx = 0, dy = 0) {
        return stuk.cellen.map(([cx, cy]) => [stuk.x + cx + dx, stuk.y + cy + dy])
    }

    function vrijInRooster(pos) {
        for (const [x, y] of pos) {
            if (x < 0 || x >= KOL || y >= RIJ) return false
                if (y >= 0 && rooster[y][x] !== null) return false
        }
        return true
    }

    function vrijVanVriend(pos) {
        if (modus === 'versus' || !vriendStuk || !vriendStuk.cellen) return true
            const bezet = new Set(vriendStuk.cellen.map(([x, y]) => x + ',' + y))
            return pos.every(([x, y]) => !bezet.has(x + ',' + y))
    }

    function past(pos) {
        return vrijInRooster(pos) && vrijVanVriend(pos)
    }

    function naZwaartekracht(pos) {
        const perKolom = new Map()
        for (const [x, y] of pos) {
            if (!perKolom.has(x)) perKolom.set(x, [])
                perKolom.get(x).push(y)
        }
        const uit = []
        for (const [x, ys] of perKolom) {
            let y = Math.max(...ys)
            while (y + 1 < RIJ && (y + 1 < 0 || rooster[y + 1][x] === null)) y++
                for (let i = 0; i < ys.length; i++) uit.push([x, y - i])
        }
        return uit
    }

    function laatVallen() {
        for (let x = 0; x < KOL; x++) {
            let schrijf = RIJ - 1
            for (let y = RIJ - 1; y >= 0; y--) {
                if (rooster[y][x] === null) continue
                    if (schrijf !== y) {
                        rooster[schrijf][x] = rooster[y][x]
                        rooster[y][x] = null
                    }
                    schrijf--
            }
        }
    }

    function grootsteVierkant() {
        const dp = Array.from({ length: RIJ }, () => new Array(KOL).fill(0))
        let beste = null
        for (let y = 0; y < RIJ; y++) {
            for (let x = 0; x < KOL; x++) {
                const c = rooster[y][x]
                if (c === null || c === ZWART) continue   // v149: zwart hoort bij geen kleur
                    let n = 1
                    if (y > 0 && x > 0 && rooster[y - 1][x] === c && rooster[y][x - 1] === c && rooster[y - 1][x - 1] === c) {
                        n = Math.min(dp[y - 1][x], dp[y][x - 1], dp[y - 1][x - 1]) + 1
                    }
                    dp[y][x] = n
                    if (n >= 3 && (!beste || n >= beste.k)) beste = { k: n, x: x - n + 1, y: y - n + 1, kleur: c }
            }
        }
        return beste
    }

    function naarTekst(r) {
        let t = ''
        for (let y = 0; y < RIJ; y++) for (let x = 0; x < KOL; x++) t += r[y][x] === null ? '.' : r[y][x]
            return t
    }

    function uitTekst(t, r) {
        for (let y = 0; y < RIJ; y++) {
            for (let x = 0; x < KOL; x++) {
                const ch = t[y * KOL + x]
                r[y][x] = ch === '.' || ch === undefined ? null : Number(ch)
            }
        }
    }

    // ── De baas over de bak ──
    function geefSteen(speler) {
        const crush = lading[speler]
        lading[speler] = 0
        ladingStuk[speler] = crush
        const data = wachtrij.shift()
        wachtrij.push(nieuwStukData())
        const isBom = data.vorm === 'B'
        bomStuk[speler] = isBom
        bom[speler] = isBom
        return { vorm: data.vorm, k: isBom ? 0 : kleurVoor(data, speler), crush, bom: isBom }
    }

    function landInBak(speler, cellen, k, isCrush, isBom) {
        const effecten = []
        let geplaatst = cellen.map(c => [c[0], c[1]])

        // Alleen een geladen steen mag crushen, alleen een echte bom mag ontploffen
        const verdiend = ladingStuk[speler]
        if (isCrush && !verdiend) isCrush = false
            if (isBom && !bomStuk[speler]) isBom = false
                ladingStuk[speler] = 0
                bomStuk[speler] = false

                // Vegen met een geladen steen boort door alles heen en ontploft onderaan
                const straal = isBom ? (isCrush ? BOM_STRAAL + verdiend - 1 : BOM_STRAAL) : (isCrush ? verdiend : 0)

                if (isCrush) {
                    const onderste = new Map()
                    for (const [x, y] of geplaatst) onderste.set(x, Math.max(onderste.has(x) ? onderste.get(x) : -99, y))
                        let geplet = 0
                        for (const [x, yOnder] of onderste) {
                            for (let y = Math.max(0, yOnder + 1); y < RIJ; y++) {
                                if (rooster[y][x] !== null) {
                                    rooster[y][x] = null
                                    geplet++
                                }
                            }
                        }
                        const van = geplaatst
                        let d = 0
                        while (geplaatst.every(([x, y]) => y + d + 1 < RIJ && (y + d + 1 < 0 || rooster[y + d + 1][x] === null))) d++
                            geplaatst = geplaatst.map(([x, y]) => [x, y + d])
                            effecten.push({ t: 'crush', speler, geplet, van, naar: geplaatst })
                }

                let overloop = false
                if (straal > 0) {
                    let [bx, by] = geplaatst[0]
                    while (by >= 0 && rooster[by][bx] !== null) by--
                        by = Math.max(0, by)
                        let geplet = 0
                        for (let y = by - straal; y <= by + straal; y++) {
                            for (let x = bx - straal; x <= bx + straal; x++) {
                                // Rond gat in plaats van een vierkant
                                if ((x - bx) * (x - bx) + (y - by) * (y - by) > straal * straal + straal) continue
                                    if (y >= 0 && y < RIJ && x >= 0 && x < KOL && rooster[y][x] !== null) {
                                        rooster[y][x] = null
                                        geplet++
                                    }
                            }
                        }
                        effecten.push({ t: 'bom', speler, x: bx, y: by, geplet, straal })
                } else if (!isCrush) {
                    // Is een plek intussen bezet (de ander landde net eerder)? Dan schuift het blokje omhoog.
                    const landing = []
                    geplaatst.sort((a, b) => b[1] - a[1])
                    for (const [x, y0] of geplaatst) {
                        let y = y0
                        while (y >= 0 && rooster[y][x] !== null) y--
                            if (y < 0) {
                                overloop = true
                                continue
                            }
                            rooster[y][x] = k
                            landing.push([x, y])
                    }
                    effecten.push({ t: 'land', speler, cellen: landing })
                }
                laatVallen()
                const aanval = overloop ? 0 : vierkantenInBak(speler, effecten)
                if (!overloop) zwartErbij(effecten)
                // Raakt een blok de bovenkant van het speelveld? Dan is het spel voorbij.
                if (rooster[0].some(c => c !== null)) overloop = true
                    return { effecten, overloop, aanval }
    }

    /* v149: zwarte blokken. Om de ZWART_ELKE gelande stenen vallen er 1 tot 3 in willekeurige kolommen (eerst 1,
       later meer). Ze vallen tot op de stapel. */
    function zwartErbij(effecten) {
        if (!zwartAan) return
        zwartTeller++
        if (zwartTeller % ZWART_ELKE) return
        zwartGolven++
        const cellen = zwartInBak(Math.min(3, 1 + Math.floor(zwartGolven / 4)))
        if (cellen.length) effecten.push({ t: 'zwart', cellen })
    }

    /* v150: n zwarte blokken bovenop de stapel, elk in een andere kolom (zijn het er meer dan kolommen, dan een
       tweede ronde). Geeft terug waar ze terechtkwamen. Werkt op 'rooster' (ook op dat van de computer, zie opComputerVeld). */
    function zwartInBak(n) {
        const kolommen = []
        while (kolommen.length < n) {
            const ronde = []
            while (ronde.length < Math.min(n - kolommen.length, KOL)) {
                const x = Math.floor(Math.random() * KOL)
                if (!ronde.includes(x)) ronde.push(x)
            }
            kolommen.push(...ronde)
        }
        const cellen = []
        for (const x of kolommen) {
            let y = RIJ - 1
            while (y >= 0 && rooster[y][x] !== null) y--
            if (y < 0) continue
            rooster[y][x] = ZWART
            cellen.push([x, y])
        }
        return cellen
    }

    function vierkantenInBak(speler, effecten) {
        let keten = 0
        let aanval = 0
        for (let veilig = 0; veilig < 25; veilig++) {
            const v = grootsteVierkant()
            if (!v) break
                keten++
                const punten = (v.k === 3 ? 1 : (v.k - 3) * 2 + 1) * keten
                scores[speler] += punten
                aanval += v.k - 2
                for (let y = v.y; y < v.y + v.k; y++) for (let x = v.x; x < v.x + v.k; x++) rooster[y][x] = null

                    let dikte = 0
                    if (v.k >= 4) {
                        dikte = Math.floor(v.k / 2)
                        for (let y = v.y - dikte; y < v.y + v.k + dikte; y++) {
                            for (let x = v.x - dikte; x < v.x + v.k + dikte; x++) {
                                if (y >= 0 && y < RIJ && x >= 0 && x < KOL) rooster[y][x] = null
                            }
                        }
                    }

                    // Hoe groter het vlak, hoe groter de explosie bij je volgende veeg
                    let beloning = null
                    const verdiend = v.k - 1
                    if (verdiend > lading[speler]) {
                        lading[speler] = verdiend
                        beloning = verdiend
                    }
                    effecten.push({ t: 'vierkant', speler, x: v.x, y: v.y, k: v.k, kleur: v.kleur, keten, punten, dikte, beloning })
                    laatVallen()
        }
        return aanval
    }

    function hostStuurStaat(effecten) {
        spelKanaal.send({
            type: 'broadcast', event: 'bi-staat', payload: {
                rooster: naarTekst(rooster), wachtrij, scores, lading, bom, effecten
            }
        })
    }

    function stuurVeld() {
        spelKanaal.send({
            type: 'broadcast', event: 'bi-veld', payload: {
                rooster: naarTekst(rooster), score: scores[IK], lading: lading[IK], bom: bom[IK]
            }
        })
    }

    function hostEinde() {
        if (gameOver) return
            spelKanaal.send({ type: 'broadcast', event: 'bi-einde', payload: { scores } })
            toonEinde(null)
    }

    function verloren() {
        if (gameOver) return
            spelKanaal.send({ type: 'broadcast', event: 'bi-verloren', payload: { scores: scores[IK] } })
            toonEinde(true)
    }

    // Twee velden: je vriend stuurt rijen
    function krijgRijen(n) {
        if (modus !== 'versus' || gameOver || !bezig) return
            let overloop = false
            for (let i = 0; i < n; i++) {
                if (rooster[0].some(c => c !== null)) overloop = true
                    rooster.shift()
                    pop.shift()
                    const gat = Math.floor(Math.random() * KOL)
                    rooster.push(Array.from({ length: KOL }, (_, x) => (x === gat ? null : Math.floor(Math.random() * KLEUREN.length))))
                    pop.push(new Array(KOL).fill(0.8))
            }
            if (mijnStuk) {
                let m = 0
                while (!vrijInRooster(absoluut(mijnStuk)) && m++ < RIJ) mijnStuk.y--
            }
            schok(0.7)
            stoot = Math.max(stoot, 0.6)
            geluid.rommel()
            if (rooster[0].some(c => c !== null)) overloop = true
                zweef(KOL / 2, RIJ - 3, n === 1 ? vertaal('+{n} RIJ!', { n }) : vertaal('+{n} RIJEN!', { n }), '#ff4d6d', 1.1)
                stuurVeld()
                if (overloop) verloren()
    }

    // v150: een aanval van je tegenstander: rijen, of bij zwarte aanval zwarte blokken
    function krijgAanval(n) {
        n = Math.min(RIJ, Math.max(0, Math.floor(Number(n)) || 0)) // 31 dec 2026: nooit meer dan een vol veld, anders liep Stekky vast
        if (zwartAanval) krijgZwart(n * ZWART_PER_RIJ)
        else krijgRijen(n)
    }

    function krijgZwart(n) {
        if (modus !== 'versus' || gameOver || !bezig) return
        const cellen = zwartInBak(n)
        for (const [x, y] of cellen) {
            pop[y][x] = 1
            spat(x, y, '#8a8aa0', 1.4)
        }
        if (mijnStuk) {
            let m = 0
            while (!vrijInRooster(absoluut(mijnStuk)) && m++ < RIJ) mijnStuk.y--
        }
        schok(0.6)
        stoot = Math.max(stoot, 0.5)
        geluid.rommel()
        zweef(KOL / 2, RIJ - 3, vertaal('+{n} ⬛!', { n }), '#b9b9cc', 1.1)
        stuurVeld()
        if (cellen.length < n || rooster[0].some(c => c !== null)) verloren()
    }

    // De tekst bij je eigen aanval
    function aanvalTekst(n) {
        if (zwartAanval) return vertaal('AANVAL! {n} ⬛', { n: n * ZWART_PER_RIJ })
        return n === 1 ? vertaal('AANVAL! {n} rij', { n }) : vertaal('AANVAL! {n} rijen', { n })
    }

    // ── De computer (v150) ──
    // Even het veld van de computer gebruiken: dan werken landInBak, geefSteen en zwartInBak op zijn bak.
    function opComputerVeld(fn) {
        const eigen = [rooster, wachtrij, zwartTeller, zwartGolven]
        rooster = pc.rooster
        wachtrij = pc.wachtrij
        zwartTeller = pc.zt
        zwartGolven = pc.zg
        try {
            return fn()
        } finally {
            pc.wachtrij = wachtrij
            pc.zt = zwartTeller
            pc.zg = zwartGolven
            ;[rooster, wachtrij, zwartTeller, zwartGolven] = eigen
        }
    }

    function pcCellen(stuk, dx = 0, dy = 0) {
        return stuk.cellen.map(([cx, cy]) => [stuk.x + cx + dx, stuk.y + cy + dy])
    }

    function pcVrij(pos) {
        for (const [x, y] of pos) {
            if (x < 0 || x >= KOL || y >= RIJ) return false
            if (y >= 0 && pc.rooster[y][x] !== null) return false
        }
        return true
    }

    function toonPcStuk() {
        const s = pc && pc.stuk
        vriendStuk = s ? { cellen: pcCellen(s), k: s.k, crush: s.crush, bom: s.bom } : null
    }

    function pcVerloren() {
        if (gameOver) return
        pc.stuk = null
        toonEinde(false)
    }

    function pcUpdate(dt) {
        pc.timer -= dt
        // Meerdere stapjes in één beeldje als dat moet (snel vallen gaat zo even snel op elk scherm)
        let veilig = 0
        while (pc && pc.timer <= 0 && !gameOver && veilig++ < 40) pcStap()
    }

    function pcStap() {
        const n = PC_NIVEAUS[pcNiveau] || PC_NIVEAUS.normaal
        // Net als jouw stenen gaat de computer na een tijdje sneller (tot twee keer zo snel)
        const sneller = Math.max(0.5, 1 - (nu() - starttijd) / 60000 * 0.08)
        const s = pc.stuk
        if (!s) {
            const data = opComputerVeld(() => geefSteen(ANDER))
            const stuk = maakStuk(data, Math.round(KOL / 2) - 2)
            if (!pcVrij(pcCellen(stuk))) {
                pcVerloren()
                return
            }
            pc.stuk = stuk
            pc.zet = kiesZet(pc.rooster, { vorm: stuk.vorm, cellen: VORMEN[stuk.vorm], grootte: grootteVan(stuk.vorm), k: stuk.k, bom: stuk.bom, crush: stuk.crush }, pcNiveau)
            pc.fase = 'denk'
            pc.timer += n.denk * sneller
        } else if (pc.fase === 'denk') {
            if (pc.zet && pc.zet.draai) {
                const doel = draaiingen(VORMEN[s.vorm], grootteVan(s.vorm), s.vorm)[pc.zet.draai]
                for (const [kx, ky] of [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1]]) {
                    if (pcVrij(doel.map(([cx, cy]) => [s.x + cx + kx, s.y + cy + ky]))) {
                        s.cellen = doel
                        s.x += kx
                        s.y += ky
                        break
                    }
                }
            }
            pc.fase = 'schuif'
            pc.timer += n.stap * sneller
        } else if (pc.fase === 'schuif') {
            const doelX = pc.zet ? pc.zet.x : s.x
            const dx = Math.sign(doelX - s.x)
            if (dx && pcVrij(pcCellen(s, dx, 0))) {
                s.x += dx
                pc.timer += n.stap * sneller
            } else {
                pc.fase = 'val'
                pc.timer += n.val * sneller
            }
        } else {
            if (pc.zet && pc.zet.crush && s.crush) {
                pcLand(true)
                return
            }
            if (pcVrij(pcCellen(s, 0, 1))) {
                s.y++
                pc.timer += n.val * sneller
            } else {
                pcLand(false)
                return
            }
        }
        toonPcStuk()
    }

    function pcLand(isCrush) {
        const n = PC_NIVEAUS[pcNiveau] || PC_NIVEAUS.normaal
        const s = pc.stuk
        const cellen = pcCellen(s)
        pc.stuk = null
        pc.zet = null
        vriendStuk = null
        pc.timer = Math.max(pc.timer, 0) + n.pauze
        pc.geland++
        const r = opComputerVeld(() => landInBak(ANDER, cellen, s.k, isCrush, s.bom))
        if (r.effecten.some(e => e.t === 'bom' || e.t === 'crush')) geluid.land(0.5)
        if (r.aanval > 0) krijgAanval(r.aanval)
        if (r.overloop) pcVerloren()
    }

    // Jij valt de computer aan
    function pcKrijgAanval(n) {
        if (!pc || gameOver) return
        let overloop = false
        if (zwartAanval) {
            const wil = n * ZWART_PER_RIJ
            if (opComputerVeld(() => zwartInBak(wil)).length < wil) overloop = true
        } else {
            for (let i = 0; i < n; i++) {
                if (pc.rooster[0].some(c => c !== null)) overloop = true
                pc.rooster.shift()
                const gat = Math.floor(Math.random() * KOL)
                pc.rooster.push(Array.from({ length: KOL }, (_, x) => (x === gat ? null : Math.floor(Math.random() * KLEUREN.length))))
            }
        }
        if (pc.stuk) {
            let m = 0
            while (!pcVrij(pcCellen(pc.stuk)) && m++ < RIJ) pc.stuk.y--
            toonPcStuk()
        }
        if (overloop || pc.rooster[0].some(c => c !== null)) pcVerloren()
    }

    // ── Eigen steen ──
    function vraagSteen() {
        if (mijnStuk || wachtOpSteen || gameOver) return
            wachtOpSteen = true
            if (isBaas()) {
                const data = geefSteen(IK)
                if (modus === 'versus') stuurVeld()
                    else hostStuurStaat([])
                        ontvangSteen(data)
            } else {
                vraagNr++
                vraagTijd = nu()
                spelKanaal.send({ type: 'broadcast', event: 'bi-vraag', payload: { n: vraagNr } })
            }
    }

    function ontvangSteen(data) {
        wachtOpSteen = false
        if (gameOver) return
            const voorkeur = modus === 'versus' ? Math.round(KOL / 2) - 2
            : IK === 0 ? Math.round(KOL * 0.25) - 2 : Math.round(KOL * 0.75) - 2
            const volgorde = [voorkeur]
            for (let d = 1; d < KOL; d++) volgorde.push(voorkeur - d, voorkeur + d)
                let doorVriend = false
                for (const x of volgorde) {
                    const stuk = maakStuk(data, x)
                    const pos = absoluut(stuk)
                    if (!vrijInRooster(pos)) continue
                        if (!vrijVanVriend(pos)) {
                            doorVriend = true
                            continue
                        }
                        mijnStuk = stuk
                        valTimer = 0
                        lockTimer = 0
                        if (stuk.bom) {
                            geluid.crushKlaar()
                            meld(stuk.crush ? vertaal('💣⚡ Bom én geladen! Veeg omlaag voor een extra grote knal')
                            : vertaal('💣 Bom! Waar hij landt, ontploft hij'))
                        } else if (stuk.crush) {
                            geluid.crushKlaar()
                            meld(vertaal('⚡ Geladen (explosie {n})! Veeg snel omlaag', { n: stuk.crush }))
                        }
                        stuurStuk()
                        return
                }
                if (doorVriend) {
                    wachtendeData = data
                    spawnWacht = 200
                    return
                }
                // Er past nergens meer een steen
                if (modus === 'versus') verloren()
                    else if (benIkHost) hostEinde()
                        else spelKanaal.send({ type: 'broadcast', event: 'bi-vol', payload: {} })
    }

    function meld(tekst) {
        statusEl.textContent = tekst
        setTimeout(() => {
            if (statusEl.textContent === tekst) statusEl.textContent = ''
        }, 2600)
    }

    function stuurStuk() {
        laatsteStukSync = nu()
        spelKanaal.send({
            type: 'broadcast', event: 'bi-stuk',
            payload: mijnStuk ? { cellen: absoluut(mijnStuk), k: mijnStuk.k, crush: mijnStuk.crush, bom: mijnStuk.bom } : { cellen: null }
        })
    }

    function landLokaal(isCrush) {
        const cellen = absoluut(mijnStuk)
        const k = mijnStuk.k
        const isBom = mijnStuk.bom
        mijnStuk = null
        spawnWacht = 140
        stuurStuk()
        if (isBaas()) {
            const r = landInBak(IK, cellen, k, isCrush, isBom)
            speelEffecten(r.effecten)
            if (modus === 'versus') {
                if (r.aanval > 0) {
                    if (pcNiveau) pcKrijgAanval(r.aanval)
                    else spelKanaal.send({ type: 'broadcast', event: 'bi-aanval', payload: { rijen: r.aanval } })
                    zweef(KOL / 2, 3, aanvalTekst(r.aanval), VRIEND_KLEUR, 0.9)
                    geluid.aanval()
                }
                stuurVeld()
                if (r.overloop) verloren()
            } else {
                hostStuurStaat(r.effecten)
                if (r.overloop) hostEinde()
            }
        } else {
            // Alvast tonen tot de host antwoordt (niet bij Crush of een bom)
            if (!isCrush && !isBom) for (const [x, y] of cellen) if (y >= 0 && rooster[y][x] === null) rooster[y][x] = k
                spelKanaal.send({ type: 'broadcast', event: 'bi-land', payload: { cellen, k, crush: isCrush, bom: isBom } })
        }
    }

    function beweeg(dx, dy) {
        if (!mijnStuk || !bezig) return false
            if (!past(absoluut(mijnStuk, dx, dy))) return false
                mijnStuk.x += dx
                mijnStuk.y += dy
                if (dx) {
                    geluid.schuif()
                    lockTimer = Math.min(lockTimer, LOCK_MS * 0.5)
                }
                if (dy) valTimer = 0
                    return true
    }

    function draaiStuk() {
        const s = mijnStuk
        if (!s || !bezig || s.vorm === 'O' || s.vorm === 'B') return
            const nieuw = draai(s.cellen, grootteVan(s.vorm))
            for (const [kx, ky] of [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1]]) {
                const pos = nieuw.map(([cx, cy]) => [s.x + cx + kx, s.y + cy + ky])
                if (past(pos)) {
                    s.cellen = nieuw
                    s.x += kx
                    s.y += ky
                    lockTimer = Math.min(lockTimer, LOCK_MS * 0.5)
                    geluid.draai()
                    return
                }
            }
    }

    function hardeVal() {
        if (!mijnStuk || !bezig) return
            let d = 0
            while (past(absoluut(mijnStuk, 0, d + 1))) d++
                mijnStuk.y += d
                if (d > 2) schok(Math.min(0.2 + d * 0.035, 0.6))
                    geluid.land(Math.min(1, 0.2 + d / 14))
                    landLokaal(false)
    }

    function crushOfVal() {
        if (!mijnStuk || !bezig) return
            if (mijnStuk.crush) {
                // Meteen voelbaar, ook voordat de host antwoordt
                schok(1)
                stoot = 1
                landLokaal(true)
            } else {
                hardeVal()
            }
    }

    // ── Effecten ──
    function schok(kracht) {
        schud = Math.min(1, schud + kracht)
    }

    function spat(x, y, kleur, kracht) {
        for (let i = 0; i < 5; i++) {
            const hoek = Math.random() * Math.PI * 2
            const snel = (2 + Math.random() * 6) * kracht
            deeltjes.push({ x: x + 0.5, y: y + 0.5, vx: Math.cos(hoek) * snel, vy: Math.sin(hoek) * snel - 3, leven: 1, kleur, grootte: 0.18 + Math.random() * 0.22 })
        }
    }

    function zweef(x, y, tekst, kleur, schaal) {
        teksten.push({ x, y, tekst, kleur, schaal, leven: 1 })
    }

    function midden(pos) {
        let sx = 0, sy = 0
        for (const [x, y] of pos) {
            sx += x + 0.5
            sy += y + 0.5
        }
        return { x: sx / Math.max(1, pos.length), y: sy / Math.max(1, pos.length) }
    }

    function speelEffecten(effecten) {
        for (const e of effecten) {
            const spelerKleur = SPELER_KLEUR[e.speler]
            if (e.t === 'land') {
                for (const [x, y] of e.cellen) if (y >= 0 && y < RIJ) pop[y][x] = 1
            } else if (e.t === 'crush') {
                const m = midden(e.naar)
                for (const [x, y] of e.van) {
                    for (let yy = Math.max(0, y); yy < m.y + 1; yy += 0.6) {
                        deeltjes.push({ x: x + Math.random(), y: yy, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 3, leven: 0.7, kleur: CRUSH_KLEUR, grootte: 0.14 })
                    }
                }
                zweef(m.x, m.y - 1.5, e.geplet ? vertaal('CRUSH! {n} weg', { n: e.geplet }) : 'CRUSH!', spelerKleur, 1.15)
                ringen.push({ x: m.x, y: m.y, max: 6, kleur: '#ffffff', leven: 1 })
                schok(1)
                stoot = 1
                flits = { kleur: CRUSH_KLEUR, a: 0.3 }
                geluid.crush()
            } else if (e.t === 'bom') {
                const cx = e.x + 0.5, cy = e.y + 0.5
                for (let i = 0; i < 120; i++) {
                    const hoek = Math.random() * Math.PI * 2
                    const snel = 6 + Math.random() * 26
                    deeltjes.push({ x: cx, y: cy, vx: Math.cos(hoek) * snel, vy: Math.sin(hoek) * snel - 6, leven: 1, kleur: Math.random() < 0.4 ? BOM_KLEUR : Math.random() < 0.7 ? '#ffd23f' : '#ffffff', grootte: 0.25 + Math.random() * 0.45 })
                }
                const straal = e.straal || BOM_STRAAL
                ringen.push({ x: cx, y: cy, max: straal * 2 + 9, kleur: BOM_KLEUR, leven: 1 })
                ringen.push({ x: cx, y: cy, max: straal * 2 + 5, kleur: '#ffd23f', leven: 1 })
                ringen.push({ x: cx, y: cy, max: straal * 2 + 2, kleur: '#ffffff', leven: 1 })
                zweef(cx, cy - 1.2, e.geplet ? vertaal('BOEM! {n} weg', { n: e.geplet }) : vertaal('BOEM!'), BOM_KLEUR, 2.1)
                flits = { kleur: '#ffffff', a: 0.7 }
                setTimeout(() => { flits = { kleur: BOM_KLEUR, a: 0.5 } }, 90)
                schok(1)
                stoot = 1.6
                geluid.bom()
            } else if (e.t === 'zwart') {
                for (const [x, y] of e.cellen) {
                    if (y >= 0 && y < RIJ) pop[y][x] = 1
                    spat(x, y, '#8a8aa0', 1)
                }
                zweef(KOL / 2, 2.5, e.cellen.length === 1 ? vertaal('⬛ Zwart blok!') : vertaal('⬛ {n} zwarte blokken!', { n: e.cellen.length }), '#b9b9cc', 0.8)
                geluid.rommel()
            } else if (e.t === 'vierkant') {
                const kleur = KLEUREN[e.kleur]
                const cx = e.x + e.k / 2, cy = e.y + e.k / 2
                for (let y = e.y; y < e.y + e.k; y++) for (let x = e.x; x < e.x + e.k; x++) spat(x, y, kleur.licht, 1)
                    flits = { kleur: kleur.basis, a: e.k >= 4 ? 0.42 : 0.22 }
                    ringen.push({ x: cx, y: cy, max: e.k * 0.9, kleur: kleur.basis, leven: 1 })
                    zweef(cx, cy, e.punten === 1 ? vertaal('+{n} PUNT!', { n: e.punten }) : vertaal('+{n} PUNTEN!', { n: e.punten }), kleur.basis, e.k >= 4 ? 1.35 : 1)
                    if (modus !== 'versus') zweef(cx, cy + 1.3, e.speler === IK ? vertaal('Jij') : vriendNaam, spelerKleur, 0.7)
                        if (e.keten > 1) zweef(cx, cy + 2.5, vertaal('KETTING x{n}', { n: e.keten }), '#ffffff', 0.85)
                            geluid.vierkant(e.kleur, e.keten)
                            if (e.dikte > 0) {
                                for (let i = 0; i < 24; i++) spat(e.x - e.dikte + Math.random() * (e.k + e.dikte * 2), e.y - e.dikte + Math.random() * (e.k + e.dikte * 2), '#ffffff', 2)
                                    ringen.push({ x: cx, y: cy, max: e.k + e.dikte * 2 + 1, kleur: '#ffffff', leven: 1 })
                                    zweef(cx, cy - 1.6, vertaal('SCHOKGOLF!'), '#ffffff', 1.5)
                                    geluid.schokgolf(e.k)
                                    schok(1)
                            } else {
                                ringen.push({ x: cx, y: cy, max: e.k + 1.5, kleur: 'rgba(255,255,255,0.7)', leven: 1 })
                                schok(0.35)
                            }
                            if (e.beloning) {
                                zweef(cx, cy + 3.6, vertaal('VOLGENDE VEEG: EXPLOSIE {n}', { n: e.beloning }), CRUSH_KLEUR, 0.85)
                                if (e.speler === IK) geluid.ontgrendeld()
                            }
            }
        }
    }

    // ── Spellus ──
    function update(dt) {
        const interval = Math.max(170, 760 - ((nu() - starttijd) / 1000) * 5)

        if (!mijnStuk) {
            if (wachtendeData) {
                spawnWacht -= dt
                if (spawnWacht <= 0) {
                    const data = wachtendeData
                    wachtendeData = null
                    ontvangSteen(data)
                }
            } else if (wachtOpSteen) {
                // Geen antwoord van de host? Opnieuw vragen.
                if (!isBaas() && nu() - vraagTijd > 1500) {
                    vraagTijd = nu()
                    spelKanaal.send({ type: 'broadcast', event: 'bi-vraag', payload: { n: vraagNr } })
                }
            } else {
                spawnWacht -= dt
                if (spawnWacht <= 0) vraagSteen()
            }
        } else if (!past(absoluut(mijnStuk, 0, 1))) {
            lockTimer += dt
            if (lockTimer >= LOCK_MS) {
                // Ligt hij alleen op de steen van je vriend? Dan nog even wachten.
                if (vrijInRooster(absoluut(mijnStuk, 0, 1))) lockTimer = LOCK_MS * 0.6
                    else {
                        geluid.land(0.15)
                        landLokaal(false)
                    }
            }
        } else {
            lockTimer = 0
            valTimer += dt
            if (valTimer >= interval) {
                valTimer = 0
                mijnStuk.y++
            }
        }

        if (nu() - laatsteStukSync > 100) stuurStuk()
        if (pc && !gameOver) pcUpdate(dt)
    }

    function updateEffecten(dt) {
        const s = dt / 1000
        if (mijnStuk && (mijnStuk.crush || mijnStuk.bom) && Math.random() < dt / 60) {
            const cellen = absoluut(mijnStuk)
            const [x, y] = cellen[Math.floor(Math.random() * cellen.length)]
            deeltjes.push({ x: x + Math.random(), y: y + Math.random(), vx: (Math.random() - 0.5) * 4, vy: -1 - Math.random() * 3, leven: 0.6, kleur: mijnStuk.bom ? BOM_KLEUR : CRUSH_KLEUR, grootte: 0.12 })
        }
        schud = Math.max(0, schud - s * 1.8)
        stoot = Math.max(0, stoot - s * 1.6)
        if (flits) {
            flits.a -= s * 2.2
            if (flits.a <= 0) flits = null
        }
        for (let y = 0; y < RIJ; y++) for (let x = 0; x < KOL; x++) if (pop[y][x] > 0) pop[y][x] = Math.max(0, pop[y][x] - s * 5)
            for (const d of deeltjes) {
                d.vy += 18 * s
                d.x += d.vx * s
                d.y += d.vy * s
                d.leven -= s * 1.4
            }
            deeltjes = deeltjes.filter(d => d.leven > 0)
            if (deeltjes.length > 600) deeltjes.splice(0, deeltjes.length - 600)
                for (const r of ringen) r.leven -= s * 2.2
                    ringen = ringen.filter(r => r.leven > 0)
                    for (const t of teksten) {
                        t.leven -= s * 0.9
                        t.y -= s * 1.2
                    }
                    teksten = teksten.filter(t => t.leven > 0)
    }

    function lus(t) {
        if (!isActief()) {
            opruimen()
            return
        }
        const dt = Math.min(50, t - (laatste || t))
        laatste = t
        if (bezig && !gameOver) update(dt)
            updateEffecten(dt)
            teken()
            animFrame = requestAnimationFrame(lus)
            window._spelAnimFrame = animFrame
    }

    // ── Spelvorm kiezen, starten en eindigen ──
    const SPELVORMEN = [
        { modus: 'samen', titel: vertaal('Gedeelde bak'), uitleg: vertaal('Samen in één bak, gemengde kleuren') },
        { modus: 'eigen', titel: vertaal('Gedeelde bak, eigen kleuren'), uitleg: vertaal('Jij koraal en amber, {naam} mint en blauw', { naam: vriendNaam }) },
        { modus: 'versus', titel: vertaal('Twee velden'), uitleg: vertaal('Ieder een eigen bak. Vierkanten sturen rijen naar je vriend') },
        // v150
        { modus: 'versus', zwartAanval: true, titel: vertaal('Twee velden, zwarte aanval'), uitleg: vertaal('Ieder een eigen bak. Vierkanten sturen zwarte blokken naar je vriend') }
    ]

    function naamVan(m) {
        const extra = zwartAan ? ' ⬛' : ''
        if (pcNiveau) return vertaal('Tegen de computer') + ' ' + PC_EMOJI[pcNiveau] + (zwartAanval ? ' 🎯' : '') + extra
        if (solo) return 'Block It' + extra
        const v = SPELVORMEN.find(s => s.modus === m && !!s.zwartAanval === (m === 'versus' && zwartAanval))
        return v ? v.titel + extra : ''
    }

    /* v149: de schakelaar voor zwarte blokken en de knop voor de uitleg, onder elkaar in het menu */
    const KNOP2_STIJL = 'background:rgba(255,255,255,0.12);border:none;border-radius:10px;padding:8px 14px;color:white;font-weight:600;cursor:pointer;text-align:left;'
    function zwartKnop() {
        const knop = document.createElement('button')
        knop.className = 'bi-zwartknop'
        knop.style.cssText = KNOP2_STIJL
        const teken = () => {
            knop.innerHTML = '<div style="font-size:14px;">' + htmlVeilig(zwartAan ? vertaal('⬛ Zwarte blokken: AAN') : vertaal('⬛ Zwarte blokken: UIT')) + '</div>'
                + '<div style="font-size:11px;font-weight:500;opacity:0.75;">' + htmlVeilig(vertaal('Ze vallen erbij en gaan alleen weg door een explosie')) + '</div>'
            knop.style.outline = zwartAan ? '2px solid #ff4d6d' : 'none'
        }
        knop.onclick = () => {
            zwartAan = !zwartAan
            try { localStorage.setItem('bi-zwart', zwartAan ? 'aan' : 'uit') } catch (e) {}
            teken()
        }
        teken()
        return knop
    }
    /* v150: tegen de computer: wat je vierkanten sturen (rijen of zwarte blokken) */
    function aanvalKnop() {
        const knop = document.createElement('button')
        knop.className = 'bi-aanvalknop'
        knop.style.cssText = KNOP2_STIJL
        const teken = () => {
            knop.innerHTML = '<div style="font-size:14px;">' + htmlVeilig(zwartAanval ? vertaal('🎯 Aanval: zwarte blokken') : vertaal('🎯 Aanval: rijen')) + '</div>'
                + '<div style="font-size:11px;font-weight:500;opacity:0.75;">' + htmlVeilig(vertaal('Wat je vierkanten naar je tegenstander sturen')) + '</div>'
            knop.style.outline = zwartAanval ? '2px solid #ff4d6d' : 'none'
        }
        knop.onclick = () => {
            zwartAanval = !zwartAanval
            try { localStorage.setItem('bi-pc-aanval', zwartAanval ? 'zwart' : 'rijen') } catch (e) {}
            teken()
        }
        teken()
        return knop
    }
    function uitlegKnop() {
        const knop = document.createElement('button')
        knop.style.cssText = KNOP2_STIJL + 'text-align:center;'
        knop.textContent = vertaal('❓ Hoe speel je Block It?')
        knop.onclick = () => toonUitleg()
        return knop
    }
    /* alleen spelen: kiezen tussen gewoon en zwarte blokken */
    /* v149: de uitleg. Zes korte pagina's, elk met een plaatje van een stukje bak (met dezelfde blokjes als in het spel).
       Rooster: '.' leeg, 0-3 een kleur, 9 zwart, B een bom. kader = [x, y, grootte] wordt omlijnd. */
    const UITLEG = [
        { titel: vertaal('1. Stenen besturen'), tekst: vertaal('Veeg naar links of rechts om de steen te schuiven. Tik om hem te draaien. Veeg snel omlaag en hij valt meteen. Met toetsen: pijltjes schuiven, pijltje omhoog draait, spatie laat vallen.'),
          rooster: ['..111..', '...1...', '.......', '.......', '2...300', '22.3300'], pijlen: true },
        { titel: vertaal('2. Vierkanten maken'), tekst: vertaal('Maak een vierkant van minstens 3 bij 3 blokjes in één kleur. Het verdwijnt en je krijgt punten. Valt er daarna meteen nog een vierkant, dan is het een ketting: dubbele punten.'),
          rooster: ['.......', '.......', '.000...', '.0003..', '.00033.', '2211332'], kader: [1, 2, 3] },
        { titel: vertaal('3. Groot vierkant = explosie'), tekst: vertaal('Een vierkant van 4 bij 4 of groter geeft een schokgolf: ook de blokjes eromheen gaan weg. Je volgende steen is dan geladen ⚡. Veeg hem snel omlaag: hij boort door alles heen en ontploft onderaan.'),
          rooster: ['.......', '.2222..', '.2222..', '.22221.', '.22221.', '3300113'], kader: [1, 1, 4] },
        { titel: vertaal('4. Bommen 💣'), tekst: vertaal('Soms krijg je een bom. Waar hij landt, ontploft hij en maakt hij een rond gat in je stapel. Handig als je bak te vol raakt.'),
          rooster: ['...B...', '.......', '1..2..3', '12.2.33', '1102233', '1002203'] },
        { titel: vertaal('5. Zwarte blokken ⬛'), tekst: vertaal('In de spelvorm Zwarte blokken vallen er om de paar stenen zwarte blokken in je bak. Ze horen bij geen kleur, dus ze tellen nooit mee in een vierkant. Ze gaan alleen weg door een explosie: een bom, een geladen steen, of de schokgolf van een vierkant van 4 bij 4.'),
          rooster: ['..B....', '.......', '9..9...', '19.2.9.', '1192933', '9102209'] },
        { titel: vertaal('6. Einde en spelvormen'), tekst: vertaal('Raakt je stapel de bovenkant, dan is het spel voorbij. Samen spelen kan in één gedeelde bak, of met twee velden: dan stuurt elk vierkant van jou rijen naar je vriend (of zwarte blokken, bij zwarte aanval). Alleen kun je ook tegen de computer spelen: makkelijk, normaal of moeilijk.'),
          rooster: ['..3....', '.13.2..', '1132290', '1932201', '1102233', '9102203'], grens: true }
    ]
    let uitlegEl = null
    function toonUitleg(start = 0) {
        if (uitlegEl) uitlegEl.remove()
        uitlegEl = document.createElement('div')
        uitlegEl.className = 'bi-uitleg'
        uitlegEl.style.cssText = 'position:fixed;inset:0;z-index:10050;background:rgba(10,4,26,0.92);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;font-family:' + FONT + ';'
        uitlegEl.innerHTML = `<div style="width:min(360px,100%);background:#1d1140;border:1px solid rgba(198,184,255,0.3);border-radius:16px;padding:16px;box-sizing:border-box;color:white;display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;"><b class="bi-u-titel" style="font-size:16px;"></b>
              <button class="bi-u-sluit" aria-label="${htmlVeilig(vertaal('Sluiten'))}" style="background:none;border:none;color:white;font-size:20px;cursor:pointer;">✕</button></div>
            <canvas class="bi-u-plaat" style="align-self:center;border-radius:10px;"></canvas>
            <div class="bi-u-tekst" style="font-size:13px;line-height:1.5;opacity:0.9;min-height:96px;"></div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <button class="bi-u-terug" style="${KNOP2_STIJL}text-align:center;">${htmlVeilig(vertaal('← Terug'))}</button>
              <span class="bi-u-nr" style="font-size:12px;opacity:0.6;"></span>
              <button class="bi-u-verder" style="${KNOP_STIJL}text-align:center;"></button></div></div>`
        inhoud.appendChild(uitlegEl)
        let blad = start
        const plaat = uitlegEl.querySelector('.bi-u-plaat'), pc = plaat.getContext('2d')
        const sluit = () => {
            if (uitlegEl) { uitlegEl.remove(); uitlegEl = null }
            try { localStorage.setItem('bi-uitleg', 'gezien') } catch (e) {}
        }
        const tekenBlad = () => {
            const u = UITLEG[blad]
            uitlegEl.querySelector('.bi-u-titel').textContent = u.titel
            uitlegEl.querySelector('.bi-u-tekst').textContent = u.tekst
            uitlegEl.querySelector('.bi-u-nr').textContent = (blad + 1) + ' / ' + UITLEG.length
            uitlegEl.querySelector('.bi-u-terug').style.visibility = blad ? 'visible' : 'hidden'
            uitlegEl.querySelector('.bi-u-verder').textContent = blad === UITLEG.length - 1 ? vertaal('Spelen!') : vertaal('Verder →')
            const c = 30, kol = u.rooster[0].length, rij = u.rooster.length
            const dpr = Math.min(window.devicePixelRatio || 1, 2)
            plaat.width = Math.round((kol * c + 12) * dpr); plaat.height = Math.round((rij * c + 12) * dpr)
            plaat.style.width = (kol * c + 12) + 'px'; plaat.style.height = (rij * c + 12) + 'px'
            pc.setTransform(dpr, 0, 0, dpr, 0, 0)
            pc.fillStyle = 'rgba(8,4,22,0.85)'; pc.fillRect(0, 0, kol * c + 12, rij * c + 12)
            if (u.grens) { pc.fillStyle = '#ff4d6d'; pc.fillRect(6, 4, kol * c, 3) }
            u.rooster.forEach((r, y) => [...r].forEach((t, x) => {
                if (t === '.') return
                if (t === 'B') tekenBom(6 + x * c, 6 + y * c, c, pc)
                else tekenBlok(6 + x * c, 6 + y * c, c, Number(t), 1, 1, pc)
            }))
            if (u.kader) {
                const [x, y, k] = u.kader
                pc.strokeStyle = '#ffffff'; pc.lineWidth = 3; pc.setLineDash([6, 4])
                pc.strokeRect(6 + x * c - 1, 6 + y * c - 1, k * c + 2, k * c + 2); pc.setLineDash([])
            }
            if (u.pijlen) {
                pc.fillStyle = '#ffe066'; pc.font = 'bold 22px ' + FONT; pc.textAlign = 'center'; pc.textBaseline = 'middle'
                pc.fillText('←', 6 + 0.9 * c, 6 + 0.6 * c); pc.fillText('→', 6 + 6.1 * c, 6 + 0.6 * c); pc.fillText('↓', 6 + 3.5 * c, 6 + 2.6 * c); pc.fillText('↻', 6 + 5 * c, 6 + 1.6 * c)
            }
        }
        uitlegEl.querySelector('.bi-u-sluit').onclick = sluit
        uitlegEl.querySelector('.bi-u-terug').onclick = () => { if (blad > 0) { blad--; tekenBlad() } }
        uitlegEl.querySelector('.bi-u-verder').onclick = () => { if (blad < UITLEG.length - 1) { blad++; tekenBlad() } else sluit() }
        uitlegEl.addEventListener('pointerdown', e => e.stopPropagation())
        tekenBlad()
    }

    function toonSoloKeuze() {
        clearInterval(aftelInterval)
        verwijderKnoppen()
        pcNiveau = null
        zwartAanval = false
        vriendNaam = vertaal('Record')
        resetStaat(null)
        resize()
        keuzeEl.innerHTML = ''
        keuzeEl.style.display = 'flex'
        statusEl.textContent = vertaal('Kies een spelvorm')
        for (const [z, titel, uitleg] of [[false, vertaal('Gewoon'), vertaal('Maak vierkanten van één kleur')],
                                         [true, vertaal('⬛ Zwarte blokken'), vertaal('Ze vallen erbij en gaan alleen weg door een explosie')]]) {
            const knop = document.createElement('button')
            knop.style.cssText = KNOP_STIJL
            knop.innerHTML = '<div style="font-size:15px;">' + htmlVeilig(titel) + '</div><div style="font-size:11px;font-weight:500;opacity:0.75;">' + htmlVeilig(uitleg) + '</div>'
            knop.onclick = () => {
                zwartAan = z
                try { localStorage.setItem('bi-zwart', z ? 'aan' : 'uit') } catch (e) {}
                beginSpel('versus')
            }
            keuzeEl.appendChild(knop)
        }
        const pcKnop = document.createElement('button')   // v150
        pcKnop.className = 'bi-pcknop'
        pcKnop.style.cssText = KNOP_STIJL
        pcKnop.innerHTML = '<div style="font-size:15px;">' + htmlVeilig(vertaal('🤖 Tegen de computer')) + '</div><div style="font-size:11px;font-weight:500;opacity:0.75;">'
            + htmlVeilig(vertaal('Twee velden: wie houdt het langst vol?')) + '</div>'
        pcKnop.onclick = () => toonPcKeuze()
        keuzeEl.appendChild(pcKnop)
        keuzeEl.appendChild(uitlegKnop())
    }

    /* v150: tegen de computer: zwarte blokken aan/uit, wat je aanval stuurt, en het niveau (dat start meteen) */
    function toonPcKeuze() {
        verwijderKnoppen()
        keuzeEl.innerHTML = ''
        keuzeEl.style.display = 'flex'
        statusEl.textContent = vertaal('🤖 Tegen de computer: kies een niveau')
        try { zwartAanval = localStorage.getItem('bi-pc-aanval') === 'zwart' } catch (e) {}
        let vorige = 'normaal'
        try { vorige = localStorage.getItem('bi-pc-niveau') || 'normaal' } catch (e) {}
        keuzeEl.appendChild(zwartKnop())
        keuzeEl.appendChild(aanvalKnop())
        const UITLEG_NIVEAU = {
            makkelijk: [vertaal('Makkelijk'), vertaal('Rustig, en maakt soms een foutje')],
            normaal: [vertaal('Normaal'), vertaal('Een goede tegenstander')],
            moeilijk: [vertaal('Moeilijk'), vertaal('Snel en slim. Lukt het jou?')]
        }
        for (const niveau of PC_NIVEAU_NAMEN) {
            const [titel, uitleg] = UITLEG_NIVEAU[niveau]
            const knop = document.createElement('button')
            knop.className = 'bi-niveau'
            knop.dataset.niveau = niveau
            knop.style.cssText = KNOP_STIJL + (niveau === vorige ? 'outline:2px solid #ffffff;' : '')
            knop.innerHTML = '<div style="font-size:15px;">' + PC_EMOJI[niveau] + ' ' + htmlVeilig(titel) + '</div><div style="font-size:11px;font-weight:500;opacity:0.75;">' + htmlVeilig(uitleg) + '</div>'
            knop.onclick = () => {
                try { localStorage.setItem('bi-pc-niveau', niveau) } catch (e) {}
                pcNiveau = niveau
                vriendNaam = vertaal('Computer')
                beginSpel('versus')
            }
            keuzeEl.appendChild(knop)
        }
        const terug = document.createElement('button')
        terug.style.cssText = KNOP2_STIJL + 'text-align:center;'
        terug.textContent = vertaal('← Terug')
        terug.onclick = () => toonSoloKeuze()
        keuzeEl.appendChild(terug)
    }

    function toonKeuze() {
        clearInterval(aftelInterval)
        verwijderKnoppen()
        resetStaat(null)
        resize()
        keuzeEl.innerHTML = ''
        keuzeEl.style.display = 'flex'
        if (!vriendAanwezig) {
            statusEl.textContent = vertaal('⏳ Wachten tot {naam} in het spel zit...', { naam: vriendNaam })
            keuzeEl.appendChild(uitlegKnop())
            return
        }
        if (benIkHost) {
            statusEl.textContent = vertaal('Kies een spelvorm')
            keuzeEl.appendChild(zwartKnop())
            for (const v of SPELVORMEN) {
                const knop = document.createElement('button')
                knop.style.cssText = KNOP_STIJL
                knop.innerHTML = '<div style="font-size:15px;">' + htmlVeilig(v.titel) + '</div><div style="font-size:11px;font-weight:500;opacity:0.75;">' + htmlVeilig(v.uitleg) + '</div>'
                knop.onclick = () => {
                    zwartAanval = !!v.zwartAanval   // v150
                    spelKanaal.send({ type: 'broadcast', event: 'bi-modus', payload: { modus: v.modus, zwart: zwartAan, zwartAanval } })
                    beginSpel(v.modus)
                }
                keuzeEl.appendChild(knop)
            }
            keuzeEl.appendChild(uitlegKnop())
        } else {
            statusEl.textContent = vertaal('⏳ Wachten tot {naam} een spelvorm kiest...', { naam: vriendNaam })
            keuzeEl.appendChild(uitlegKnop())
        }
    }

    function beginSpel(m) {
        try { window.dispatchEvent(new Event('fibro-spel-begint')) } catch (e) {}   // titelmuziek stopt (titelmuziek.js)
        clearInterval(aftelInterval)
        verwijderKnoppen()
        keuzeEl.style.display = 'none'
        resetStaat(m)
        resize()
        if (benIkHost && m !== 'versus') hostStuurStaat([])
            aftellen()
    }

    function aftellen() {
        let tel = 3
        statusEl.textContent = vertaal('{spel}: start in {n}...', { spel: naamVan(modus), n: tel })
        geluid.tel()
        aftelInterval = setInterval(() => {
            tel--
            if (tel > 0) {
                statusEl.textContent = vertaal('{spel}: start in {n}...', { spel: naamVan(modus), n: tel })
                geluid.tel()
            } else {
                clearInterval(aftelInterval)
                window._spelAftelInterval = null
                statusEl.textContent = ''
                geluid.start()
                bezig = true
                starttijd = nu()
            }
        }, 1000)
        window._spelAftelInterval = aftelInterval
    }

    function verwijderKnoppen() {
        inhoud.querySelectorAll('button.bi-herstart').forEach(b => b.remove())
    }

    // ikVerloor: true/false bij twee velden, null bij de gedeelde bak (dan telt de score)
    function toonEinde(ikVerloor) {
        gameOver = true
        bezig = false
        mijnStuk = null
        vriendStuk = null
        geluid.einde()
        schok(1)
        const mij = scores[IK], vriend = scores[ANDER]
        if (solo && !pcNiveau) {
            const nieuw = solo.nieuweScore(mij)
            scores[ANDER] = solo.record()
            statusEl.textContent = nieuw ? vertaal('🏆 Nieuw record: {n}', { n: mij }) : vertaal('Je bak liep vol. Score: {n}', { n: mij })
        } else if (ikVerloor === true) statusEl.textContent = vertaal('😢 Je bak liep vol. {naam} wint!', { naam: vriendNaam })
            else if (ikVerloor === false) statusEl.textContent = vertaal('🎉 De bak van {naam} liep vol. Jij wint!', { naam: vriendNaam })
                else {
                    statusEl.textContent = mij === vriend ? vertaal('🤝 Gelijkspel! {ik} - {vriend}', { ik: mij, vriend })
                    : mij > vriend ? vertaal('🎉 Jij wint! {ik} - {vriend}', { ik: mij, vriend })
                    : vertaal('😢 {naam} wint! {ik} - {vriend}', { naam: vriendNaam, ik: mij, vriend })
                }
                const gespeeld = modus
                setTimeout(() => {
                    if (!gameOver || modus !== gespeeld) return
                        verwijderKnoppen()
                        const rij = inhoud.querySelector('div')
                        const opnieuw = document.createElement('button')
                        opnieuw.className = 'bi-herstart'
                        opnieuw.textContent = vertaal('↻ Opnieuw')
                        opnieuw.style.cssText = KNOP_STIJL + 'text-align:center;margin-top:4px;'
                        opnieuw.onclick = () => {
                            spelKanaal.send({ type: 'broadcast', event: 'bi-herstart', payload: { modus: gespeeld, zwart: zwartAan, zwartAanval } })
                            beginSpel(gespeeld)
                        }
                        rij.appendChild(opnieuw)
                        if (solo) {   // v149: alleen spelen: terug naar de keuze (gewoon, zwarte blokken of tegen de computer)
                            const ander = document.createElement('button')
                            ander.className = 'bi-herstart'
                            ander.textContent = vertaal('Andere spelvorm')
                            ander.style.cssText = 'background:rgba(255,255,255,0.12);border:none;border-radius:10px;padding:8px 18px;color:white;font-weight:600;cursor:pointer;'
                            ander.onclick = () => toonSoloKeuze()
                            rij.appendChild(ander)
                        }
                        if (benIkHost && !solo) {
                            const ander = document.createElement('button')
                            ander.className = 'bi-herstart'
                            ander.textContent = vertaal('Andere spelvorm')
                            ander.style.cssText = 'background:rgba(255,255,255,0.12);border:none;border-radius:10px;padding:8px 18px;color:white;font-weight:600;cursor:pointer;'
                            ander.onclick = () => {
                                spelKanaal.send({ type: 'broadcast', event: 'bi-keuze', payload: {} })
                                toonKeuze()
                            }
                            rij.appendChild(ander)
                        }
                }, 900)
    }

    // ── Tekenen ──
    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        const ruimteB = Math.max(260, Math.min(inhoud.clientWidth || window.innerWidth, window.innerWidth) - 8)
        const ruimteH = Math.max(260, window.innerHeight * 0.72 - HUD_H)
        if (tweeVelden()) {
            // Eigen veld groot, veld van je vriend (of de computer) kleiner ernaast
            cel = Math.max(10, Math.floor(Math.min((ruimteB - 30) / (KOL * 1.6), ruimteH / RIJ)))
            celV = Math.max(6, Math.floor(cel * 0.6))
            B = cel * KOL + celV * KOL + 30
            H = HUD_H + Math.max(cel * RIJ, celV * RIJ + 18) + 12
            gx = 6
            gy = HUD_H + 6
            vgx = gx + cel * KOL + 18
            vgy = HUD_H + 6 + 18
        } else {
            cel = Math.max(10, Math.floor(Math.min((ruimteB - 12) / KOL, ruimteH / RIJ)))
            B = cel * KOL + 12
            H = HUD_H + cel * RIJ + 12
            gx = 6
            gy = HUD_H + 6
        }
        canvas.width = Math.round(B * dpr)
        canvas.height = Math.round(H * dpr)
        canvas.style.width = B + 'px'
        canvas.style.height = H + 'px'
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    function rondeRect(x, y, b, h, r) {
        ctx.beginPath()
        ctx.moveTo(x + r, y)
        ctx.arcTo(x + b, y, x + b, y + h, r)
        ctx.arcTo(x + b, y + h, x, y + h, r)
        ctx.arcTo(x, y + h, x, y, r)
        ctx.arcTo(x, y, x + b, y, r)
        ctx.closePath()
    }

    function tekenBlok(x, y, s, k, alpha = 1, schaal = 1, ctx = hoofdCtx) {   // v149: ctx kan ook een ander canvas zijn (uitleg)
        const kleur = k === ZWART ? ZWART_KLEUR : KLEUREN[k]
        const g = Math.max(1, s * 0.05)
        const bs = s * schaal - g * 2
        const bx = x + (s - s * schaal) / 2 + g
        const by = y + (s - s * schaal) / 2 + g
        const bevel = Math.max(2, bs * 0.17)
        ctx.globalAlpha = alpha
        ctx.fillStyle = kleur.donker
        ctx.fillRect(bx, by, bs, bs)
        ctx.fillStyle = kleur.licht
        ctx.beginPath()
        ctx.moveTo(bx, by)
        ctx.lineTo(bx + bs, by)
        ctx.lineTo(bx + bs - bevel, by + bevel)
        ctx.lineTo(bx + bevel, by + bevel)
        ctx.lineTo(bx + bevel, by + bs - bevel)
        ctx.lineTo(bx, by + bs)
        ctx.closePath()
        ctx.fill()
        ctx.fillStyle = kleur.basis
        ctx.fillRect(bx + bevel, by + bevel, bs - bevel * 2, bs - bevel * 2)
        ctx.fillStyle = 'rgba(255,255,255,0.16)'
        ctx.fillRect(bx + bevel, by + bevel, bs - bevel * 2, (bs - bevel * 2) * 0.38)
        if (k === ZWART) {   // v149: zwart blok: vier klinknagels en een rode rand, zodat je ziet dat het anders is
            const n = Math.max(1, bs * 0.08)
            ctx.fillStyle = '#8a8aa0'
            for (const [px, py] of [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]]) ctx.fillRect(bx + bs * px - n / 2, by + bs * py - n / 2, n, n)
            ctx.strokeStyle = 'rgba(255,77,109,0.55)'
            ctx.lineWidth = Math.max(1, bs * 0.06)
            ctx.strokeRect(bx + ctx.lineWidth / 2, by + ctx.lineWidth / 2, bs - ctx.lineWidth, bs - ctx.lineWidth)
        }
        ctx.globalAlpha = 1
    }

    function tekenBom(x, y, s, ctx = hoofdCtx) {
        const cx = x + s / 2, cy = y + s * 0.56, r = s * 0.36
        ctx.save()
        ctx.fillStyle = '#1b1b24'
        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = BOM_KLEUR
        ctx.lineWidth = Math.max(1, s * 0.05)
        ctx.stroke()
        ctx.fillStyle = 'rgba(255,255,255,0.3)'
        ctx.beginPath()
        ctx.arc(cx - r * 0.35, cy - r * 0.35, r * 0.28, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#caa472'
        ctx.lineWidth = Math.max(1.5, s * 0.07)
        ctx.beginPath()
        ctx.moveTo(cx + r * 0.5, cy - r * 0.75)
        ctx.quadraticCurveTo(cx + r * 0.9, cy - r * 1.25, cx + r * 0.3, cy - r * 1.35)
        ctx.stroke()
        if (Math.sin(nu() / 50) > -0.3) {
            ctx.fillStyle = Math.random() < 0.5 ? '#ffd23f' : '#ffffff'
            ctx.beginPath()
            ctx.arc(cx + r * 0.3, cy - r * 1.35, s * (0.07 + Math.random() * 0.05), 0, Math.PI * 2)
            ctx.fill()
        }
        ctx.restore()
    }

    function tekenCellen(cellen, x0, y0, c, stuk) {
        for (const [x, y] of cellen) {
            if (y < 0) continue
                if (stuk.bom) tekenBom(x0 + x * c, y0 + y * c, c)
                    else tekenBlok(x0 + x * c, y0 + y * c, c, stuk.k)
        }
    }

    function tekenBak(r, x0, y0, c, popRooster) {
        const gb = c * KOL, gh = c * RIJ
        rondeRect(x0 - 5, y0 - 5, gb + 10, gh + 10, 10)
        ctx.fillStyle = 'rgba(8,4,22,0.85)'
        ctx.fill()
        ctx.strokeStyle = 'rgba(198,184,255,0.2)'
        ctx.lineWidth = 2
        ctx.stroke()
        ctx.strokeStyle = 'rgba(255,255,255,0.035)'
        ctx.lineWidth = 1
        for (let x = 1; x < KOL; x++) {
            ctx.beginPath()
            ctx.moveTo(x0 + x * c + 0.5, y0)
            ctx.lineTo(x0 + x * c + 0.5, y0 + gh)
            ctx.stroke()
        }
        for (let y = 0; y < RIJ; y++) {
            for (let x = 0; x < KOL; x++) {
                if (r[y][x] !== null) tekenBlok(x0 + x * c, y0 + y * c, c, r[y][x], 1, popRooster ? 1 + popRooster[y][x] * 0.12 : 1)
            }
        }
    }

    function tekenGrens(r, x0, y0, c) {
        // Rode lijn bovenaan; hoe dichter de blokken bij de bovenkant, hoe feller hij knippert
        let hoogste = RIJ
        for (let y = 0; y < RIJ && hoogste === RIJ; y++) if (r[y].some(v => v !== null)) hoogste = y
            const gevaar = hoogste <= 4 ? 1 - hoogste / 5 : 0
            const puls = 0.5 + 0.5 * Math.sin(nu() / (gevaar > 0 ? 90 : 400))
            ctx.save()
            if (gevaar > 0) {
                const verloop = ctx.createLinearGradient(0, y0, 0, y0 + c * 5)
                verloop.addColorStop(0, 'rgba(255,60,90,' + (0.35 * gevaar * (0.6 + 0.4 * puls)) + ')')
                verloop.addColorStop(1, 'rgba(255,60,90,0)')
                ctx.fillStyle = verloop
                ctx.fillRect(x0, y0, c * KOL, c * 5)
            }
            ctx.strokeStyle = '#ff3c5a'
            ctx.lineWidth = gevaar > 0 ? 2 + gevaar * 2 : 1.5
            ctx.setLineDash([6, 4])
            ctx.globalAlpha = gevaar > 0 ? 0.6 + 0.4 * puls : 0.45
            ctx.beginPath()
            ctx.moveTo(x0, y0 + 0.5)
            ctx.lineTo(x0 + c * KOL, y0 + 0.5)
            ctx.stroke()
            ctx.restore()
    }

    function teken() {
        ctx.clearRect(0, 0, B, H)
        ctx.save()
        if (schud > 0) {
            const kracht = schud * schud * cel * 0.9
            ctx.translate((Math.random() * 2 - 1) * kracht, (Math.random() * 2 - 1) * kracht)
        }

        tekenHud()

        // Veld van je vriend of de computer (twee velden)
        if (tweeVelden() && vriendRooster) {
            ctx.textAlign = 'left'
            ctx.fillStyle = VRIEND_KLEUR
            ctx.font = '600 11px ' + FONT
            ctx.fillText(pcNiveau ? vriendNaam + ' ' + PC_EMOJI[pcNiveau] : vriendNaam, vgx, vgy - 8)
            tekenBak(vriendRooster, vgx, vgy, celV, null)
            tekenGrens(vriendRooster, vgx, vgy, celV)
            if (vriendStuk && vriendStuk.cellen) {
                tekenCellen(vriendStuk.cellen, vgx, vgy, celV, vriendStuk)
                if (vriendStuk.crush || vriendStuk.bom) tekenContour(vriendStuk.cellen, vriendStuk.bom ? BOM_KLEUR : CRUSH_KLEUR, true, vgx, vgy, celV)
            }
        }

        // Crush of bom: het speelveld dreunt na
        if (stoot > 0) {
            const t = nu() / 1000
            ctx.translate(Math.sin(t * 57) * stoot * cel * 0.25, Math.abs(Math.sin(t * 38)) * stoot * cel * 0.55)
        }

        tekenBak(rooster, gx, gy, cel, pop)
        tekenGrens(rooster, gx, gy, cel)

        // Gloed onder je eigen steen
        const eigenKleur = mijnStuk ? (mijnStuk.bom ? BOM_KLEUR : mijnStuk.crush ? CRUSH_KLEUR : MIJN_KLEUR) : MIJN_KLEUR
        const knippert = !!(mijnStuk && (mijnStuk.crush || mijnStuk.bom))
        if (mijnStuk) tekenHalo(absoluut(mijnStuk), eigenKleur, knippert)

            // Steen van je vriend in de gedeelde bak
            if (modus !== 'versus' && vriendStuk && vriendStuk.cellen) {
                const vriendKnippert = vriendStuk.crush || vriendStuk.bom
                if (vriendKnippert) tekenHalo(vriendStuk.cellen, vriendStuk.bom ? BOM_KLEUR : CRUSH_KLEUR, true, 0.45)
                    tekenCellen(vriendStuk.cellen, gx, gy, cel, vriendStuk)
                    if (vriendKnippert) tekenContour(vriendStuk.cellen, vriendStuk.bom ? BOM_KLEUR : CRUSH_KLEUR, true)
                        else {
                            ctx.strokeStyle = VRIEND_KLEUR
                            ctx.lineWidth = 2
                            for (const [x, y] of vriendStuk.cellen) if (y >= 0) ctx.strokeRect(gx + x * cel + 1, gy + y * cel + 1, cel - 2, cel - 2)
                        }
            }

            // Eigen steen met schaduw
            if (mijnStuk) {
                let d = 0
                while (past(absoluut(mijnStuk, 0, d + 1))) d++
                    ctx.strokeStyle = eigenKleur
                    ctx.globalAlpha = 0.45
                    ctx.setLineDash([4, 4])
                    ctx.lineWidth = 1.5
                    for (const [x, y] of naZwaartekracht(absoluut(mijnStuk, 0, d))) {
                        if (y >= 0) ctx.strokeRect(gx + x * cel + 3, gy + y * cel + 3, cel - 6, cel - 6)
                    }
                    ctx.setLineDash([])
                    ctx.globalAlpha = 1
                    tekenCellen(absoluut(mijnStuk), gx, gy, cel, mijnStuk)
                    tekenContour(absoluut(mijnStuk), eigenKleur, knippert)
            }

            for (const r of ringen) {
                ctx.globalAlpha = Math.max(0, r.leven)
                ctx.strokeStyle = r.kleur
                ctx.lineWidth = Math.max(1, cel * 0.35 * r.leven)
                ctx.beginPath()
                ctx.arc(gx + r.x * cel, gy + r.y * cel, (1 - r.leven) * r.max * cel, 0, Math.PI * 2)
                ctx.stroke()
            }
            for (const d of deeltjes) {
                const s = d.grootte * cel * Math.max(0.2, d.leven)
                ctx.globalAlpha = Math.min(1, d.leven * 1.5)
                ctx.fillStyle = d.kleur
                ctx.fillRect(gx + d.x * cel - s / 2, gy + d.y * cel - s / 2, s, s)
            }
            ctx.globalAlpha = 1

            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            for (const t of teksten) {
                const maat = Math.max(11, Math.round(cel * 0.95 * t.schaal))
                ctx.font = '700 ' + maat + 'px ' + FONT
                ctx.globalAlpha = Math.min(1, t.leven * 2)
                ctx.lineWidth = Math.max(3, maat * 0.16)
                ctx.strokeStyle = 'rgba(13,8,32,0.9)'
                ctx.strokeText(t.tekst, gx + t.x * cel, gy + t.y * cel)
                ctx.fillStyle = t.kleur
                ctx.fillText(t.tekst, gx + t.x * cel, gy + t.y * cel)
            }
            ctx.globalAlpha = 1
            ctx.textBaseline = 'alphabetic'
            ctx.restore()

            if (flits) {
                ctx.globalAlpha = Math.max(0, flits.a)
                ctx.fillStyle = flits.kleur
                ctx.fillRect(0, 0, B, H)
                ctx.globalAlpha = 1
            }
    }

    function contourVan(cellen) {
        const bezet = new Set(cellen.map(([x, y]) => x + ',' + y))
        const lijnen = []
        for (const [x, y] of cellen) {
            if (!bezet.has(x + ',' + (y - 1))) lijnen.push([x, y, x + 1, y])
                if (!bezet.has(x + ',' + (y + 1))) lijnen.push([x, y + 1, x + 1, y + 1])
                    if (!bezet.has((x - 1) + ',' + y)) lijnen.push([x, y, x, y + 1])
                        if (!bezet.has((x + 1) + ',' + y)) lijnen.push([x + 1, y, x + 1, y + 1])
        }
        return lijnen
    }

    // Gloed onder een steen: een geladen steen of bom knippert snel, een gewone steen klopt rustig
    function tekenHalo(cellen, kleur, knipper = false, sterkte = 1) {
        const puls = knipper ? (Math.sin(nu() / 70) > 0 ? 1 : 0.25) : 0.55 + 0.45 * Math.sin(nu() / 180)
        ctx.save()
        ctx.shadowColor = kleur
        ctx.shadowBlur = cel * (knipper ? 1.2 : 0.6 + 0.5 * puls)
        ctx.fillStyle = kleur
        ctx.globalAlpha = (knipper ? 0.25 + 0.45 * puls : 0.35 + 0.25 * puls) * sterkte
        for (const [x, y] of cellen) if (y >= 0) ctx.fillRect(gx + x * cel, gy + y * cel, cel, cel)
            ctx.restore()
    }

    // Lichtende rand om de buitenkant van een steen
    function tekenContour(cellen, kleur, knipper = false, x0 = gx, y0 = gy, c = cel) {
        const puls = knipper ? (Math.sin(nu() / 70) > 0 ? 1 : 0.35) : 0.55 + 0.45 * Math.sin(nu() / 180)
        ctx.save()
        ctx.lineCap = 'round'
        ctx.strokeStyle = knipper && puls === 1 ? '#ffffff' : kleur
        ctx.shadowColor = kleur
        ctx.shadowBlur = knipper ? c * 0.9 : c * 0.5 * puls + 4
        ctx.lineWidth = Math.max(2, c * (knipper ? 0.18 : 0.12))
        ctx.globalAlpha = 0.75 + 0.25 * puls
        ctx.beginPath()
        for (const [x1, y1, x2, y2] of contourVan(cellen)) {
            if (y1 < 0 && y2 < 0) continue
                ctx.moveTo(x0 + x1 * c, y0 + y1 * c)
                ctx.lineTo(x0 + x2 * c, y0 + y2 * c)
        }
        ctx.stroke()
        ctx.restore()
    }

    function tekenHud() {
        const wb = Math.min(170, B * 0.34)
        const pb = (B - wb - 24) / 2
        tekenSpeler(IK, vertaal('Jij'), MIJN_KLEUR, 6, 4, pb, HUD_H - 12)
        tekenSpeler(ANDER, vriendNaam, VRIEND_KLEUR, B - 6 - pb, 4, pb, HUD_H - 12)

        const wx = (B - wb) / 2, wy = 4, wh = HUD_H - 12
        rondeRect(wx, wy, wb, wh, 10)
        ctx.fillStyle = 'rgba(255,255,255,0.05)'
        ctx.fill()
        ctx.strokeStyle = 'rgba(244,239,255,0.25)'
        ctx.lineWidth = 1.5
        ctx.stroke()
        ctx.textAlign = 'center'
        ctx.fillStyle = '#a99cc9'
        ctx.font = '500 10px ' + FONT
        ctx.fillText(modus === 'versus' ? vertaal('Jouw volgende') : vertaal('Volgende'), B / 2, wy + 12)
        const vakB = (wb - 8) / 3
        const mini = Math.max(4, Math.min(10, vakB / 4.5, (wh - 18) / 2.3))
        wachtrij.slice(0, 3).forEach((data, n) => {
            const cellen = VORMEN[data.vorm]
            const minX = Math.min(...cellen.map(c => c[0])), maxX = Math.max(...cellen.map(c => c[0]))
            const minY = Math.min(...cellen.map(c => c[1])), maxY = Math.max(...cellen.map(c => c[1]))
            const vakX = wx + 4 + n * vakB
            const bx = vakX + (vakB - (maxX - minX + 1) * mini) / 2 - minX * mini
            const by = wy + 16 + (wh - 18 - (maxY - minY + 1) * mini) / 2 - minY * mini
            if (data.vorm === 'B') {
                tekenBom(bx, by, mini * 1.6)
                return
            }
            const k = kleurVoor(data, IK)
            for (const [cx, cy] of cellen) tekenBlok(bx + cx * mini, by + cy * mini, mini, k, n === 0 ? 1 : 0.7)
        })
    }

    function tekenSpeler(i, naam, kleur, x, y, b, h) {
        rondeRect(x, y, b, h, 10)
        ctx.fillStyle = 'rgba(255,255,255,0.05)'
        ctx.fill()
        ctx.strokeStyle = kleur
        ctx.globalAlpha = 0.45
        ctx.lineWidth = 1.5
        ctx.stroke()
        ctx.globalAlpha = 1

        ctx.textAlign = 'left'
        ctx.fillStyle = kleur
        ctx.font = '600 12px ' + FONT
        const korteNaam = naam.length > 12 ? naam.slice(0, 11) + '…' : naam
        ctx.fillText(korteNaam, x + 10, y + 16)
        const naamB = ctx.measureText(korteNaam).width   // v150: past de tekst rechtsboven er niet naast, dan alleen het gekleurde balkje
        ctx.fillStyle = '#f4efff'
        ctx.font = '700 22px ' + FONT
        ctx.fillText(String(scores[i]), x + 10, y + 38)
        const scoreB = ctx.measureText(String(scores[i])).width

        // Kleurtjes in de spelvorm met eigen kleuren
        if (modus === 'eigen') {
            EIGEN_KLEUREN[i].forEach((k, n) => tekenBlok(x + b - 32 + n * 12, y + 26, 11, k))
        }

        const stuk = i === IK ? mijnStuk : vriendStuk
        const bomNu = !!(stuk && stuk.bom)
        const crushNu = !bomNu && !!(stuk && stuk.crush)
        ctx.textAlign = 'right'
        ctx.font = '600 10px ' + FONT
        let balk = 'rgba(255,255,255,0.08)'
        const echteTekst = ctx.fillText.bind(ctx)
        const tekst = (t, tx, ty) => {   // naast de naam; past dat niet, dan naast de score; anders niet
            const w = ctx.measureText(t).width
            if (w + naamB + 26 <= b) echteTekst(t, tx, ty)
            else if (w + scoreB + 26 <= b) echteTekst(t, tx, ty + 22)
        }
        if (bomNu) {
            ctx.fillStyle = Math.sin(nu() / 70) > 0 ? BOM_KLEUR : '#ffffff'
            tekst(vertaal('💣 BOM!'), x + b - 8, y + 16)
            balk = BOM_KLEUR
        } else if (crushNu) {
            ctx.fillStyle = Math.sin(nu() / 70) > 0 ? CRUSH_KLEUR : '#ffffff'
            tekst('⚡ CRUSH ' + stuk.crush, x + b - 8, y + 16)
            balk = CRUSH_KLEUR
        } else if (lading[i]) {
            ctx.fillStyle = CRUSH_KLEUR
            tekst(vertaal('Explosie {n} bij volgende', { n: lading[i] }), x + b - 8, y + 16)
            balk = 'rgba(255,224,102,0.35)'
        } else {
            ctx.fillStyle = '#a99cc9'
            ctx.font = '500 10px ' + FONT
            tekst(vertaal('Maak een vierkant'), x + b - 8, y + 16)
        }
        ctx.textAlign = 'left'
        rondeRect(x + 10, y + h - 9, b - 20, 4, 2)
        ctx.fillStyle = balk
        ctx.fill()
    }

    // ── Besturing ──
    const aanrakingen = new Map()

    function opPointerDown(e) {
        if (!isActief() || !bezig) return
            e.preventDefault()
            aanrakingen.set(e.pointerId, { sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, t: nu(), bewogen: false, accX: 0, accY: 0 })
            try { canvas.setPointerCapture(e.pointerId) } catch (fout) {}
    }

    function opPointerMove(e) {
        const a = aanrakingen.get(e.pointerId)
        if (!a) return
            e.preventDefault()
            const stap = cel * 0.9
            a.accX += e.clientX - a.lx
            a.accY += e.clientY - a.ly
            a.lx = e.clientX
            a.ly = e.clientY
            while (a.accX >= stap) { beweeg(1, 0); a.accX -= stap; a.bewogen = true }
            while (a.accX <= -stap) { beweeg(-1, 0); a.accX += stap; a.bewogen = true }
            if (a.accY < 0) a.accY = 0
                while (a.accY >= cel) { beweeg(0, 1); a.accY -= cel; a.bewogen = true }
    }

    function opPointerUp(e) {
        const a = aanrakingen.get(e.pointerId)
        if (!a) return
            aanrakingen.delete(e.pointerId)
            const duur = nu() - a.t
            const dy = e.clientY - a.sy
            const dx = Math.abs(e.clientX - a.sx)
            if (dy > cel * 2.5 && duur < 320 && dy > dx * 1.4) crushOfVal()
                else if (!a.bewogen && duur < 300 && Math.hypot(dx, dy) < 14) draaiStuk()
    }

    function opToets(e) {
        if (!isActief() || !bezig) return
            const acties = {
                ArrowLeft: () => beweeg(-1, 0), KeyA: () => beweeg(-1, 0),
                ArrowRight: () => beweeg(1, 0), KeyD: () => beweeg(1, 0),
                ArrowDown: () => beweeg(0, 1), KeyS: () => beweeg(0, 1),
                ArrowUp: () => draaiStuk(), KeyW: () => draaiStuk(),
                Space: () => { if (!e.repeat) crushOfVal() }, Enter: () => { if (!e.repeat) crushOfVal() }
            }
            const actie = acties[e.code]
            if (!actie) return
                e.preventDefault()
                actie()
    }

    canvas.addEventListener('pointerdown', opPointerDown)
    canvas.addEventListener('pointermove', opPointerMove)
    canvas.addEventListener('pointerup', opPointerUp)
    canvas.addEventListener('pointercancel', (e) => aanrakingen.delete(e.pointerId))
    window.addEventListener('keydown', opToets)
    window.addEventListener('resize', resize)

    function opruimen() {
        if (uitlegEl) { uitlegEl.remove(); uitlegEl = null }
        window.removeEventListener('keydown', opToets)
        window.removeEventListener('resize', resize)
        clearInterval(aftelInterval)
        clearInterval(pingInterval)
    }

    // ── Ontvangen berichten ──
    // Spelvorm: de gast meldt zich tot de host een spelvorm stuurt
    spelKanaal.on('broadcast', { event: 'bi-hier' }, () => {
        const eerst = !vriendAanwezig
        vriendAanwezig = true
        // Meld jezelf één keer terug, zodat je vriend ook weet dat jij er bent
        if (eerst) {
            spelKanaal.send({ type: 'broadcast', event: 'bi-hier', payload: {} })
            if (!modus) toonKeuze()
        }
        if (benIkHost && modus) spelKanaal.send({ type: 'broadcast', event: 'bi-modus', payload: { modus, zwart: zwartAan, zwartAanval } })
    })
    spelKanaal.on('broadcast', { event: 'bi-modus' }, (msg) => {
        if (benIkHost) return
            if (modus === msg.payload.modus && !gameOver) return
                zwartAan = !!msg.payload.zwart   // v149: de uitnodiger kiest
                zwartAanval = !!msg.payload.zwartAanval   // v150
                beginSpel(msg.payload.modus)
    })
    spelKanaal.on('broadcast', { event: 'bi-keuze' }, () => toonKeuze())
    spelKanaal.on('broadcast', { event: 'bi-herstart' }, (msg) => {
        if (!benIkHost && 'zwart' in msg.payload) zwartAan = !!msg.payload.zwart
        if (!benIkHost) zwartAanval = !!msg.payload.zwartAanval   // v150
        beginSpel(msg.payload.modus || modus)
    })

    // Gedeelde bak
    spelKanaal.on('broadcast', { event: 'bi-vraag' }, (msg) => {
        if (!benIkHost || modus === 'versus' || !modus || gameOver) return
            const n = msg.payload.n
            if (!gastAntwoorden.has(n)) gastAntwoorden.set(n, geefSteen(1))
                spelKanaal.send({ type: 'broadcast', event: 'bi-steen', payload: { n, data: gastAntwoorden.get(n), wachtrij } })
    })
    spelKanaal.on('broadcast', { event: 'bi-steen' }, (msg) => {
        if (benIkHost || modus === 'versus' || msg.payload.n !== vraagNr || !wachtOpSteen) return
            wachtrij = msg.payload.wachtrij
            ontvangSteen(msg.payload.data)
    })
    spelKanaal.on('broadcast', { event: 'bi-land' }, (msg) => {
        if (!benIkHost || modus === 'versus' || !modus || gameOver) return
            const p = msg.payload
            const r = landInBak(1, p.cellen, p.k, p.crush, p.bom)
            speelEffecten(r.effecten)
            hostStuurStaat(r.effecten)
            if (r.overloop) hostEinde()
    })
    spelKanaal.on('broadcast', { event: 'bi-staat' }, (msg) => {
        if (benIkHost || modus === 'versus' || !modus) return
            const p = msg.payload
            uitTekst(p.rooster, rooster)
            wachtrij = p.wachtrij
            scores = p.scores
            lading = p.lading || [false, false]
            bom = p.bom || [false, false]
            if (mijnStuk) {
                let n = 0
                while (!vrijInRooster(absoluut(mijnStuk)) && n++ < RIJ) mijnStuk.y--
            }
            speelEffecten(p.effecten || [])
    })
    spelKanaal.on('broadcast', { event: 'bi-vol' }, () => {
        if (benIkHost && modus !== 'versus') hostEinde()
    })
    spelKanaal.on('broadcast', { event: 'bi-einde' }, (msg) => {
        if (benIkHost || modus === 'versus') return
            scores = msg.payload.scores
            if (!gameOver) toonEinde(null)
    })

    // Twee velden
    spelKanaal.on('broadcast', { event: 'bi-veld' }, (msg) => {
        if (modus !== 'versus' || !vriendRooster) return
            const p = msg.payload
            uitTekst(p.rooster, vriendRooster)
            scores[ANDER] = p.score
            lading[ANDER] = !!p.lading
            bom[ANDER] = !!p.bom
    })
    spelKanaal.on('broadcast', { event: 'bi-aanval' }, (msg) => krijgAanval(msg.payload.rijen))
    spelKanaal.on('broadcast', { event: 'bi-verloren' }, (msg) => {
        if (modus !== 'versus' || gameOver) return
            scores[ANDER] = msg.payload.scores
            toonEinde(false)
    })

    // Beide
    spelKanaal.on('broadcast', { event: 'bi-stuk' }, (msg) => {
        vriendStuk = msg.payload.cellen ? msg.payload : null
    })

    // ── Start ──
    document.getElementById('bi-uitleg').onclick = (e) => { e.stopPropagation(); toonUitleg() }
    let uitlegGezien = false
    try { uitlegGezien = localStorage.getItem('bi-uitleg') === 'gezien' } catch (e) {}
    if (!uitlegGezien) setTimeout(() => { if (isActief() && !bezig) toonUitleg() }, 300)   // v149: de eerste keer vanzelf
    if (solo) toonSoloKeuze()   // v149: eerst kiezen: gewoon of zwarte blokken
    else {
        toonKeuze()
        spelKanaal.send({ type: 'broadcast', event: 'bi-hier', payload: {} })
    }
    pingInterval = setInterval(() => {
        if (!isActief()) {
            clearInterval(pingInterval)
            return
        }
        if (!vriendAanwezig && !solo) spelKanaal.send({ type: 'broadcast', event: 'bi-hier', payload: {} })
    }, 1200)
    animFrame = requestAnimationFrame(lus)
    window._spelAnimFrame = animFrame
    if (window.__fibroProef) window.__blockIt = {   // alleen in de proeven (tests/tools/proef222.py)
        staat: () => ({ rooster: rooster.map(r => r.slice()), zwartAan, bezig, modus, gameOver, zwartTeller, zwartAanval, pcNiveau,
                        pcRooster: pc ? pc.rooster.map(r => r.slice()) : null, pcGeland: pc ? pc.geland : 0, scores: scores.slice(), vriendNaam }),
        aanvalNaarPc: n => pcKrijgAanval(n), krijgAanval: n => krijgAanval(n),
        zetRooster: t => uitTekst(t, rooster), grootsteVierkant, laatVallen,
        bom: (x, y) => { bomStuk[IK] = true; const r = landInBak(IK, [[x, y]], 0, false, true); speelEffecten(r.effecten); return r }
    }
}

// ── Geluid (Web Audio, geen bestanden nodig) ──
function maakGeluid() {
    let ac = null
    let aan = true
    try { aan = localStorage.getItem('fibro_blockit_geluid') !== 'uit' } catch (fout) {}

    function audio() {
        if (!aan) return null
            try {
                const AC = window.AudioContext || window.webkitAudioContext
                if (!ac && AC) ac = new AC()
                    if (ac && ac.state === 'suspended') ac.resume()
            } catch (fout) {
                return null
            }
            return ac
    }

    function toon({ freq, eind = freq, duur = 0.12, type = 'sine', volume = 0.15, vertraging = 0 }) {
        const a = audio()
        if (!a) return
            const t = a.currentTime + vertraging
            const osc = a.createOscillator()
            const gain = a.createGain()
            osc.type = type
            osc.frequency.setValueAtTime(freq, t)
            osc.frequency.exponentialRampToValueAtTime(Math.max(eind, 1), t + duur)
            gain.gain.setValueAtTime(0.0001, t)
            gain.gain.exponentialRampToValueAtTime(volume, t + 0.008)
            gain.gain.exponentialRampToValueAtTime(0.0001, t + duur)
            osc.connect(gain)
            gain.connect(a.destination)
            osc.start(t)
            osc.stop(t + duur + 0.05)
    }

    function ruis({ duur = 0.2, volume = 0.3, filter = 1000, filterEind = filter, soort = 'lowpass', vertraging = 0 }) {
        const a = audio()
        if (!a) return
            const t = a.currentTime + vertraging
            const lengte = Math.max(1, Math.floor(a.sampleRate * duur))
            const buffer = a.createBuffer(1, lengte, a.sampleRate)
            const data = buffer.getChannelData(0)
            for (let i = 0; i < lengte; i++) data[i] = Math.random() * 2 - 1
                const bron = a.createBufferSource()
                bron.buffer = buffer
                const f = a.createBiquadFilter()
                f.type = soort
                f.frequency.setValueAtTime(filter, t)
                f.frequency.exponentialRampToValueAtTime(Math.max(filterEind, 1), t + duur)
                const gain = a.createGain()
                gain.gain.setValueAtTime(volume, t)
                gain.gain.exponentialRampToValueAtTime(0.0001, t + duur)
                bron.connect(f)
                f.connect(gain)
                gain.connect(a.destination)
                bron.start(t)
    }

    const GRONDTOON = [523.25, 587.33, 659.25, 783.99]

    return {
        get aan() { return aan },
        wissel() {
            aan = !aan
            try { localStorage.setItem('fibro_blockit_geluid', aan ? 'aan' : 'uit') } catch (fout) {}
            if (aan) toon({ freq: 660, duur: 0.08, type: 'triangle', volume: 0.12 })
                return aan
        },
        schuif() { toon({ freq: 340, duur: 0.03, type: 'square', volume: 0.025 }) },
        draai() { toon({ freq: 620, eind: 880, duur: 0.06, type: 'triangle', volume: 0.07 }) },
        land(kracht) {
            ruis({ duur: 0.08 + kracht * 0.18, volume: 0.08 + kracht * 0.3, filter: 1200, filterEind: 120 })
            toon({ freq: 140, eind: 55, duur: 0.1 + kracht * 0.15, volume: 0.06 + kracht * 0.25 })
        },
        vierkant(kleur, keten) {
            const basis = GRONDTOON[kleur] * Math.pow(2, Math.min(keten - 1, 6) * 2 / 12)
            ;[1, 1.25, 1.5, 2].forEach((m, i) => toon({ freq: basis * m, duur: 0.22, type: 'triangle', volume: 0.12, vertraging: i * 0.055 }))
        },
        schokgolf(k) {
            const kracht = Math.min(1, 0.6 + (k - 4) * 0.15)
            toon({ freq: 120, eind: 30, duur: 0.7, volume: 0.45 * kracht })
            ruis({ duur: 0.9, volume: 0.45 * kracht, filter: 2400, filterEind: 60 })
        },
        crush() {
            ruis({ duur: 0.35, volume: 0.45, filter: 700, filterEind: 60, soort: 'bandpass' })
            toon({ freq: 200, eind: 40, duur: 0.35, type: 'square', volume: 0.12 })
        },
        bom() {
            toon({ freq: 110, eind: 18, duur: 1.4, volume: 0.6 })
            toon({ freq: 60, eind: 20, duur: 1.6, volume: 0.45, vertraging: 0.05 })
            ruis({ duur: 1.6, volume: 0.6, filter: 3500, filterEind: 40 })
            ruis({ duur: 0.2, volume: 0.45, filter: 6000, filterEind: 1200, soort: 'highpass' })
            ruis({ duur: 0.9, volume: 0.25, filter: 900, filterEind: 120, vertraging: 0.25 })
        },
        rommel() {
            ruis({ duur: 0.4, volume: 0.35, filter: 500, filterEind: 80 })
            toon({ freq: 160, eind: 80, duur: 0.3, type: 'square', volume: 0.1 })
        },
        aanval() {
            ;[880, 660, 440].forEach((f, i) => toon({ freq: f, duur: 0.1, type: 'square', volume: 0.07, vertraging: i * 0.06 }))
        },
        ontgrendeld() {
            ;[440, 554.37, 659.25, 880].forEach((f, i) => toon({ freq: f, duur: 0.16, type: 'square', volume: 0.06, vertraging: i * 0.07 }))
        },
        crushKlaar() { toon({ freq: 1320, duur: 0.18, type: 'triangle', volume: 0.08 }) },
        tel() { toon({ freq: 520, duur: 0.1, type: 'square', volume: 0.08 }) },
        start() {
            ;[392, 523.25, 659.25].forEach((f, i) => toon({ freq: f, duur: 0.14, type: 'triangle', volume: 0.1, vertraging: i * 0.09 }))
        },
        einde() {
            ;[523.25, 392, 329.63, 261.63].forEach((f, i) => toon({ freq: f, duur: 0.28, type: 'triangle', volume: 0.14, vertraging: i * 0.16 }))
        }
    }
}
