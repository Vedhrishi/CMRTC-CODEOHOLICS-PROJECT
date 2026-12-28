import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

registerHooks({
  resolve: (name, context, next) =>
    name === '../client' && context.parentURL?.endsWith('/game/live.ts')
      ? { url: 'data:text/javascript,export const cloud = globalThis.fakeCloud', shortCircuit: true }
      : next(name, context),
})
process.env.NEXT_PUBLIC_LIVE_URL = 'ws://room'
globalThis.fakeCloud = {
  auth: {
    getSession: async () => ({ data: { session: { access_token: 'token' } } }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
  },
}
const sockets = []
globalThis.WebSocket = class {
  static OPEN = 1
  readyState = 1
  constructor() {
    sockets.push(this)
  }
  send() {}
  close() {}
  say(m) {
    this.onmessage({ data: JSON.stringify(m) })
  }
  drop(code) {
    this.readyState = 3
    this.onclose({ code })
  }
}
const { joinLive } = await import('../src/game/live.ts')
const person = (id) => ({ id, name: id, character: {} })

test('a short break keeps people on campus, and the next list replaces them', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let peers = []
  const live = joinLive({ me: person('me'), onPeers: (p) => (peers = p.map((q) => q.id)), onEvent() {} })
  const settle = async () => {
    for (let i = 0; i < 10; i++) await Promise.resolve()
  }
  const enter = (ws, ids) => {
    ws.say({ k: 'ready' })
    ws.say({ k: 'peers', t: 5000, join: ids.map(person), s: ids.map((id) => [id, 0, 0, 0, 0, 'idle', null]) })
  }
  await settle()
  enter(sockets[0], ['a', 'b'])
  assert.deepEqual(peers, ['a', 'b'])
  sockets[0].drop(1006)
  assert.deepEqual(peers, ['a', 'b'])
  t.mock.timers.tick(2000)
  await settle()
  enter(sockets[1], ['b', 'c'])
  assert.deepEqual(peers, ['b', 'c'])
  t.mock.timers.tick(20000)
  assert.deepEqual(peers, ['b', 'c'])
  sockets[1].drop(1006)
  t.mock.timers.tick(6000)
  assert.deepEqual(peers, [], 'a long break empties it')
  await settle()
  enter(sockets[2], ['a'])
  sockets[2].drop(4001)
  assert.deepEqual(peers, [], 'being removed empties it at once')
  live.leave()
})
