import { test } from 'node:test'
import assert from 'node:assert/strict'
import { POST } from '../app/api/campus/route.ts'
import { validPoster } from '../src/poster.ts'
import fs from 'node:fs'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
test('loopback handler · forbidden requests, shared state, visibility and role switching', async (t) => {
  const root = process.cwd(),
    tmp = mkdtempSync(join(tmpdir(), 'demo-test-'))
  process.chdir(tmp)
  t.after(() => {
    process.chdir(root)
    fs.rmSync(tmp, { recursive: true, force: true })
  })
  process.env.NODE_ENV = 'development'
  delete process.env.NEXT_PUBLIC_SUPABASE_URL
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  delete process.env.SUPABASE_SERVICE_ROLE_KEY
  const send = (role, cmd, origin = 'http://127.0.0.1:3000') =>
    POST(
      new Request('http://127.0.0.1:3000/api/campus', {
        method: 'POST',
        headers: { host: '127.0.0.1:3000', origin, 'content-type': 'application/json' },
        body: JSON.stringify({ role, cmd }),
      }),
    )
  const read = async (role) => (await (await send(role)).json()).view
  assert.equal((await send('pending', { op: 'decision', id: 'pending', value: 'approved' })).status, 403)
  assert.equal((await send('lead', { op: 'assign', id: 'akriti', value: 'lead' })).status, 403)
  assert.equal((await send('admin', undefined, 'https://example.org')).status, 400)
  assert.equal((await read('guest')).applications.length, 0)
  assert.equal((await send('admin', { op: 'decision', id: 'pending', value: 'approved' })).status, 200)
  assert.equal((await read('pending')).active, true)
  await send('admin', { op: 'decision', id: 'pending', value: 'suspended', reason: 'Review' })
  assert.notEqual((await send('pending', { op: 'register', id: 'cup' })).status, 200)
  assert.ok(!(await read('guest')).people.some((p) => p.id === 'pending'))
  process.env.NODE_ENV = 'production'
  assert.notEqual((await send('admin')).status, 200)
})
test('poster signature, bounds and file type checks', () => {
  assert.ok(validPoster(fs.readFileSync('docs/frames/Main-gate-390.png')))
  assert.ok(!validPoster(Buffer.from('<svg>invalid</svg>')))
  assert.ok(!validPoster(Buffer.alloc(2097153)))
})
