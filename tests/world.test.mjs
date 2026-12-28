import { test } from 'node:test'
import assert from 'node:assert/strict'
import { newWorld } from '../src/world/engine.ts'
import { demo } from '../src/demo.ts'
import { project } from '../src/access.ts'
function fixture(width = 390) {
  const listeners = {},
    events = [],
    moves = []
  const ctx = new Proxy(
    {},
    {
      get: (t, k) => t[k] || (() => {}),
      set: (t, k, v) => {
        t[k] = v
        return true
      },
    },
  )
  const canvas = {
    width,
    height: 844,
    getContext: () => ctx,
    addEventListener: (key, fn) => (listeners[key] = fn),
    setPointerCapture() {},
    style: {},
  }
  global.window = canvas
  global.document = { createElement: () => ({ ...canvas }) }
  const world = newWorld(
    canvas,
    (e) => events.push(e),
    (p, scene) => moves.push({ ...p, scene }),
  )
  const data = {
    people: project(demo(), { id: '' }).people,
    peers: [],
    event: 'Project Doomsday',
    demo: true,
    paused: false,
    reduced: true,
    low: true,
  }
  world.set(data)
  let t = 0
  async function frames(count) {
    for (let j = 0; j < count; j++) {
      world.frame((t += 44))
      if (j % 10 === 0) await new Promise((resolve) => setImmediate(resolve))
    }
  }
  return { world, events, moves, frames, listeners, data }
}
test('phone simulation walks from gate to foyer desk, opens stage, exits to original map', async () => {
  const { world, events, frames } = fixture()
  world.walk('Auditorium')
  await frames(230)
  assert.ok(events.some((e) => e.type === 'scene' && e.value === 'Auditorium foyer'))
  assert.ok(events.some((e) => e.type === 'open' && e.value === 'desk'))
  await world.enter('Auditorium')
  await frames(10)
  world.walk('Main gate')
  await frames(30)
  assert.equal(events.filter((e) => e.type === 'scene').at(-1)?.value, 'Main gate')
  world.dispose()
})
test('manual steering cancels an A* trip and pausing preserves a classroom seat', async () => {
  const { world, events, frames, listeners, data, moves } = fixture(1440)
  world.walk('A102')
  await frames(5)
  listeners.keydown({ key: 'd', preventDefault() {} })
  await frames(20)
  listeners.keyup({ key: 'd' })
  assert.equal(events.filter((e) => e.type === 'route').at(-1)?.value, '')
  world.walk('A102')
  await frames(160)
  assert.equal(events.filter((e) => e.type === 'scene').at(-1)?.value, 'A102')
  world.set({ ...data, seat: 0 })
  await frames(10)
  let position = moves.at(-1)
  world.set({ ...data, paused: true, seat: 0 })
  listeners.keydown({ key: 'w' })
  await frames(50)
  assert.deepEqual(moves.at(-1), position)
  world.dispose()
})
