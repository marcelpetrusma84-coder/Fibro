import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const lees = bestand => readFileSync(new URL('../../' + bestand, import.meta.url), 'utf8')
const manifest = JSON.parse(lees('manifest.json'))
assert.equal(manifest.name, 'Stekky')
assert.equal(manifest.display, 'standalone')
assert.equal(manifest.id, '/Fibro/', 'bestaande installaties behouden hun app-identiteit')
for (const icoon of [...manifest.icons, ...manifest.shortcuts.flatMap(s => s.icons)]) {
  assert.ok(existsSync(new URL('../../' + icoon.src.split('?')[0], import.meta.url)))
  assert.match(icoon.src, /\?v=5$/)
  const png = readFileSync(new URL('../../' + icoon.src.split('?')[0], import.meta.url))
  assert.equal(png.subarray(1, 4).toString(), 'PNG')
  assert.equal(png.readUInt32BE(16), Number(icoon.sizes.split('x')[0]))
}
assert.ok(existsSync(new URL('../../icon-badge.png', import.meta.url)))
const pngBreedte = bestand => readFileSync(new URL('../../' + bestand, import.meta.url)).readUInt32BE(16)
assert.equal(pngBreedte('apple-touch-icon.png'), 180)
assert.equal(pngBreedte('icon-badge.png'), 96)
for (const [dichtheid, maat] of Object.entries({ mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 })) {
  assert.equal(pngBreedte(`android/app/src/main/res/mipmap-${dichtheid}/ic_launcher.png`), maat)
  assert.equal(pngBreedte(`android/app/src/main/res/drawable-${dichtheid}/ic_notification_icon.png`), maat / 2)
}
for (const pagina of ['index.html', 'login.html', 'setup.html']) {
  assert.match(lees(pagina), /installatie\.js\?v=1/)
  assert.match(lees(pagina), /manifest\.json\?v=5/)
  assert.match(lees(pagina), /apple-touch-icon\.png\?v=5/, 'iPhone krijgt het nieuwe icoon ook bij de eerste installatie')
}
assert.match(lees('invite.html'), /apple-touch-icon\.png\?v=5/)
assert.ok(lees('index.html').indexOf("Icon op desktop plaatsen") > lees('index.html').indexOf('Stekky als app installeren'))

// De browser-installatievraag wordt bij het openen bewaard en mag maar eenmaal worden gebruikt.
const events = new Map(), venster = { addEventListener: (naam, fn) => events.set(naam, fn), dispatchEvent: () => {} }
runInNewContext(lees('installatie.js'), { window: venster, Event: class { constructor(type) { this.type = type } } })
let gevraagd = 0, voorkomen = 0
events.get('beforeinstallprompt')({ preventDefault() { voorkomen++ }, prompt() { gevraagd++ }, userChoice: Promise.resolve({ outcome: 'accepted' }) })
assert.equal(voorkomen, 1)
assert.equal(venster.StekkyInstall.beschikbaar(), true)
assert.equal(await venster.StekkyInstall.open(), true)
assert.equal(gevraagd, 1)
assert.equal(await venster.StekkyInstall.open(), false, 'de installatievraag wordt niet tweemaal gebruikt')
events.get('appinstalled')()
assert.equal(venster.StekkyInstall.beschikbaar(), false)

// De knop in Instellingen herstelt het pushabonnement en plaatst een echte lokale systeemmelding.
let bron = lees('meldingen-aan.js').replace(/^import \{ iphoneZonderApp, openBeginschermUitleg \} from .*$/m,
  'const iphoneZonderApp = () => globalThis.__iphone; const openBeginschermUitleg = () => {}')
assert.ok(!/^import /m.test(bron))
const volgorde = [], getoond = [], eerdere = []
const registratie = {
  scope: 'https://stekky.example/',
  pushManager: {
    getSubscription: async () => ({ toJSON: () => ({ endpoint: 'https://push.example/1' }) }),
  },
  getNotifications: async () => eerdere,
  showNotification: async (titel, opties) => { volgorde.push('melding'); getoond.push({ titel, opties }) },
}
globalThis.window = { Notification: true, PushManager: true, T: s => s }
globalThis.__iphone = false
globalThis.Notification = {
  permission: 'default',
  requestPermission() { volgorde.push('toestemming'); this.permission = 'granted'; return Promise.resolve('granted') },
}
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {
  serviceWorker: { register: async () => { volgorde.push('registratie'); return registratie }, ready: Promise.resolve(registratie) },
} })
const api = await import('data:text/javascript;base64,' + Buffer.from(bron).toString('base64'))
const supabase = { from: () => ({ upsert: async () => { volgorde.push('server'); return { error: null } } }) }
assert.equal(await api.testMeldingenpaneel(supabase, 'gebruiker-1'), 'getoond')
assert.deepEqual(volgorde, ['toestemming', 'registratie', 'server', 'melding'])
assert.equal(getoond[0].opties.badge, 'https://stekky.example/icon-badge.png?v=1')
assert.equal(getoond[0].opties.icon, 'https://stekky.example/icon-192.png?v=5')
assert.equal(getoond[0].opties.data.url, 'https://stekky.example/index.html')
Notification.permission = 'denied'
assert.equal(await api.testMeldingenpaneel(supabase, 'gebruiker-1'), 'geweigerd')
assert.equal(getoond.length, 1)
console.log('installatie en meldingenpaneel: ok')
