import { mkdirSync } from 'node:fs'
import { demo } from './demo'
import { State, Actor, Location } from './model'
import { nearby, project } from './access'
import { apply } from './actions'
import type { RequestData } from './client'
type DB = {
  exec: (sql: string) => void
  prepare: (sql: string) => {
    run: (...params: (string | number)[]) => void
    get: () => { data: string } | undefined
    all: (n: number) => { data: string }[]
  }
}
let db: DB
export function database(file = '.data/demo.db') {
  mkdirSync('.data', { recursive: true })
  const sqlite = process.getBuiltinModule('node:sqlite') as unknown as {
    DatabaseSync: new (f: string) => DB
  }
  const d = new sqlite.DatabaseSync(file)
  d.exec(
    'PRAGMA busy_timeout=5000;CREATE TABLE IF NOT EXISTS campus (key INTEGER PRIMARY KEY,data TEXT NOT NULL);CREATE TABLE IF NOT EXISTS locations (id TEXT PRIMARY KEY,at INTEGER,data TEXT)',
  )
  d.prepare('INSERT OR IGNORE INTO campus VALUES(1,?)').run(JSON.stringify(demo()))
  return d
}
export function demoRequest(q: RequestData, d = (db ??= database())) {
  const a: Actor = { id: q.role === 'guest' || !q.role ? '' : q.role },
    now = Date.now()
  d.exec('BEGIN IMMEDIATE')
  try {
    const s: State = JSON.parse(d.prepare('SELECT data FROM campus WHERE key=1').get()!.data)
    let changed = false
    if (q.cmd?.op === 'resetDemo' && a.id === 'admin') {
      Object.assign(s, demo(now))
      d.exec('DELETE FROM locations')
      changed = true
    } else if (q.cmd) {
      apply(s, a, q.cmd, now)
      changed = true
    }
    let locations: Location[] = []
    if (q.pos) {
      const m = s.members.find((m) => m.id === a.id && m.state === 'approved')
      d.prepare('DELETE FROM locations WHERE at < ? OR id=?').run(now - 6000, a.id)
      const seat = s.seats.find((p) => p.user === a.id && p.room === q.room && p.expires > now)
      if (seat && seat.expires - now < 18000) {
        seat.expires = now + 30000
        changed = true
      }
      if (m?.presence && !m.hidden)
        d.prepare('INSERT INTO locations VALUES(?,?,?)').run(
          a.id,
          now,
          JSON.stringify({ ...q.pos, seat: seat?.seat, id: a.id, room: q.room, at: now }),
        )
      locations = d
        .prepare('SELECT data FROM locations WHERE at>?')
        .all(now - 6000)
        .map((row) => JSON.parse(row.data))
    }
    if (changed) d.prepare('UPDATE campus SET data=? WHERE key=1').run(JSON.stringify(s))
    d.exec('COMMIT')
    return q.pos ? { peers: nearby(s, a, locations, q.room!, now) } : { view: project(s, a, now) }
  } catch (e) {
    d.exec('ROLLBACK')
    throw e
  }
}
