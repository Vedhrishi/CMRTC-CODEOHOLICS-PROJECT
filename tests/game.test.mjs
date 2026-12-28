import test from 'node:test'
import assert from 'node:assert/strict'
import { canteen, chores, edge, foods, ground, gym, inside, levelFor, library, GROUND_Y, heightAt, liftAt, noticeBoards, paintWalls, places, placeAt, roundOf, wings, xpFor } from '../src/game/plan.ts'
import { clubs } from '../src/game/clubs.ts'
import { practice } from '../src/game/practice.ts'
import { hourAt, sunAt } from '../src/game/sky.ts'

test('every place is inside the campus boundary', () => {
  for (const r of [...wings.map((w) => w.rect), library, gym, canteen, ground]) {
    assert.ok(r[0] >= edge[0] && r[1] <= edge[1] && r[2] >= edge[2] && r[3] <= edge[3], String(r))
  }
  for (const p of [...chores.flatMap((c) => c.spots), ...noticeBoards]) assert.ok(inside(edge, p[0], p[1]))
  assert.equal(new Set(paintWalls.map((w) => w.id)).size, 4)
})
test('blocks A, B and C follow one another from the gate', () => {
  assert.deepEqual(wings.map((w) => w.id), ['block-a', 'block-b', 'block-c'])
  assert.ok(wings[0].rect[3] > wings[1].rect[3] && wings[1].rect[3] > wings[2].rect[3])
})
test('the library and gym need levels and the rest of the campus does not', () => {
  const level = Object.fromEntries(places.map((p) => [p.id, p.level]))
  assert.equal(level.library, 2)
  assert.equal(level.gym, 3)
  assert.ok(places.filter((p) => !['library', 'gym'].includes(p.id)).every((p) => p.level <= 1))
  assert.equal(placeAt(-51, -170).id, 'library')
  assert.equal(levelFor(xpFor(3)), 3)
  assert.equal(levelFor(xpFor(3) - 1), 2)
})
test('each chore round picks different spots, in one block where the work is in rooms', () => {
  for (const c of chores) {
    const seen = new Set()
    for (let i = 0; i < 40; i++) {
      const r = roundOf(c)
      assert.equal(r.length, c.pick, c.id)
      assert.equal(new Set(r.map(String)).size, c.pick)
      if (c.near) assert.equal(new Set(r.map(([x, z]) => placeAt(x, z).id)).size, 1)
      seen.add(r.map(String).join())
    }
    assert.ok(seen.size > 1)
  }
})
test('a campus day is 15 real minutes with the sun up at noon and down at midnight', () => {
  assert.ok(Math.abs(hourAt(0) - hourAt(900000)) < 1e-9)
  assert.ok(sunAt(12).y > 0.7)
  assert.ok(sunAt(0).y < -0.7)
})
test('practice play charges for food and caps chores each day', async () => {
  const b = practice(), food = foods[0]
  await assert.rejects(b.buyFood(food.id))
  for (let k = 0; k < 5; k++) await b.completeChore('pick-litter')
  await assert.rejects(b.completeChore('pick-litter'))
  assert.equal((await b.me()).points, 25)
})
test('the seating steps go down to the ground one step at a time', () => {
  let last = heightAt(-14, -60), drops = 0
  assert.equal(last, 0)
  for (let x = -14; x > -20; x -= 0.05) {
    const y = heightAt(x, -60)
    assert.ok(y <= last + 1e-9 && last - y < 0.4, `${last} to ${y} at ${x}`)
    if (last - y > 0.05) drops++
    last = y
  }
  assert.equal(drops, 6)
  assert.ok(Math.abs(last - GROUND_Y) < 1e-9)
})
test('every block has a lift inside it, and nothing else does', () => {
  for (const w of wings) { const l = liftAt(w.id); assert.ok(l && inside(w.rect, l.x, l.z)) }
  assert.ok(!liftAt('library'))
})
test('each club has its own id', () => {
  assert.equal(clubs[0].id, 'codeoholics')
  assert.equal(new Set(clubs.map((c) => c.id)).size, clubs.length)
})
