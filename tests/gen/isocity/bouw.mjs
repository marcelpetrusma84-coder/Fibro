// bouw.mjs - maakt vendor/isocity/ uit het open-source spel IsoCity (26 dec 2026, Marcel).
//
// In gewone woorden: IsoCity van Andrew Milich (MIT, https://github.com/amilich/isometric-city) is een hele website in
// Next.js en React. Stekky heeft geen bouwstap, dus dit script haalt het spel eruit en maakt er één kant-en-klaar script
// van (isocity.js), één stijlbestand en alleen de plaatjes die nodig zijn. Wat er voor Stekky anders is, staat hieronder
// bij PLEKKEN en in vendor/isocity/LEESMIJ.txt.
//
// Opnieuw bouwen (alleen als je iets aan het spel verandert):
//   git clone https://github.com/amilich/isometric-city <map> && cd <map> && git checkout b774dd7913103e9dd9ec51b2151893c22683886e
//   npm ci && npm i --no-save esbuild
//   node tests/gen/isocity/bouw.mjs <map>
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, rmSync, readdirSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HIER = path.dirname(fileURLToPath(import.meta.url))
const BRON = path.resolve(process.argv[2] || '')
const UIT = path.resolve(HIER, '../../../vendor/isocity')
if (!process.argv[2] || !existsSync(path.join(BRON, 'src/components/Game.tsx'))) { console.error('Gebruik: node tests/gen/isocity/bouw.mjs <map met isometric-city>'); process.exit(2) }
const eis = createRequire(path.join(BRON, 'package.json'))
const esbuild = eis('esbuild'), babel = eis('@babel/core'), postcss = eis('postcss'), tailwind = eis('tailwindcss'), sharp = eis('sharp')

