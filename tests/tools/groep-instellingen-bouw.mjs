import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
export const bronnen = ['sql/groep-rangen.sql', 'sql/groep-rollen-besloten.sql', 'sql/groep-instellingen-aanvulling.sql']
export function bundel() {
  return '-- Zelfstandige herstelbundel: rangbadges, rollen en besloten groepen.\n-- Gegenereerd met tests/tools/groep-instellingen-bouw.mjs; niet met de hand aanpassen.\n-- Productie vereist expliciete toestemming. De bestaande groepen.sql moet aanwezig zijn.\nbegin;\n' +
    bronnen.map(f => readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n').replace(/^begin;\s*$/gm,'').replace(/^commit;\s*$/gm,'')).join('\n') + '\ncommit;\n'
}
if (process.argv.includes('--sql')) writeFileSync(path.join(root,'sql/groep-instellingen-herstel.sql'),bundel())
if (process.argv.includes('--blood')) {
  const bin = process.env.BLOOD_BIN || 'blood', cwd = path.join(root,'blood/groups')
  const run = args => {
    const r = spawnSync(bin,args,{cwd,encoding:'utf8',timeout:180000})
    process.stdout.write((r.stdout||'')+(r.stderr||''))
    if (r.error || r.status) throw r.error || Error('Blood exit '+r.status)
    return r.stdout.trim()
  }
  const compiler=run(['--version'])
  if (!/^blood 0\.0\.30\b/.test(compiler)) throw Error('Blood 0.0.30 vereist')
  run(['check']); run(['lint']); run(['test','--engine','vm','--seeds','100'])
  run(['build','group_policy','--target','wasm32-unknown-unknown','--emit','cdylib','--opt','z','--lto','full','-o','policy.wasm'])
  const files=['blood/groups/lib.blood','blood/groups/package.blood','blood/groups/policy.wasm']
  const hashes=Object.fromEntries(files.map(f=>{ const data=readFileSync(path.join(root,f)); return [f,createHash('sha256').update(f.endsWith('.wasm')?data:data.toString().replace(/\r\n/g,'\n')).digest('hex')] }))
  writeFileSync(path.join(cwd,'build.json'),JSON.stringify({compiler,hashes},null,2)+'\n')
}
