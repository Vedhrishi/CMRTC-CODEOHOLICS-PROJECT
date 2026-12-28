import { createClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { apply } from './actions'
import { project, rights } from './access'
import { State, Actor } from './model'
import type { RequestData } from './client'
const payload = z
  .object({
    role: z.enum(['guest', 'member', 'lead', 'second', 'admin', 'visitor', 'pending']).optional(),
    room: z.string().min(1).max(130).optional(),
    pos: z
      .object({
        id: z.string().max(80),
        x: z.number().finite().min(-960).max(920),
        y: z.number().finite().min(-1040).max(250),
        dir: z.number().int().min(0).max(3),
        wave: z.boolean(),
        seat: z.number().int().optional(),
      })
      .optional(),
    cmd: z
      .object({
        op: z.string().max(32),
        id: z.string().max(120).optional(),
        reason: z.string().max(500).optional(),
        value: z.unknown().optional(),
      })
      .optional(),
  })
  .strict()
const rate = new Map<string, { start: number; count: number }>()
export function limit(key: string, max: number) {
  const t = Date.now()
  if (rate.size > 10000) for (const [k, v] of rate) if (t - v.start > 60000) rate.delete(k)
  const bucket = rate.get(key)
  if (!bucket || t - bucket.start > 60000) rate.set(key, { start: t, count: 1 })
  else if (++bucket.count > max) throw Error('Slow down and retry in a minute')
}
export function check(q: unknown) {
  const d = payload.parse(q)
  if (d.pos && (!d.room || d.cmd)) throw Error('Invalid movement')
  return d
}
export async function processRequest(q: RequestData, token: string, localHost: boolean) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (
    process.env.NODE_ENV === 'development' &&
    localHost &&
    !url &&
    !key &&
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return (await import('./localStore')).demoRequest(q)
  }
  if (!url || !key || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
    throw Error('Campus service is not configured')
  if (q.role) throw Error('Role selection disabled')
  const supa = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const a: Actor = { id: '' }
  if (token) {
    const { data, error } = await supa.auth.getUser(token)
    if (error || !data.user.email_confirmed_at) throw Error('Confirm your email and sign in')
    a.id = data.user.id
    a.email = data.user.email
  }
  if (q.pos) {
    if (!a.id) throw Error('Permission denied')
    limit(a.id + '-movement', 360)
    const { data, error } = await supa.rpc('campus_move', {
      actor: a.id,
      scene: q.room,
      point: { x: q.pos.x, y: q.pos.y, dir: q.pos.dir, wave: q.pos.wave },
    })
    if (error) throw Error('Presence unavailable')
    return { peers: data || [] }
  }
  if (q.cmd) limit(a.id + '-write', 40)
  for (let retry = 0; retry < 6; retry++) {
    const snap = await supa.rpc('campus_read')
    if (snap.error || !snap.data) throw Error('Campus database unavailable')
    const s = snap.data.data as State
    if (!q.cmd) return { view: project(s, a) }
    if (q.cmd.op === 'save' && rights(s, a).lead.length) {
      const value = q.cmd.value as { venue: string; start: number; end: number; mode: string }
      if (
        value &&
        value.mode !== 'Virtual' &&
        s.events.some(
          (e) =>
            e.id !== q.cmd?.id &&
            e.venue === value.venue &&
            e.mode !== 'Virtual' &&
            e.state === 'published' &&
            value.start < e.end &&
            value.end > e.start,
        ) &&
        !q.cmd.reason
      )
        throw Error('Venue booked. Change the date or venue.')
    }
    apply(s, a, q.cmd, Date.now(), {
      domain: process.env.STUDENT_EMAIL_DOMAIN || '',
      roll: process.env.ROLL_PATTERN || '^[A-Z0-9-]{4,32}$',
    })
    const res = await supa.rpc('campus_commit', {
      expected: snap.data.revision,
      actor: a.id,
      target: q.cmd.id || '',
      payload: s,
    })
    if (res.error) throw Error('Could not commit change. Check for a duplicate or conflicting claim.')
    if (!res.data) continue
    if (q.cmd.op === 'delete') {
      const deleted = await supa.auth.admin.deleteUser(a.id)
      if (deleted.error) throw Error('Profile removed. Auth deletion needs an administrator.')
    }
    return { view: project(s, a) }
  }
  throw Error('Campus is busy. Please retry.')
}