// De plekken in de code van IsoCity die we aanpassen: [bestand, zoek, vervang]. Staat een zoektekst er niet (meer) in,
// dan stopt het bouwen: zo merk je het als de maker iets veranderd heeft.
const GT = ", vertaal, isNL } from 'gt-next';"
const PLEKKEN = [
  // plaatjes: vanaf de map van het spel
  ['src/components/game/constants.ts', /'\/assets\//g, "'assets/"],
  ['src/components/game/drawAircraft.ts', /'\/assets\//g, "'assets/"],
  ['src/lib/renderConfig.ts', /'\/assets\//g, "'assets/"],
  ['src/lib/renderConfig.ts', 'SPRITE_PACKS.find(pack => pack.id === id) || SPRITE_PACKS[0]', 'SPRITE_PACKS[0]'],
  // het rood om de gebouwen haalt dit script er al uit (hieronder); dat scheelt op de telefoon veel geheugen en wachten
  ['src/components/game/imageLoader.ts', '    if (applyFilter) {\n      return filterBackgroundColor', '    if (false as boolean) {\n      return filterBackgroundColor'],
  // bewaren: ook meteen als Stekky het vraagt (pauze, weg van het scherm)
  ['src/context/GameContext.tsx', 'saveIntervalRef.current = setInterval(() => {', 'const bewaarNu = () => {'],
  ['src/context/GameContext.tsx', '}, 5000); // Save every 5 seconds', "}; saveIntervalRef.current = setInterval(bewaarNu, 5000); window.addEventListener('stekky-bewaar', bewaarNu);"],
  ['src/context/GameContext.tsx', /'IsoCity'/g, "'Citera'"],
  // een seintje bij bouwen (geluid en trillen doet isocity-ui.js)
  ['src/context/GameContext.tsx', "      if (tool === 'select') return prev;\n\n      const info = TOOL_INFO[tool];", "      if (tool === 'select') return prev;\n      window.dispatchEvent(new CustomEvent('stekky-bouw', { detail: tool }));\n\n      const info = TOOL_INFO[tool];"],
  // de balk bovenin: grotere knoppen, geen taal- en deelknop, woorden in het Nederlands
  ['src/components/mobile/MobileTopBar.tsx', "import { msg, useMessages } from 'gt-next';", 'import { msg, useMessages' + GT],
  ['src/components/mobile/MobileTopBar.tsx', /h-6 w-6 min-w-6/g, 'h-11 w-10 min-w-10'],
  ['src/components/mobile/MobileTopBar.tsx', 'rounded-sm h-6 overflow-hidden', 'rounded-md h-11 overflow-hidden'],
  ['src/components/mobile/MobileTopBar.tsx', '{monthNames[month - 1]}', '{vertaal(monthNames[month - 1])}'],
  ['src/components/mobile/MobileTopBar.tsx', 'title="Pause"', "aria-label={isNL ? 'Pauze' : 'Pause'}"],
  ['src/components/mobile/MobileTopBar.tsx', 'title="Normal speed"', "aria-label={isNL ? 'Gewone snelheid' : 'Normal speed'}"],
  ['src/components/mobile/MobileTopBar.tsx', 'title="2x speed"', "aria-label={isNL ? '2 keer zo snel' : '2x speed'}"],
  ['src/components/mobile/MobileTopBar.tsx', 'title="3x speed"', "aria-label={isNL ? '3 keer zo snel' : '3x speed'}"],
  ['src/components/mobile/MobileTopBar.tsx', 'label="R"', "label={isNL ? 'W' : 'R'}"],
  ['src/components/mobile/MobileTopBar.tsx', 'label="C"', "label={isNL ? 'K' : 'C'}"],
  ['src/components/mobile/MobileTopBar.tsx', 'label="I"', "label={isNL ? 'F' : 'I'}"],
  ['src/components/mobile/MobileTopBar.tsx', '/mo\n', "{isNL ? '/mnd' : '/mo'}\n"],
  ['src/components/mobile/MobileTopBar.tsx', '`${selectedTile.zone} ${m(UI_LABELS.zone)}`', "vertaal('@' + selectedTile.zone)"],
  ['src/components/mobile/MobileTopBar.tsx', "selectedTile.building.type.replace(/_/g, ' ')", "(isNL ? vertaal('@' + selectedTile.building.type).replace('@', '') : selectedTile.building.type).replace(/_/g, ' ')"],
  ['src/components/mobile/MobileTopBar.tsx', /text-\[9px\]/g, 'text-[11px]'],
  ['src/components/mobile/MobileTopBar.tsx', /text-\[10px\]/g, 'text-[12px]'],
  ['src/components/mobile/MobileTopBar.tsx', 'px-3 py-0.5 flex items-center gap-2 text-[12px]">\n            {/* Name */}', 'px-3 py-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px]">\n            {/* Name */}'],
  ['src/components/mobile/MobileTopBar.tsx', '{onShare && (', '{false && onShare && ('],
  ['src/components/mobile/MobileTopBar.tsx', 'pt-[72px]', 'pt-[92px]'],
  ['src/components/mobile/MobileTopBar.tsx', 'grid grid-cols-5 gap-3', 'grid grid-cols-5 gap-1'],
  ['src/components/Game.tsx', "paddingTop: '72px'", "paddingTop: '86px'"],
  ['src/components/ui/TipToast.tsx', "'top-20 left-3 right-3'", "'top-24 left-3 right-3'"],
  // de balk onderin
  // slepen met één vinger = bouwen (bij de maker kan dat alleen met de muis); schuiven en zoomen gaat dan met twee vingers.
  // Pas na 10 pixels, zodat een tweede vinger nog op tijd is en een tik gewoon een tik blijft.
  ['src/components/game/CanvasIsometricGrid.tsx', '  const handleTouchStart = useCallback((e: React.TouchEvent) => {\n    if (e.touches.length === 1) {', `  const vingerRef = useRef<{ x: number; y: number; bezig: boolean } | null>(null);
  const SLEEPT = /^(road|rail|subway|tree|bulldoze|zone_)/.test(selectedTool) && selectedTool !== 'rail_station' && selectedTool !== 'subway_station';
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length > 1 && vingerRef.current) {
      if (vingerRef.current.bezig) { setIsDragging(false); setDragStartTile(null); setDragEndTile(null); setHoveredTile(null); setRoadDrawDirection(null); placedRoadTilesRef.current.clear(); }
      vingerRef.current = null;
    }
    if (e.touches.length === 1 && SLEEPT && (e.target as HTMLElement).tagName === 'CANVAS') {
      const v = e.touches[0];
      vingerRef.current = { x: v.clientX, y: v.clientY, bezig: false };
      touchStartRef.current = { x: v.clientX, y: v.clientY, time: Date.now() };
      isPinchZoomingRef.current = false;
      return;
    }
    if (e.touches.length === 1) {`],
  ['src/components/game/CanvasIsometricGrid.tsx', '  const handleTouchMove = useCallback((e: React.TouchEvent) => {\n    e.preventDefault();\n', `  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    const vinger = vingerRef.current;
    if (vinger && e.touches.length === 1) {
      const v = e.touches[0];
      const muis = (x: number, y: number) => ({ button: 0, altKey: false, clientX: x, clientY: y, preventDefault() {} }) as unknown as React.MouseEvent;
      if (vinger.bezig) handleMouseMove(muis(v.clientX, v.clientY));
      else if (Math.hypot(v.clientX - vinger.x, v.clientY - vinger.y) >= 10) { vinger.bezig = true; handleMouseDown(muis(vinger.x, vinger.y)); }
      return;
    }
`],
  ['src/components/game/CanvasIsometricGrid.tsx', 'const handleTouchEnd = useCallback((e: React.TouchEvent) => {\n    const touchStart = touchStartRef.current;\n', `const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    const touchStart = touchStartRef.current;
    if (e.cancelable && (e.target as HTMLElement).tagName === 'CANVAS') e.preventDefault();   // geen nagemaakte muis na een tik (dan blijft het tekstvakje staan)
    if (vingerRef.current) {
      const bezig = vingerRef.current.bezig;
      vingerRef.current = null;
      if (bezig) { handleMouseUp(); setHoveredTile(null); touchStartRef.current = null; return; }
    }
`],
  ['src/components/game/CanvasIsometricGrid.tsx', '}, [offset, zoom, getTouchDistance, getTouchCenter]);', '}, [offset, zoom, getTouchDistance, getTouchCenter, SLEEPT]);'],
  ['src/components/game/CanvasIsometricGrid.tsx', '}, [isPanning, dragStart, zoom, offset, clampOffset, getTouchDistance, getTouchCenter]);', '}, [isPanning, dragStart, zoom, offset, clampOffset, getTouchDistance, getTouchCenter, handleMouseDown, handleMouseMove]);'],
  ['src/components/game/CanvasIsometricGrid.tsx', '}, [zoom, offset, gridSize, selectedTool, placeAtTile, setSelectedTile, findBuildingOrigin]);', '}, [zoom, offset, gridSize, selectedTool, placeAtTile, setSelectedTile, findBuildingOrigin, handleMouseUp]);'],
  // op bezoek (bezoek.tsx): een gast rekent niet, sloopt niet en komt niet aan het geld of de instellingen
  ['src/context/GameContext.tsx', "import { simulateTick", "import { GAST } from './opslag';\nimport { simulateTick"],
  ['src/context/GameContext.tsx', '      timer = setInterval(() => {\n', '      timer = setInterval(() => {\n        if (GAST) return;\n'],
  ['src/context/GameContext.tsx', 'const placeAtTile = useCallback((x: number, y: number, isRemote = false) => {', "const placeAtTile = useCallback((x: number, y: number, isRemote = false, metTool?: Tool) => {\n    if (GAST && !isRemote && (!(window as any).__stadMag || /^(bulldoze|zone_dezone|zone_water|zone_land)$/.test(latestStateRef.current.selectedTool))) return;"],
  ['src/context/GameContext.tsx', '      const tool = prev.selectedTool;\n', '      const tool = metTool ?? prev.selectedTool;\n'],
  ["src/context/GameContext.tsx", "trackType: 'road' | 'rail', isRemote = false) => {\n", "trackType: 'road' | 'rail', isRemote = false) => {\n    if (GAST && !(window as any).__stadMag) return;\n"],
  ['src/context/GameContext.tsx', '  const newGame = useCallback(', "  useEffect(() => {\n    const f = (e: Event) => setState((e as CustomEvent).detail);\n    window.addEventListener('stekky-stand', f);\n    return () => window.removeEventListener('stekky-stand', f);\n  }, []);\n\n  const newGame = useCallback("],
  ['src/context/GameContext.tsx', '    (panel: GameState[\'activePanel\']) => {\n', "    (panel: GameState['activePanel']) => {\n      if (GAST && (panel === 'settings' || panel === 'budget')) return;\n"],
  ['src/context/GameContext.tsx', 'const setTaxRate = useCallback((rate: number) => {\n', 'const setTaxRate = useCallback((rate: number) => {\n    if (GAST) return;\n'],
  ['src/lib/simulation.ts', 'function calculateServiceCoverage(', 'export function calculateServiceCoverage('],
  ['src/components/game/CanvasIsometricGrid.tsx', 'onViewportChange?.({ offset, zoom, canvasSize });', "onViewportChange?.({ offset, zoom, canvasSize });\n    window.dispatchEvent(new CustomEvent('stekky-zicht', { detail: { offset, zoom } }));"],
  // het weer (weer.ts, weer.tsx): bouwen, geld, blij, brand, bliksem, vliegtuigen, en sneeuw op het gras
  ['src/lib/simulation.ts', /^/, "import { weerNu, weerBlij, slaIn } from './weer';\n"],
  ['src/lib/simulation.ts', 'const constructionSpeed = getConstructionSpeed(building.type);', 'const constructionSpeed = getConstructionSpeed(building.type) * weerNu().bouw;'],
  ['src/lib/simulation.ts', 'const income = Math.floor(population * taxRate * 0.1 + jobs * taxRate * 0.05);', 'const income = Math.floor((population * taxRate * 0.1 + jobs * taxRate * 0.05) * weerNu().geld);'],
  ['src/lib/simulation.ts', 'const happiness = Math.min(100, (', 'const happiness = Math.min(100, weerBlij(parkCount) + ('],
  ['src/lib/simulation.ts', 'Math.random() < 0.00003)', '(Math.random() < 0.00003 * weerNu().brand || slaIn(x, y)))'],
  ['src/components/game/aircraftSystems.ts', /^('use client';\n)?/, "$1import { weerNu } from './weer';\n"],
  ['src/components/game/aircraftSystems.ts', 'airplanesRef.current.length < maxAirplanes &&', 'weerNu().vlieg && airplanesRef.current.length < maxAirplanes &&'],
  ['src/components/game/CanvasIsometricGrid.tsx', '    const unsubscribe = onImageLoaded(() => {', "    window.addEventListener('stekky-verf', () => setImageLoadVersion(v => v + 1));\n    const unsubscribe = onImageLoaded(() => {"],
  // de tijdperken (tijd.ts, tijd.tsx): oude gebouwen, oude wegen, karren, monumenten
  ['src/components/game/imageLoader.ts', 'export function clearImageCache', '/** Een zelfgemaakt blad (tijd.ts). */\nexport function zetBeeld(src: string, c: HTMLCanvasElement) { imageCache.set(src, c as unknown as HTMLImageElement); }\nexport function clearImageCache'],
  ['src/components/game/buildingSprite.ts', /^/, "import { tijdBlad, tijdVak, isTijdBlad } from './tijd';\n"],
  ['src/components/game/buildingSprite.ts', '): SpriteSourceResult {\n', '): SpriteSourceResult {\n  const oud = tijdBlad(buildingType, building, tileX, tileY); if (oud) return oud;\n'],
  ['src/components/game/buildingSprite.ts', 'getSpriteCoords(buildingType, sheetWidth', 'getSpriteCoords(tijdVak(source, buildingType), sheetWidth'],
  ['src/components/game/buildingSprite.ts', /(const isConstructionPhase = )(building\.constructionProgress[\s\S]*?const isAbandoned = )/g, '$1!isTijdBlad(source.source) && $2!isTijdBlad(source.source) && '],
  ['src/lib/renderConfig.ts', 'const spriteKey = activePack.buildingToSprite[buildingType];\n  if (!spriteKey) return null;', "const spriteKey = buildingType[0] === '@' ? buildingType.slice(1) : activePack.buildingToSprite[buildingType];\n  if (!spriteKey) return null;"],
  ['src/lib/simulation.ts', /^/, "import { isMonument, monBlij } from './tijd';\n"],
  ['src/lib/simulation.ts', 'weerBlij(parkCount) +', 'weerBlij(parkCount) + monBlij() +'],
  ['src/lib/simulation.ts', 'if (zoneDemandValue < -20 && building.age > 30) {', 'if (zoneDemandValue < -20 && building.age > 30 && !isMonument(x, y)) {'],
  ['src/lib/simulation.ts', 'if (hasUtilitiesForConsolidation && building.age', 'if (hasUtilitiesForConsolidation && !isMonument(x, y) && building.age'],
  ['src/context/GameContext.tsx', "import { simulateTick", "import { magNu } from './tijd';\nimport { beginTijd } from '../../../stadstijd.js';\nimport { simulateTick"],
  ['src/context/GameContext.tsx', 'const newGame = useCallback((name?: string, size?: number) => {', 'const newGame = useCallback((name?: string, size?: number, tijd?: string) => {'],
  ['src/context/GameContext.tsx', '      ...fresh,\n      gameVersion: (prev', '      ...fresh, tijd: beginTijd(tijd),\n      gameVersion: (prev'],
  ['src/context/GameContext.tsx', "      if (tool === 'select') return prev;\n", "      if (tool === 'select' || !magNu(tool)) return prev;\n"],
  ['src/components/game/aircraftSystems.ts', /^/, "import { isNieuw } from './tijd';\n"],
  ['src/components/game/aircraftSystems.ts', 'helicoptersRef.current.length < maxHelicopters &&', 'isNieuw() && helicoptersRef.current.length < maxHelicopters &&'],
  ['src/components/game/bargeSystem.ts', /^/, "import { isNieuw } from './tijd';\n"],
  ['src/components/game/bargeSystem.ts', 'bargesRef.current.length < maxBarges &&', 'isNieuw() && bargesRef.current.length < maxBarges &&'],
  ['src/components/game/boatSystem.ts', /^/, "import { schip } from './stijl';\nimport { isNieuw } from './tijd';\n"],
  ['src/components/game/boatSystem.ts', 'Math.floor(docks.length * boatsPerDock)', 'Math.floor(docks.length * (isNieuw() ? boatsPerDock : 2))'],
  // een haven is 2 bij 2: ook het water aan de andere kant telt (anders voeren er geen boten)
  ['src/components/game/gridFinders.ts', 'const directions = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]];\n  for (const [dx, dy] of directions) {\n    const nx = dockX + dx;', 'const directions = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1], [2, 0], [0, 2], [2, 1], [1, 2]];\n  for (const [dx, dy] of directions) {\n    const nx = dockX + dx;'],
  ['src/components/game/boatSystem.ts', '      ctx.translate(boat.x, boat.y);\n', '      ctx.translate(boat.x, boat.y);\n      if (schip(ctx, boat.angle, boat.id)) { ctx.restore(); continue; }\n'],
  // spullen (handel.ts, handel.tsx): bijzondere gebouwen kosten ook spullen
  ['src/context/GameContext.tsx', "import { simulateTick", "import { genoegSpullen, betaalSpullen } from './handel';\nimport { simulateTick"],
  ['src/context/GameContext.tsx', 'if (cost > 0 && prev.stats.money < cost) return prev;', 'if ((cost > 0 && prev.stats.money < cost) || !genoegSpullen(prev, tool)) return prev;'],
  ['src/context/GameContext.tsx', '      if (nextState === prev) return prev;\n\n      if (cost > 0) {', '      if (nextState === prev) return prev;\n      nextState = betaalSpullen(nextState, tool);\n\n      if (cost > 0) {'],
  ['src/components/game/seaplaneSystem.ts', /^/, "import { isNieuw } from './tijd';\n"],
  ['src/components/game/seaplaneSystem.ts', 'seaplanesRef.current.length < maxSeaplanes &&', 'isNieuw() && seaplanesRef.current.length < maxSeaplanes &&'],
  ['src/components/game/roadDrawing.ts', /^/, "import { isNieuw } from './tijd';\n"],
  ['src/components/game/roadDrawing.ts', 'if (currentZoom >= LANE_MARKINGS_MIN_ZOOM) {', 'if (isNieuw() && currentZoom >= LANE_MARKINGS_MIN_ZOOM) {'],
  ['src/components/game/roadDrawing.ts', "if (mergeInfo.type !== 'single' && currentZoom", "if (isNieuw() && mergeInfo.type !== 'single' && currentZoom"],
  ['src/components/game/roadDrawing.ts', '    drawCrosswalks({', '    if (isNieuw()) drawCrosswalks({'],
  ['src/components/game/roadDrawing.ts', 'const skipTrafficLights = isMobile', 'const skipTrafficLights = !isNieuw() || isMobile'],
  ['src/components/game/trainSystem.ts', /^/, "import { stoomtrein } from './stijl';\nimport { isStoom, treinRij } from './tijd';\n"],
  ['src/components/game/trainSystem.ts', '  ctx.translate(carX, carY);\n  ctx.rotate(carAngle);\n', '  ctx.translate(carX, carY);\n  if (stoomtrein(ctx, carriage.type, carAngle)) { ctx.restore(); return; }\n  ctx.rotate(carAngle);\n'],
  ['src/components/game/trainSystem.ts', 'for (let i = train.carriages.length - 1; i >= 0; i--) {\n      const carriage', 'for (const i of treinRij(train)) {\n      const carriage'],
  ['src/components/game/trainSystem.ts', "if (train.type !== 'freight') {", "if (train.type !== 'freight' && !isStoom()) {"],
  ['src/components/game/trainSystem.ts', "train.type === 'freight' && train.smoke", "(train.type === 'freight' || isStoom()) && train.smoke"],
  ['src/components/Game.tsx', "  const [navigationTarget,", "  useEffect(() => { window.dispatchEvent(new CustomEvent('stekky-kies', { detail: selectedTile })); }, [selectedTile]);\n  const [navigationTarget,"],
  // de versie voor de computer
  // de uitleg in stappen (uitleg.tsx, stadsuitleg.js) in plaats van de eerste twee tips; losse tips pas als de uitleg klaar is
  ['src/hooks/useTipSystem.ts', "import { msg } from 'gt-next';", "import { msg } from 'gt-next';\nimport { schoon, tipsMogen } from '../../../stadsuitleg.js';"],
  ['src/hooks/useTipSystem.ts', '    if (isVisible) return;\n', "    if (isVisible || !tipsMogen(schoon(JSON.parse(localStorage.getItem('stekky-uitleg') || 'null')))) return;\n"],
  ['src/hooks/useTipSystem.ts', '      return !hasAnyZone && !hasAnyBuilding;', '      return false;'],
  ['src/hooks/useTipSystem.ts', 'return hasZonedTiles && (!hasPowerPlant || !hasWaterTower || !hasRoad);', 'return false;'],
  // geen lege balk meer boven het spel: ruimte voor het ☰-menu van Stekky, dat nu over de balk van de stad ligt
  ['src/components/game/TopBar.tsx', 'h-14 bg-card border-b border-border flex items-center justify-between px-4', 'h-14 bg-card border-b border-border flex items-center justify-between pl-4 pr-[60px]'],
  ['src/components/mobile/MobileTopBar.tsx', 'flex items-center justify-between px-3 py-1.5', 'sm-boven flex items-center justify-between pl-3 pr-3 py-1.5'],
  // 30 dec 2026 (Marcel): geen zijbalk meer, maar hetzelfde menu onderin als op de telefoon (menu.tsx, met pc)
  ['src/components/Game.tsx', "import { Sidebar } from '@/components/game/Sidebar';\n", ''],
  ['src/components/Game.tsx', 'w-full h-full min-h-[720px] overflow-hidden bg-background flex">\n        <Sidebar onExit={onExit} />\n', 'w-full h-full overflow-hidden bg-background flex flex-col">\n'],
  ['src/components/Game.tsx', 'flex-1 flex flex-col ml-56', 'flex-1 min-h-0 flex flex-col'],
  ['src/components/Game.tsx', "            )}\n          </div>\n        </div>\n        \n        {state.activePanel === 'budget'", "            )}\n          </div>\n        </div>\n        <MobileToolbar pc onOpenPanel={(panel) => setActivePanel(panel)} overlayMode={overlayMode} setOverlayMode={setOverlayMode} />\n        {state.activePanel === 'budget'"],
  ['src/components/Game.tsx', "import { OverlayModeToggle } from '@/components/game/OverlayModeToggle';\n", ''],   // de kaartlagen staan met hun naam bij Mijn stad
  ['src/components/Game.tsx', '            <OverlayModeToggle overlayMode={overlayMode} setOverlayMode={setOverlayMode} />\n', ''],
  ['src/components/game/CanvasIsometricGrid.tsx', 'x: isMobile ? 200 : 620, y: isMobile ? 100 : 160', 'x: isMobile ? 200 : window.innerWidth / 2 - 32, y: isMobile ? 100 : -80'],   // de stad in het midden, niet vooral lucht
  ['src/components/game/MiniMap.tsx', 'fixed bottom-6 right-8 p-3 shadow-lg bg-card/90 border-border/70 z-50', 'absolute bottom-4 right-4 p-3 shadow-lg bg-card/90 border-border/70 z-30'],
  ['src/components/game/TopBar.tsx', "import { msg, useMessages } from 'gt-next';", 'import { msg, useMessages' + GT],
  ['src/components/game/TopBar.tsx', '{monthNames[month - 1]}', '{vertaal(monthNames[month - 1])}'],
  ['src/components/game/TopBar.tsx', "title={s === 0 ? 'Pause' : s === 1 ? 'Normal' : s === 2 ? 'Fast' : 'Very Fast'}", "title={vertaal(s === 0 ? 'Pause' : s === 1 ? 'Normal' : s === 2 ? 'Fast' : 'Very Fast')}"],
  ['src/components/game/TopBar.tsx', 'label="R"', "label={isNL ? 'W' : 'R'}"],
  ['src/components/game/TopBar.tsx', 'label="C"', "label={isNL ? 'K' : 'C'}"],
  ['src/components/game/TopBar.tsx', 'label="I"', "label={isNL ? 'F' : 'I'}"],
  ['src/components/game/MiniMap.tsx', "import { msg } from 'gt-next';", 'import { msg' + GT],
  ['src/components/game/MiniMap.tsx', />([RCIS])<\/span>/g, ">{vertaal('kaart-$1').replace('kaart-', '')}</span>"],
  ['src/components/game/panels/TileInfoPanel.tsx', "import { CloseIcon }", "import { vertaal, isNL } from 'gt-next';\nimport { CloseIcon }"],
  ['src/components/game/panels/TileInfoPanel.tsx', />([A-Z][A-Za-z !]+)<\/(span|div)>/g, ">{vertaal('$1')}</$2>"],
  ['src/components/game/panels/TileInfoPanel.tsx', "tile.building.type.replace(/_/g, ' ')", "(isNL ? vertaal('@' + tile.building.type).replace('@', '') : tile.building.type).replace(/_/g, ' ')"],
  ['src/components/game/panels/TileInfoPanel.tsx', "tile.zone === 'none' ? 'Unzoned' : tile.zone}", "isNL ? vertaal('@' + tile.zone) : tile.zone === 'none' ? 'Unzoned' : tile.zone}"],
  ['src/components/game/panels/TileInfoPanel.tsx', "? 'Connected' : 'No Power'", "? vertaal('Connected') : vertaal('No Power')"],
  ['src/components/game/panels/TileInfoPanel.tsx', "? 'Connected' : 'No Water'", "? vertaal('Connected') : vertaal('No Water')"],
  ['src/components/game/panels/TileInfoPanel.tsx', '% damage', "% {vertaal('damage')}"],
  ['src/components/game/panels/TileInfoPanel.tsx', 'Tile ({x}, {y})', "{vertaal('Tile')} ({x}, {y})"],
  ['src/components/game/panels/TileInfoPanel.tsx', 'nextEffectiveRange} tiles', "nextEffectiveRange} {vertaal('tiles')}"],
  ['src/components/game/panels/TileInfoPanel.tsx', 'Upgrade to Level {', "{vertaal('Upgrade to Level')} {"],
  ['src/components/game/panels/TileInfoPanel.tsx', /\n( +)(Insufficient funds|Building under construction|Building is abandoned)\n/g, "\n$1{vertaal('$2')}\n"],
  // schermen
  ['src/components/game/panels/BudgetPanel.tsx', "import { msg, useMessages } from 'gt-next';", 'import { msg, useMessages' + GT],
  ['src/components/game/panels/BudgetPanel.tsx', /\/mo\b/g, "{isNL ? '/mnd' : '/mo'}"],
  ['src/components/game/panels/BudgetPanel.tsx', '{cat.name}', '{vertaal(cat.name)}'],
  ['src/components/game/panels/AdvisorsPanel.tsx', "import { msg, useMessages } from 'gt-next';", 'import { msg, useMessages' + GT],
  ['src/components/game/panels/AdvisorsPanel.tsx', '{grade}\n', "{isNL ? Math.max(1, avgRating / 10).toFixed(1).replace('.', ',') : grade}\n"],   // een schoolcijfer in plaats van A tot F
  ['src/components/game/panels/AdvisorsPanel.tsx', 'text-3xl font-black', 'text-2xl font-black'],
  ['src/components/game/panels/AdvisorsPanel.tsx', '{advisor.name}', '{vertaal(advisor.name)}'],
  ['src/components/game/panels/AdvisorsPanel.tsx', '{advisor.priority}\n', '{vertaal(advisor.priority)}\n'],
  ['src/components/game/panels/AdvisorsPanel.tsx', '{msg}</div>', '{vertaal(msg)}</div>'],
  ['src/components/game/panels/SettingsPanel.tsx', /<div className="py-2">\s*<Label>\{m\(UI_LABELS\.spritePack\)\}[\s\S]*?<LocaleSelector \/>\s*<\/div>/, ''],
  ['src/components/game/panels/SettingsPanel.tsx', /<div className="text-\[10px\][^\n]*UI_LABELS\.developerTools[\s\S]*?(?=<div className="mt-4 pt-4 border-t border-border">)/, ''],
  ['src/lib/simulation.ts', "messages: [\n        `${abandonedBuildings} abandoned building", "messages: isNL ? [\n        abandonedBuildings + (abandonedBuildings > 1 ? ' gebouwen staan' : ' gebouw staat') + ' leeg in je stad.',\n        'Er is te veel van gebouwd.',\n        'Laat je stad groeien, of wacht tot er iets nieuws komt.'\n      ] : [\n        `${abandonedBuildings} abandoned building"],
  // de dag begint om 8 uur 's ochtends in plaats van middernacht: een nieuwe stad begint dan licht
  ['src/lib/simulation.ts', 'Math.floor((totalTicks % cycleLength) / cycleLength * 24)', '(Math.floor((totalTicks % cycleLength) / cycleLength * 24) + 8) % 24'],
  ['src/lib/simulation.ts', /^/, "import { isNL } from 'gt-next';\n"],
  // de stijl van Marcel: gras, water, wegen, stoepen en auto's met zijn tekeningen (stijl.ts)
  ['src/components/game/CanvasIsometricGrid.tsx', "import { loadImage, loadSpriteImage,", "import { verf, waterRuit, laadStijl, zetSchaal } from './stijl';\nimport { eiland } from './eiland';\nimport { loadImage, loadSpriteImage,"],
  ['src/components/game/CanvasIsometricGrid.tsx', '    loadImage(WATER_ASSET_PATH).catch(console.error);', '    loadImage(WATER_ASSET_PATH).catch(console.error); laadStijl();'],
  ['src/components/game/CanvasIsometricGrid.tsx', '      // Disable image smoothing for crisp pixel art\n      ctx.imageSmoothingEnabled = false;', '      ctx.imageSmoothingEnabled = true; zetSchaal(zoom * dpr);'],
  ['src/components/game/CanvasIsometricGrid.tsx', 'buildingsCtx.imageSmoothingEnabled = false;', 'buildingsCtx.imageSmoothingEnabled = true;'],
  ['src/components/game/CanvasIsometricGrid.tsx', `        ctx.fillStyle = topColor;
        ctx.beginPath();
        ctx.moveTo(x + w / 2, y);
        ctx.lineTo(x + w, y + h / 2);
        ctx.lineTo(x + w / 2, y + h);
        ctx.lineTo(x, y + h / 2);
        ctx.closePath();
        ctx.fill();`, `        const kaal = topColor === '#4a7c3f' && grasLigtEr;   // het gras ligt er al, in één keer over de hele kaart
        if (!kaal) ctx.fillStyle = verf(topColor);
        if (!kaal || currentZoom >= 0.6) {
        ctx.beginPath();
        ctx.moveTo(x + w / 2, y - .4);
        ctx.lineTo(x + w + .6, y + h / 2);
        ctx.lineTo(x + w / 2, y + h + .4);
        ctx.lineTo(x - .6, y + h / 2);
        ctx.closePath();
        }
        if (!kaal) ctx.fill();`],
  // de lucht (lucht.tsx) ligt achter de kaart: die is buiten de stad doorzichtig, met de rand van het eiland eronder
  ['src/components/game/CanvasIsometricGrid.tsx', '      ctx.fillStyle = bgCache.gradient;\n      ctx.fillRect(0, 0, canvas.width, canvas.height);', '      ctx.clearRect(0, 0, canvas.width, canvas.height);'],
  ['src/components/game/CanvasIsometricGrid.tsx', '    // Draw tiles in isometric order (back to front)', `    eiland(ctx, gridSize);
    const grasLigtEr = verf('#4a7c3f') !== '#4a7c3f';
    if (grasLigtEr) {
      const r = gridSize * TILE_WIDTH / 2, d = gridSize * TILE_HEIGHT / 2, m = TILE_WIDTH / 2;
      ctx.fillStyle = verf('#4a7c3f'); ctx.beginPath(); ctx.moveTo(m, 0); ctx.lineTo(m + r, d); ctx.lineTo(m, 2 * d); ctx.lineTo(m - r, d); ctx.closePath(); ctx.fill();
    }
    // Draw tiles in isometric order (back to front)`],
  ['src/components/game/CanvasIsometricGrid.tsx', '          ctx.strokeStyle = strokeColor;\n          ctx.lineWidth = 0.5;\n          ctx.stroke();', "          ctx.strokeStyle = strokeColor === '#2d4a26' ? 'rgba(45,74,38,.22)' : strokeColor;\n          ctx.lineWidth = 0.5;\n          ctx.stroke();"],
  ['src/components/game/CanvasIsometricGrid.tsx', '      const waterImage = getCachedImage(WATER_ASSET_PATH);\n      if (!waterImage) return;', '      if (waterRuit(ctx, screenX, screenY)) return;\n      const waterImage = getCachedImage(WATER_ASSET_PATH);\n      if (!waterImage) return;'],
  ['src/components/game/CanvasIsometricGrid.tsx', "        if (buildingType === 'water') {\n          const waterImage", "        if (buildingType === 'water') {\n          if (waterRuit(ctx, x, y)) return;\n          const waterImage"],
  ['src/components/game/CanvasIsometricGrid.tsx', "ctx.fillStyle = '#4a4a4a';", "ctx.fillStyle = verf('#4a4a4a');"],
  ['src/components/game/CanvasIsometricGrid.tsx', "ctx.fillStyle = '#5B6345';", "ctx.fillStyle = verf('#5B6345');"],
  ['src/components/game/drawing.ts', "import { TILE_WIDTH, TILE_HEIGHT } from './types';", "import { TILE_WIDTH, TILE_HEIGHT } from './types';\nimport { verf } from './stijl';"],
  ['src/components/game/drawing.ts', 'ctx.fillStyle = colors.top;', 'ctx.fillStyle = verf(colors.top);'],
  ['src/components/game/drawing.ts', 'ctx.strokeStyle = colors.stroke;', "ctx.strokeStyle = colors.stroke === '#2d4a26' ? 'rgba(45,74,38,.22)' : colors.stroke === '#374151' ? 'rgba(90,75,55,.35)' : colors.stroke;"],
  ['src/components/game/drawing.ts', 'ctx.fillStyle = FOUNDATION_COLORS.top;', 'ctx.fillStyle = verf(FOUNDATION_COLORS.top);'],
  ['src/components/game/drawing.ts', /ctx\.fillStyle = BEACH_COLORS\.fill;/g, 'ctx.fillStyle = verf(BEACH_COLORS.fill);'],
  ['src/components/game/roadDrawing.ts', "import { TILE_WIDTH, TILE_HEIGHT } from './types';", "import { TILE_WIDTH, TILE_HEIGHT } from './types';\nimport { verf } from './stijl';"],
  ['src/components/game/roadDrawing.ts', 'const sidewalkColor = ROAD_COLORS.SIDEWALK;', 'const sidewalkColor = verf(ROAD_COLORS.SIDEWALK);'],
  ['src/components/game/roadDrawing.ts', "ctx.fillStyle = mergeInfo.type === 'highway' ? '#3d3d3d' : \n                  mergeInfo.type === 'avenue' ? '#454545' : ROAD_COLORS.ASPHALT;", "ctx.fillStyle = verf(mergeInfo.type === 'highway' ? '#3d3d3d' : mergeInfo.type === 'avenue' ? '#454545' : ROAD_COLORS.ASPHALT);"],
  ['src/components/game/railSystem.ts', "import { TILE_WIDTH, TILE_HEIGHT, CarDirection } from './types';", "import { TILE_WIDTH, TILE_HEIGHT, CarDirection } from './types';\nimport { verf } from './stijl';"],
  ['src/components/game/railSystem.ts', 'ctx.fillStyle = RAIL_COLORS.BALLAST;', 'ctx.fillStyle = verf(RAIL_COLORS.BALLAST);'],
  ['src/components/game/vehicleSystems.ts', "import { BuildingType, Tile } from '@/types/game';", "import { BuildingType, Tile } from '@/types/game';\nimport { voertuig } from './stijl';"],
  ['src/components/game/vehicleSystems.ts', '      ctx.translate(carX, carY);\n', "      ctx.translate(carX, carY);\n      if (voertuig(ctx, 'auto', car.direction, car.id)) { ctx.restore(); return; }\n"],
  ['src/components/game/vehicleSystems.ts', '      ctx.translate(busX, busY);\n', "      ctx.translate(busX, busY);\n      if (voertuig(ctx, 'bus', bus.direction)) { ctx.restore(); return; }\n"],
  ['src/components/game/vehicleSystems.ts', '      ctx.translate(vehicleX, vehicleY);\n', "      ctx.translate(vehicleX, vehicleY);\n      if (voertuig(ctx, vehicle.type === 'fire_truck' ? 'fire_truck' : 'police', vehicle.direction, 0, vehicle.flashTimer)) { ctx.restore(); return; }\n"],
]
// brand en misdaad: in het Nederlands één gewone melding per soort (IsoCity heeft er 70 in het Engels)
const MELDING = { getFireNameForTile: 'Brand', getFireDescriptionForTile: 'De brandweer komt eraan. Bouw een kazerne in de buurt, dan gaat het sneller.', getCrimeName: 'Misdaad', getCrimeDescription: 'De politie gaat erheen. Met een politiebureau in de buurt gebeurt dit minder.' }

const HIERHEEN = {
  'gt-next': 'gt.tsx', 'gt-next/client': 'gt.tsx', 'next/image': 'leeg.tsx', 'next/navigation': 'leeg.tsx',
  '@/context/MultiplayerContext': 'leeg.tsx', '@/components/multiplayer/ShareModal': 'leeg.tsx', '@/hooks/useCheatCodes': 'leeg.tsx', '@/hooks/useMultiplayerSync': 'leeg.tsx',
  '@/components/mobile/MobileToolbar': 'menu.tsx',   // ons eigen menu
  '@/components/VinnieDialog': 'leeg.tsx', '@/components/ui/LanguageSelector': 'leeg.tsx', './SpriteTestPanel': 'leeg.tsx',
}
const gedaan = new Set()
function pasAan(rel, t) {
  PLEKKEN.forEach(([b, zoek, door], i) => {
    if (b !== rel) return
    const nieuw = typeof zoek === 'string' ? t.split(zoek).join(door) : t.replace(zoek, door)
    if (nieuw === t) throw new Error('Niet gevonden in ' + rel + ': ' + String(zoek).slice(0, 80))
    t = nieuw; gedaan.add(i)
  })
  if (rel === 'src/components/game/incidentData.ts') {
    for (const [f, zin] of Object.entries(MELDING)) {
      const re = new RegExp('(export function ' + f + '\\([^)]*\\)[^{]*\\{)')
      if (!re.test(t)) throw new Error('Niet gevonden: ' + f)
      t = t.replace(re, '$1\n  if (isNL) return ' + JSON.stringify(zin) + ';')
    }
    t = "import { isNL } from 'gt-next';\n" + t
  }
  return t
}

const zoekBestand = p => { for (const e of ['', '.tsx', '.ts', '/index.ts', '/index.tsx']) if (existsSync(p + e) && statSync(p + e).isFile()) return p + e; return null }
const compiler = eis.resolve('babel-plugin-react-compiler')
const plugin = {
  name: 'stekky',
  setup(b) {
    b.onResolve({ filter: /.*/ }, a => {
      if (a.path === './opslag' || a.path === './stijl' || a.path === './eiland' || a.path === './weer' || a.path === './tijd' || a.path === './handel') return { path: path.join(HIER, a.path + '.ts') }
      if (a.path === '../../../stadstijd.js' || a.path === '../../../stadshandel.js' || a.path === '../../../stadsuitleg.js') return { path: path.join(HIER, a.path) }
      if (HIERHEEN[a.path]) return { path: path.join(HIER, HIERHEEN[a.path]) }
      if (a.path.startsWith('@/')) { const p = zoekBestand(path.join(BRON, 'src', a.path.slice(2))); if (p) return { path: p } }
      if (a.importer.startsWith(HIER) && !a.path.startsWith('.')) return { path: eis.resolve(a.path) }
    })
    b.onLoad({ filter: /[\\/]src[\\/].*\.tsx?$/ }, a => {
      if (a.path.includes('node_modules')) return
      const rel = path.relative(BRON, a.path).split(path.sep).join('/')
      let t = pasAan(rel, readFileSync(a.path, 'utf8'))
      if (rel === 'src/lib/saveWorkerManager.ts') {   // de achtergrondwerker zit in hetzelfde bestand (als blob)
        const w = esbuild.buildSync({ entryPoints: [path.join(BRON, 'src/lib/saveWorker.ts')], bundle: true, minify: true, write: false, target: 'es2020' }).outputFiles[0].text
        t = t.replace("new Worker(new URL('./saveWorker.ts', import.meta.url))", 'new Worker(URL.createObjectURL(new Blob([' + JSON.stringify(w) + "], { type: 'text/javascript' })))")
      }
      if (rel.endsWith('.tsx') || rel.startsWith('src/hooks/')) {   // net als bij de maker: de React Compiler (minder rekenwerk per beeld)
        t = babel.transformSync(t, { filename: a.path, babelrc: false, configFile: false, parserOpts: { plugins: ['typescript', 'jsx'] }, plugins: [compiler], compact: false }).code
      }
      return { contents: t, loader: rel.endsWith('.tsx') ? 'tsx' : 'ts' }
    })
  },
}

rmSync(UIT, { recursive: true, force: true }); mkdirSync(path.join(UIT, 'assets'), { recursive: true })
const r = await esbuild.build({
  entryPoints: [path.join(HIER, 'main.tsx')], bundle: true, minify: true, metafile: true, outfile: path.join(UIT, 'isocity.js'), target: 'es2020', jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"', localStorage: 'stadOpslag' }, inject: [path.join(HIER, 'opslag.ts')],
  plugins: [plugin], legalComments: 'none', logLevel: 'warning', drop: [], pure: ['console.log', 'console.debug'], nodePaths: [path.join(BRON, 'node_modules')],
  banner: { js: '/*! IsoCity (c) 2025 amilich, MIT - zie LICENSE.txt. Gebouwd met tests/gen/isocity/bouw.mjs; niet met de hand aanpassen. */' },
})
PLEKKEN.forEach(([b, zoek], i) => { if (!gedaan.has(i)) throw new Error('Niet gebruikt: ' + b + ' ' + String(zoek).slice(0, 60)) })

// de stijl (Tailwind): alleen wat het spel gebruikt
const inBundel = Object.keys(r.metafile.inputs).map(f => path.resolve(f)).filter(f => /\.tsx?$/.test(f) && !f.includes('node_modules'))
const conf = eis('./tailwind.config.js')
const css = await postcss([tailwind({ ...conf, content: inBundel.map(f => f.startsWith(HIER) ? f : ({ raw: pasAan(path.relative(BRON, f).split(path.sep).join('/'), readFileSync(f, 'utf8')), extension: 'tsx' })) }), eis('autoprefixer')])
  .process(readFileSync(path.join(BRON, 'src/app/globals.css'), 'utf8') + readFileSync(path.join(HIER, 'stad.css'), 'utf8'), { from: undefined })
writeFileSync(path.join(UIT, 'isocity.css'), (await esbuild.transform(css.css, { loader: 'css', minify: true })).code)

// de plaatjes die het spel noemt (als WebP), de pagina en de licentie
const js = readFileSync(path.join(UIT, 'isocity.js'), 'utf8')
for (const [, naam] of new Set([...js.matchAll(/assets\/([\w-]+)\.png/g), ['', 'tijd_o'], ['', 'tijd_m'], ['', 'tijd_s']].map(m => m[1])).entries()) {
  if (/harry|china/.test(naam)) continue   // andere bouwstijlen, die gebruikt Stekky niet
  const van = path.join(BRON, 'public/assets', naam + '.webp'), naarPad = path.join(UIT, 'assets', naam + '.webp')
  // een blad dat Marcel opnieuw tekende (tests/gen/isocity/stijl.py) gaat voor
  const eigen = path.join(HIER, 'stijl', naam + '.webp')
  if (existsSync(eigen)) { copyFileSync(eigen, naarPad); continue }
  if (/^water$|_planes$/.test(naam)) { copyFileSync(van, naarPad); continue }   // die hebben geen rode achtergrond
  const { data, info } = await sharp(van).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  for (let i = 0; i < data.length; i += 4) if (Math.hypot(data[i] - 255, data[i + 1], data[i + 2]) <= 155) data[i] = data[i + 1] = data[i + 2] = data[i + 3] = 0   // zelfde grens als IsoCity
  await sharp(data, { raw: info }).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(naarPad)
}
copyFileSync(path.join(HIER, 'index.html'), path.join(UIT, 'index.html'))
copyFileSync(path.join(HIER, 'stijl/logo.webp'), path.join(UIT, 'logo.webp'))   // het logo van Marcel (logo.py), voor isocity-ui.js
copyFileSync(path.join(HIER, 'LEESMIJ.txt'), path.join(UIT, 'LEESMIJ.txt'))
copyFileSync(path.join(BRON, 'LICENSE'), path.join(UIT, 'LICENSE.txt'))
// de licenties van alle pakketten die in het script zitten
const pakketten = [...new Set(Object.keys(r.metafile.inputs).map(f => (/node_modules\/((?:@[^/]+\/)?[^/]+)\/(?!.*node_modules)/.exec(f) || [])[1]).filter(Boolean))].sort()
writeFileSync(path.join(UIT, 'LICENSE-pakketten.txt'), 'Deze open-source pakketten zitten in isocity.js.\n\n' + pakketten.map(n => {
  const map = path.join(BRON, 'node_modules', n), info = JSON.parse(readFileSync(path.join(map, 'package.json'), 'utf8')), f = readdirSync(map).find(x => /^licen[cs]e/i.test(x))
  return '=== ' + n + ' ' + info.version + ' (' + info.license + ')\n' + (f ? readFileSync(path.join(map, f), 'utf8').trim() : (typeof info.repository === 'object' ? info.repository.url : info.repository || info.homepage || '')) + '\n'
}).join('\n'))
const maat = d => readdirSync(d, { withFileTypes: true }).reduce((n, f) => n + (f.isDirectory() ? maat(path.join(d, f.name)) : statSync(path.join(d, f.name)).size), 0)
console.log('Klaar:', UIT, (maat(UIT) / 1e6).toFixed(1) + ' MB, isocity.js', (js.length / 1e6).toFixed(2) + ' MB')
