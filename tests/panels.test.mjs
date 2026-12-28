import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildSync } from 'esbuild'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const result = buildSync({
  stdin: {
    resolveDir: process.cwd(),
    loader: 'tsx',
    contents: `
 import {renderToStaticMarkup as render} from 'react-dom/server'
 import {demo} from './src/demo'
 import {project} from './src/access'
 import Events from './src/Events'
 import Directory from './src/Directory'
 import Account from './src/Account'
 import Management from './src/Management'
 import {Drone} from './src/ui'
 export function panel(id,section,slug=''){
 const v=project(demo(),{id}),ui={v,section,slug,scene:'Main gate'}
 return render(section==='Drone'?<Drone text={v.events[0].banner}/>:section==='Admin'?<Management {...ui} admin/>:section==='Account'?<Account {...ui}/>:section==='Events'?<Events {...ui}/>:<Directory {...ui}/>)
 }`,
  },
  bundle: true,
  write: false,
  packages: 'external',
  platform: 'node',
  jsx: 'automatic',
  format: 'cjs',
  define: {
    'process.env.NEXT_PUBLIC_SUPABASE_URL': 'undefined',
    'process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY': 'undefined',
    'process.env.NEXT_PUBLIC_OFFLINE': '"yes"',
  },
})
const output = { exports: {} }
new Function('module', 'require', result.outputFiles[0].text)(output, require)
const { panel } = output.exports
global.sessionStorage = { getItem: () => '' }
test('server-rendered event, drone, profile and discovery markup', () => {
  assert.match(panel('', 'Drone'), /Project Doomsday · CodeOHolics/)
  assert.match(panel('', 'Events', 'doomsday'), /Walk to auditorium/)
  assert.match(panel('member', 'Events', 'doomsday'), /Register now/)
  assert.match(panel('', 'People', 'member'), /Example Labs/)
  assert.match(panel('', 'Batch'), /Graduation year/)
  assert.match(panel('', 'Places'), /D201/)
  assert.doesNotMatch(panel('', 'People'), /DEMO0|Aditya Nair|DEMO3/)
})
test('server-rendered protected admin and verification screens', () => {
  assert.match(panel('admin', 'Admin'), /Applications/)
  assert.match(panel('lead', 'Admin'), /Restricted/)
  assert.match(panel('pending', 'Account'), /pending/)
  assert.doesNotMatch(panel('pending', 'Account'), /Admin dashboard/)
})
