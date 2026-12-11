// netwerk.js (11 dec 2026) - gedeeld door de edge functions die zelf iets van internet halen (rss-ophalen, fediverse).
// Geen Deno of internet nodig, dus Node kan het testen (tests/security/test-prive-adressen.mjs).
//
// privéIp(ip): hoort dit IP-adres (na het opzoeken van een naam) bij een eigen netwerk, het toestel zelf of iets anders
// dat niet op het gewone internet hoort? Dan halen de functies er niets op (bescherming tegen "SSRF": iemand laat onze
// server iets binnen het eigen netwerk van Supabase opvragen).
//
// Nieuw t.o.v. de oude versie (die stond twee keer, in rss-ophalen/feed.js en fediverse/regels.js): IPv6 wordt eerst
// helemaal uitgeschreven, zodat ook deze vormen worden herkend:
//   ::ffff:7f00:1 en 0:0:0:0:0:ffff:127.0.0.1   (een IPv4-adres in IPv6-jas)
//   ::127.0.0.1                                (oude IPv4-compatibele vorm)
//   2002:7f00:1::                               (6to4: er zit een IPv4-adres in)
//   2001:0::/32 (Teredo), fec0::/10 (oud site-local), 100::/64 (weggooiblok), 0:0:0:0:0:0:0:1
// Onbekend of onleesbaar = voor de zekerheid privé.

function privéV4(a, b, c) {
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || (a === 192 && b === 0 && (c === 0 || c === 2)) ||
    (a === 198 && (b === 18 || b === 19)) || (a === 198 && b === 51 && c === 100) || (a === 203 && b === 0 && c === 113) ||
    a >= 224
}

function leesV4(s) {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s)
  if (!m) return null
  const d = m.slice(1).map(Number)
  return d.every(n => n <= 255) ? d : null
}

// IPv6 naar 8 getallen van 16 bits (of null als het geen geldig adres is)
function leesV6(s) {
  if (!/^[0-9a-f:.]+$/.test(s) || (s.match(/::/g) || []).length > 1) return null
  let staart = []
  const v4 = /(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/.exec(s)
  if (v4) {
    const d = leesV4(v4[1])
    if (!d) return null
    staart = [(d[0] << 8) | d[1], (d[2] << 8) | d[3]]
    s = s.slice(0, -v4[1].length)
    if (!s.endsWith('::')) {
      if (!s.endsWith(':')) return null
      s = s.slice(0, -1)
    }
  }
  const groepen = g => (g === '' ? [] : g.split(':'))
  let delen
  if (s.includes('::')) {
    const [voor, na] = s.split('::')
    const v = groepen(voor), n = groepen(na)
    const tekort = 8 - staart.length - v.length - n.length
    if (tekort < 1) return null
    delen = [...v, ...Array(tekort).fill('0'), ...n]
  } else {
    delen = groepen(s)
    if (delen.length + staart.length !== 8) return null
  }
  const getallen = []
  for (const d of delen) {
    if (!/^[0-9a-f]{1,4}$/.test(d)) return null
    getallen.push(parseInt(d, 16))
  }
  return [...getallen, ...staart]
}

export function privéIp(ip) {
  const s = String(ip || '').trim().toLowerCase().replace(/^\[|\]$/g, '').replace(/%.*$/, '')
  const d4 = leesV4(s)
  if (d4) return privéV4(d4[0], d4[1], d4[2])
  if (!s.includes(':')) return true // geen IP-adres: voor de zekerheid privé
  const g = leesV6(s)
  if (!g) return true
  const v4uit = (hoog, laag) => privéV4(hoog >> 8, hoog & 255, laag >> 8)
  const nullen = n => g.slice(0, n).every(x => x === 0)
  if (nullen(8)) return true // ::
  if (nullen(7) && g[7] === 1) return true // ::1
  if (nullen(5) && g[5] === 0xffff) return v4uit(g[6], g[7]) // ::ffff:a.b.c.d
  if (nullen(6)) return true // ::a.b.c.d (oud, en nergens meer nodig)
  if (g[0] === 0x64 && g[1] === 0xff9b) return true // NAT64
  if (g[0] === 0x0100 && g[1] === 0 && g[2] === 0 && g[3] === 0) return true // 100::/64
  if (g[0] === 0x2002) return v4uit(g[1], g[2]) // 6to4
  if (g[0] === 0x2001 && g[1] === 0) return true // Teredo
  if (g[0] === 0x2001 && g[1] === 0x0db8) return true // documentatie
  if (g[0] === 0x2001 && g[1] < 0x0200) return true // 2001::/23: speciale blokken
  return (g[0] & 0xfe00) === 0xfc00 || // fc00::/7 eigen netwerk
    (g[0] & 0xffc0) === 0xfe80 || // fe80::/10 link-local
    (g[0] & 0xffc0) === 0xfec0 || // fec0::/10 oud site-local
    (g[0] & 0xff00) === 0xff00 // ff00::/8 multicast
}
