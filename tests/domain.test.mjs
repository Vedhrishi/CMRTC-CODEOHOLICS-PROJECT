import { test } from 'node:test'
import assert from 'node:assert/strict'
import { demo } from '../src/demo.ts'
import { apply } from '../src/actions.ts'
import { project, nearby } from '../src/access.ts'
import { check, processRequest } from '../src/server.ts'
import { safeURL, passCSV } from '../src/model.ts'
import { outside, places, gateName, distance, clear, interior } from '../src/world/map.ts'
import { route } from '../src/world/routes.ts'
import { rooms } from '../src/rooms.ts'
const A = (id) => ({ id })
const act = (s, user, op, id, value, reason) => apply(s, A(user), { op, id, value, reason })
const read = (s, id = '') => project(s, A(id))
test('67 rooms, 19 unique clubs, walkable paths and returns', () => {
  assert.equal(new Set(rooms).size, 67)
  assert.equal(new Set(demo().clubs.map((c) => c.id)).size, 19)
  for (const p of places) {
    const from = { x: 0, y: 48 },
      to = { x: p.x, y: p.y + 18 }
    const path = route(from, to, gateName, outside)
    assert.ok(path.length && distance(path.at(-1), to) < 7, p.name + ' ' + JSON.stringify(path.at(-1)))
    assert.ok(path.every((x) => clear(x, gateName, outside)))
    const pathBack = route(to, from, gateName, outside)
    assert.ok(distance(pathBack.at(-1), from) < 7, p.name)
  }
  for (const name of ['A102', 'Auditorium', 'Auditorium foyer'])
    assert.ok(route({ x: 0, y: 24 }, { x: 0, y: 144 }, name, interior(name)).length)
})
test('hidden until approval, display choices and application controls', () => {
  const s = demo(),
    profile = () => read(s).people.find((p) => p.id === 'pending')
  assert.equal(profile(), undefined)
  assert.throws(() => act(s, 'pending', 'decision', 'pending', 'approved'))
  assert.throws(() => act(s, 'pending', 'register', 'cup'))
  assert.throws(() => act(s, '', 'decision', 'pending', 'approved'))
  const raw = read(s, 'pending').me
  act(s, 'pending', 'apply', '', { ...raw, state: 'approved', admins: ['pending'] })
  assert.equal(profile(), undefined)
  act(s, 'admin', 'decision', 'pending', 'approved')
  assert.equal(profile().name, 'Aditya Nair')
  assert.equal(profile().company, 'Example Labs')
  assert.equal(profile().batch, 2027)
  act(s, 'pending', 'apply', '', { ...raw, showCompany: false })
  assert.equal(profile().company, '')
  assert.equal(profile().job, '')
  assert.ok(!JSON.stringify(profile()).includes('Example Labs'))
  assert.throws(() => act(s, 'pending', 'apply', '', { ...raw, roll: 'demo0' }))
  act(s, 'pending', 'apply', '', { ...raw, name: 'Different Name' })
  assert.equal(profile(), undefined)
})
test('public responses, host validation, protected routes, CSV', async () => {
  const s = demo()
  assert.doesNotMatch(JSON.stringify(read(s)), /DEMO0|roll"|token"|pending"|blocks"|email"/)
  assert.equal(read(s, 'lead').applications.length, 0)
  assert.throws(() => act(s, 'lead', 'club', 'akriti', s.clubs[0]))
  assert.throws(() => act(s, 'lead', 'assign', 'codeoholics', 'lead'))
  assert.throws(() => act(s, 'lead', 'publish', 'sprint', 'published'))
  assert.throws(() =>
    act(s, 'member', 'apply', '', {
      ...s.members[0],
      links: { GitHub: 'https://github.com.evil.test' },
    }),
  )
  assert.ok(safeURL('https://www.linkedin.com/', 'LinkedIn'))
  assert.ok(!safeURL('http://linkedin.com/', 'LinkedIn'))
  assert.ok(passCSV([['  =cmd', '+1']]).includes("'  =cmd"))
  assert.throws(() => check({ role: 'admin', claims: 'admin' }))
  await assert.rejects(processRequest({ role: 'admin' }, '', false))
})
test('one record across lead submission, promotion, cancellation, notifications', () => {
  const s = demo()
  act(s, 'lead', 'save', 'clinic', {
    ...s.events.find((e) => e.id === 'clinic'),
    title: 'Clinic 2',
    banner: 'Clinic 2',
  })
  act(s, 'lead', 'publish', 'clinic', 'submitted')
  act(s, 'admin', 'publish', 'clinic', 'published')
  act(s, 'admin', 'notice', '', {
    event: 'clinic',
    text: '',
    start: Date.now() - 50,
    end: Date.now() + 50000,
    priority: 30,
    featured: true,
  })
  assert.equal(read(s).notices[0].event, 'clinic')
  assert.equal(read(s).events.find((e) => e.id === 'clinic').banner, 'Clinic 2')
  act(s, 'member', 'register', 'clinic')
  act(s, 'admin', 'publish', 'clinic', 'cancelled', 'Flood')
  assert.ok(!read(s).notices.some((n) => n.event === 'clinic'))
  assert.match(
    read(s, 'member')
      .messages.map((x) => x.text)
      .join(' '),
    /Flood/,
  )
})
test('server checks eligibility, deadlines and oldest eligible waitlist promotion', () => {
  const s = demo()
  assert.throws(() => act(s, 'member', 'register', 'robots'))
  s.events.find((e) => e.id === 'cup').eligibility = 'ECE'
  assert.throws(() => act(s, 'member', 'register', 'cup'))
  s.events.find((e) => e.id === 'cup').eligibility = 'All'
  for (let u of ['member', 'second', 'lead', 'second']) act(s, u, 'register', 'cup')
  assert.equal(s.passes.length, 3)
  act(s, 'member', 'cancel', 'cup')
  assert.deepEqual(
    s.passes.map((p) => p.wait),
    [false, true],
  )
})
test('exclusive seats, grace, virtual joins, QR replay, corrections, suspension', () => {
  const s = demo()
  for (const user of ['member', 'second']) {
    act(s, user, 'register', 'doomsday')
    act(s, user, 'join', 'doomsday')
  }
  act(s, 'second', 'seat', 'doomsday', 3)
  assert.throws(() => act(s, 'member', 'seat', 'doomsday', 3))
  assert.ok(read(s, 'second').seats[0].mine)
  assert.ok(!s.passes.some((p) => p.checked))
  const qr = s.passes[0].token
  assert.throws(() => act(s, 'admin', 'check', 'cup', qr))
  act(s, 'lead', 'check', 'doomsday', qr)
  assert.throws(() => act(s, 'lead', 'check', 'doomsday', qr))
  act(s, 'lead', 'undo', 'doomsday', s.passes[0].id, 'Mistaken scan')
  assert.ok(!s.passes[0].checked)
  apply(s, A('member'), { op: 'seat', id: 'doomsday', value: 3 }, Date.now() + 31000)
  assert.equal(s.seats.length, 1)
  act(s, 'admin', 'decision', 'member', 'suspended', 'Review')
  assert.throws(() => act(s, 'member', 'join', 'doomsday'))
  assert.equal(read(s, 'member').seats.length, 0)
})
test('scene-scoped presence, opt-out, stale removal and blocks', () => {
  const s = demo(),
    now = Date.now(),
    p = [{ id: 'second', room: 'A102', at: now, x: 0, y: 0, dir: 2, wave: false }]
  assert.equal(nearby(s, A('member'), p, 'A102', now).length, 1)
  assert.equal(nearby(s, A('member'), p, 'A102', now + 7000).length, 0)
  assert.equal(nearby(s, A('member'), p, 'B119', now).length, 0)
  act(s, 'member', 'block', 'second')
  assert.equal(nearby(s, A('member'), p, 'A102', now).length, 0)
})
