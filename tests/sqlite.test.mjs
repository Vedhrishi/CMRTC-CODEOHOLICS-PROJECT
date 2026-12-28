import { test } from 'node:test'
import assert from 'node:assert/strict'
import { database, demoRequest } from '../src/localStore.ts'
import { Worker } from 'node:worker_threads'
import { randomUUID } from 'node:crypto'
import { rmSync } from 'node:fs'
test('SQLite · two independent connections race for one spot, duplicate and promotion', async (t) => {
  const file = '.data/' + randomUUID() + '.db'
  const db = database(file)
  t.after(() => rmSync(file, { force: true }))
  const reserve = (role) =>
    new Promise((resolve, reject) => {
      const w = new Worker(new URL('./reserve.mjs', import.meta.url), { workerData: { file, role } })
      w.once('message', resolve)
      w.once('error', reject)
    })
  const result = await Promise.all(['member', 'second'].map(reserve))
  assert.equal(result.filter(Boolean).length, 1)
  const user = result[0] ? 'second' : 'member',
    waiter = user === 'member' ? 'second' : 'member'
  const get = (role, cmd) => demoRequest({ role, cmd }, db).view.events.find((e) => e.id === 'cup')
  assert.equal(get('admin').roster.length, 2)
  get(user, { op: 'register', id: 'cup' })
  assert.equal(get(waiter).position, 1)
  get(user, { op: 'cancel', id: 'cup' })
  assert.equal(get(waiter).mine.wait, false)
  assert.equal(get('admin').roster.length, 1)
})
test('SQLite · lead, admin and second reader observe edits, banner, stage and cancellation', (t) => {
  const file = '.data/' + randomUUID() + '.db',
    one = database(file),
    two = database(file)
  t.after(() => rmSync(file, { force: true }))
  const act = (role, op, id, value, reason) =>
    demoRequest({ role, cmd: op ? { op, id, value, reason } : undefined }, one).view
  const read = () => demoRequest({ role: 'second' }, two).view
  const draft = act('lead').events.find((e) => e.id === 'clinic')
  act('lead', 'save', 'clinic', { ...draft, title: 'Coding Jam', banner: 'Coding Jam · CodeOHolics' })
  act('lead', 'publish', 'clinic', 'submitted')
  assert.equal(
    read().events.some((e) => e.id === 'clinic'),
    false,
  )
  act('admin', 'publish', 'clinic', 'published')
  act('admin', 'notice', '', {
    event: 'clinic',
    featured: true,
    start: Date.now() - 500,
    end: Date.now() + 50000,
    text: '',
    priority: 50,
  })
  const view = read()
  const promoted = view.events.find((e) => e.id === view.notices[0].event)
  assert.equal(promoted.banner, 'Coding Jam · CodeOHolics')
  assert.equal(promoted.title, 'Coding Jam')
  act('second', 'register', 'clinic')
  act('admin', 'publish', 'clinic', 'cancelled', 'Weather')
  assert.equal(
    read().notices.some((n) => n.event === 'clinic'),
    false,
  )
  assert.ok(read().messages.some((m) => m.text.includes('Weather')))
})
test('SQLite · seat exclusion, identity binding, privacy revocation and physical replay', (t) => {
  const file = '.data/' + randomUUID() + '.db',
    one = database(file),
    two = database(file)
  t.after(() => rmSync(file, { force: true }))
  const act = (role, op, id, value) =>
    demoRequest({ role, cmd: { op, id, value } }, role === 'second' ? two : one).view
  for (let role of ['member', 'second']) {
    act(role, 'register', 'doomsday')
    act(role, 'join', 'doomsday')
  }
  const result = act('member', 'seat', 'doomsday', 11)
  assert.throws(() => act('second', 'seat', 'doomsday', 11), /taken/)
  const check = (role, db) =>
    demoRequest(
      { role, room: 'event:doomsday', pos: { id: 'admin', dir: 1, x: 8, y: 23, wave: false } },
      db,
    ).peers
  check('member', one)
  assert.equal(check('second', two)[0].id, 'member')
  assert.equal(check('second', two)[0].seat, 11)
  act('member', 'apply', '', { ...result.me, presence: false })
  assert.equal(check('second', two).length, 0)
  const token = result.events.find((e) => e.id === 'doomsday').mine.token
  const roster = () =>
    demoRequest({ role: 'lead' }, two).view.events.find((e) => e.id === 'doomsday').roster
  assert.equal(roster().filter((r) => r.checked).length, 0)
  assert.throws(() => act('admin', 'check', 'cup', token))
  act('lead', 'check', 'doomsday', token)
  assert.throws(() => act('lead', 'check', 'doomsday', token))
  assert.equal(roster().filter((r) => r.checked).length, 1)
})
