// test-prive-adressen.mjs (11 dec 2026, beveiligingstestset): privéIp (supabase/functions/_shared/netwerk.js) herkent
// elk adres dat niet op het gewone internet hoort, ook in de lastige IPv6-vormen. rss-ophalen en fediverse halen niets
// op van zo'n adres (bescherming tegen "SSRF": iemand laat onze server iets in het eigen netwerk van Supabase opvragen,
// zoals 169.254.169.254, waar een server zijn eigen geheimen kan opvragen).
import assert from 'node:assert/strict'

const { privéIp } = await import('../../supabase/functions/_shared/netwerk.js')
const F = await import('../../supabase/functions/rss-ophalen/feed.js')
const R = await import('../../supabase/functions/fediverse/regels.js')
assert.equal(F.privéIp, privéIp, 'rss-ophalen gebruikt de gedeelde versie')
assert.equal(R.privéIp, privéIp, 'fediverse gebruikt de gedeelde versie')

const PRIVÉ = [
  // IPv4
  '0.0.0.0', '10.1.2.3', '127.0.0.1', '127.255.255.254', '169.254.169.254', '172.16.0.1', '172.31.255.255',
  '192.168.1.1', '100.64.0.1', '100.127.255.255', '192.0.0.8', '192.0.2.1', '198.18.0.1', '198.51.100.7',
  '203.0.113.9', '224.0.0.1', '240.0.0.1', '255.255.255.255',
  // IPv6, ook in de lastige vormen
  '::', '::1', '0:0:0:0:0:0:0:1', '[::1]', '::ffff:127.0.0.1', '::ffff:7f00:1', '0:0:0:0:0:ffff:7f00:0001',
  '::ffff:a9fe:a9fe', '::ffff:10.0.0.1', '::127.0.0.1', '::7f00:1', '64:ff9b::7f00:1', '100::1',
  '2002:7f00:1::', '2002:a9fe:a9fe::1', '2002:0a00:0001::', '2001:0:4136:e378::1', '2001:db8::1', '2001:10::1',
  'fc00::1', 'fd12:3456::1', 'fe80::1', 'fe80::1%eth0', 'febf::1', 'fec0::1', 'ff02::1',
  // geen (geldig) IP-adres: voor de zekerheid privé
  '', 'localhost', 'example.com', '1.2.3', '256.1.1.1', '1:2:3', '::ffff:999.1.1.1', '1::2::3', 'g::1', null, undefined,
]
const OPENBAAR = [
  '8.8.8.8', '1.1.1.1', '145.58.29.10', '172.15.0.1', '172.32.0.1', '100.63.0.1', '100.128.0.1', '192.169.0.1',
  '2a00:1450:4001::1', '2606:4700::1111', '2001:4860:4860::8888', '::ffff:8.8.8.8', '::ffff:808:808',
  '2002:0808:0808::1', '2a02:a46f:1234:5678::1',
]
for (const ip of PRIVÉ) assert.equal(privéIp(ip), true, 'privé: ' + ip)
for (const ip of OPENBAAR) assert.equal(privéIp(ip), false, 'openbaar: ' + ip)

console.log('test-prive-adressen: ' + PRIVÉ.length + ' adressen van een eigen netwerk tegengehouden, ' + OPENBAAR.length + ' openbare doorgelaten')
