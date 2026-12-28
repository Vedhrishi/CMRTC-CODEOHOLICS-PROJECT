import test from 'node:test'
import assert from 'node:assert/strict'
import { Clock, DELAY, Track } from '../src/game/track.ts'

// A repeatable stand-in for chance, so a failure can be looked into
const chance = (n) => () => ((n = (n * 16807) % 2147483647), n / 2147483647)

/** Someone runs along x at 6 m/s for 8 s and stops. Returns what another player sees, frame by frame. */
function watch({ jitter, tick, aged, seed }) {
  const rnd = chance(seed),
    truth = (t) => 6 * Math.min(8, t / 1000),
    sent = []
  for (let t = 0; t < 8000; t += 250 + rnd() * 16) sent.push({ t, moving: true })
  sent.push({ t: 8000, moving: false })
  let got = 0
  for (const s of sent) s.got = got = Math.max(got, s.t + 40 + rnd() * jitter)
  const mail = []
  let due = 0
  for (let t = 0; t < 10000; t += tick) {
    const s = sent.filter((q) => q.got > t - tick && q.got <= t).at(-1)
    if (s) mail.push({ ...s, room: t, age: aged ? t - s.got : 0, lands: (due = Math.max(due, t + 40 + rnd() * jitter)) })
  }
  const track = new Track(), clock = new Clock(), seen = []
  let x
  for (let now = 0; now < 10000; now += 1000 / 60) {
    while (mail[0]?.lands <= now) {
      const m = mail.shift()
      track.push({ t: clock.local(m.room, m.lands) - m.age, x: truth(m.t), y: 0, z: 0, yaw: 0, moving: m.moving })
    }
    if (!seen.length && now < 1000) continue
    const to = track.at(now - DELAY).x
    x = x === undefined ? to : x + (to - x) * (1 - Math.exp(-8 / 60))
    seen.push({ now, x, speed: seen.length ? (x - seen.at(-1).x) * 60 : 6, behind: truth(now) - x })
  }
  return seen
}

// The room says how old each spot is. One that has not been updated yet does not, and sends less often.
for (const [name, room, limit] of [
  ['the live room', { tick: 100, aged: true }, 1.3],
  ['an older live room', { tick: 200, aged: false }, 2],
])
  for (const jitter of [20, 120])
    test(`others run evenly through ${name} with ${jitter} ms of jitter`, () => {
      for (let seed = 1; seed <= 20; seed++) {
        const seen = watch({ ...room, jitter, seed }), run = seen.filter((s) => s.now > 2000 && s.now < 7800)
        const off = Math.sqrt(run.reduce((n, s) => n + (s.speed - 6) ** 2, 0) / run.length)
        assert.ok(off < limit, `speed is off by ${off.toFixed(2)} m/s`)
        assert.ok(Math.min(...run.map((s) => s.speed)) > 2, 'never stands still or slides back')
        assert.ok(Math.abs(seen.at(-1).x - 48) < 0.05, 'ends where they stopped')
      }
    })
test('someone who stood still starts walking when they really did', () => {
  const t = new Track()
  t.push({ t: 0, x: 0, y: 0, z: 0, yaw: 0, moving: false })
  t.push({ t: 2000, x: 1, y: 0, z: 0, yaw: 0, moving: true })
  assert.equal(t.at(1500).x, 0)
  assert.equal(t.at(2000).x, 1)
})
test('a far jump is shown at once, and turning takes the short way round', () => {
  const t = new Track()
  t.push({ t: 0, x: 0, y: 0, z: 0, yaw: 3, moving: false })
  t.push({ t: 200, x: 0, y: 0, z: 0, yaw: -3, moving: false })
  assert.ok(Math.abs(t.at(100).yaw) > 3)
  t.push({ t: 400, x: 50, y: 0, z: 0, yaw: 0, moving: false })
  assert.equal(t.at(300).x, 50)
})
