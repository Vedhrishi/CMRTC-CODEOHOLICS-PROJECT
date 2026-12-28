import React from 'react'
import { createRoot } from 'react-dom/client'
import Campus from './Campus'
import { demo } from './demo'
import { apply } from './actions'
import { nearby, project } from './access'
import type { State, Location } from './model'
window.offline = async (q) => {
  const run = () => {
    const key = 'cmrtc.demo.1',
      json = localStorage.getItem(key)
    const s: State = json ? JSON.parse(json) : demo()
    const a = { id: q.role === 'guest' ? '' : q.role || '' },
      now = Date.now()
    if (q.pos) {
      let list: Location[] = JSON.parse(localStorage.getItem('cmrtc.here') || '[]').filter(
        (l: Location) => l.at > now - 6000 && l.id !== a.id,
      )
      if (
        a.id &&
        s.members.some((m) => m.id === a.id && m.presence && m.state === 'approved' && !m.hidden)
      )
        list.push({ ...q.pos, id: a.id, room: q.room!, at: now })
      localStorage.setItem('cmrtc.here', JSON.stringify(list))
      for (let row of s.seats)
        if (row.user === a.id && row.room === q.room && row.expires > now) {
          row.expires = now + 30000
          localStorage.setItem(key, JSON.stringify(s))
        }
      return { peers: nearby(s, a, list, q.room!, now) }
    }
    if (q.cmd?.op === 'resetDemo' && a.id === 'admin') {
      Object.assign(s, demo(now))
      localStorage.removeItem('cmrtc.here')
    } else if (q.cmd) apply(s, a, q.cmd)
    if (q.cmd || !json) localStorage.setItem(key, JSON.stringify(s))
    return { view: project(s, a) }
  }
  return navigator.locks ? navigator.locks.request('cmrtc', run) : run()
}
createRoot(document.getElementById('root')!).render(<Campus />)
