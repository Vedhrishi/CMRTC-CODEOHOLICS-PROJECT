import { z } from 'zod'
import {
  Actor,
  Command,
  State,
  application,
  clubInput,
  session,
  feature,
  credit,
  venue,
  Session,
  Status,
} from './model'
import { rights, eligible, approved } from './access'
import { rooms } from './rooms'
import { interior, placeFor, hall } from './world/map'
const uid = () => crypto.randomUUID()
function ensure(ok: unknown, msg = 'Permission denied'): asserts ok {
  if (!ok) throw Error(msg)
}
export function apply(
  s: State,
  a: Actor,
  cmd: Command,
  now = Date.now(),
  rules = { domain: '', roll: '^[A-Z0-9-]{4,32}$' },
) {
  const { me, admin, active, manage } = rights(s, a),
    { op, id = '', value, reason = '' } = cmd
  ensure(a.id && id.length <= 120 && reason.length <= 500)
  const member = s.members.find((m) => m.id === id),
    event = s.events.find((e) => e.id === id),
    club = s.clubs.find((c) => c.id === id)
  const notify = (user: string, text: string) => s.messages.push({ user, text, id: uid(), at: now })
  const pass = s.passes.find((p) => p.event === id && p.user === a.id)
  const log = (target = id) =>
    s.audit.push({
      id: uid(),
      user: a.id,
      target,
      action:
        op +
        (typeof value === 'string' && ['decision', 'publish', 'assign'].includes(op) ? ' ' + value : ''),
      reason,
      at: now,
    })
  function promote(e: Session) {
    let roster = s.passes.filter((p) => p.event === e.id)
    if (e.end <= now || e.state !== 'published') return
    let count = e.capacity - roster.filter((p) => !p.wait).length
    for (let p of roster.filter((p) => p.wait).sort((x, y) => x.at - y.at)) {
      if (count <= 0) break
      if (
        !eligible(
          s.members.find((m) => m.id === p.user),
          e,
        )
      )
        continue
      p.wait = false
      count--
      notify(p.user, 'A seat opened up. You are registered for ' + e.title)
    }
  }
  function withdraw(user: string) {
    s.seats = s.seats.filter((p) => p.user !== user)
    s.leads = s.leads.filter((l) => l.user !== user)
    s.passes = s.passes.filter((p) => p.user !== user || !!p.checked || !!p.joined)
    s.events.forEach(promote)
  }
  s.seats = s.seats.filter((p) => p.expires > now)
  if (op === 'apply') {
    ensure(me?.state !== 'suspended')
    ensure(!admin || me, 'Use a separate member account for applications')
    const d = application.parse(value)
    ensure(
      !rules.domain ||
        d.status === 'Alumni' ||
        a.email?.toLowerCase().endsWith('@' + rules.domain.toLowerCase()),
      'Use your campus email or the alumni path',
    )
    ensure(new RegExp(rules.roll).test(d.roll), 'Check your roll number format')
    ensure(
      !s.members.some((m) => m.id !== a.id && m.roll === d.roll && m.state !== 'rejected'),
      'Roll number already claimed. Contact administration.',
    )
    const changed =
      !me ||
      (['name', 'department', 'batch', 'section', 'roll', 'status'] as const).some((k) => me[k] !== d[k])
    ensure(!admin || !changed, 'An administrator identity must be reviewed separately')
    const review = changed || !active
    if (active && changed) withdraw(a.id)
    const fresh = {
      ...d,
      id: a.id,
      clubs: me?.clubs || [],
      blocks: me?.blocks || [],
      state: review ? ('pending' as const) : ('approved' as const),
      reason: '',
    }
    if (me) Object.assign(me, fresh)
    else s.members.push(fresh)
    log(a.id)
    return
  }
  if (op === 'delete') {
    withdraw(a.id)
    s.admins = s.admins.filter((x) => x !== a.id)
    s.members = s.members.filter((m) => m.id !== a.id)
    s.messages = s.messages.filter((m) => m.user !== a.id)
    s.passes = s.passes.filter((p) => p.user !== a.id)
    log(a.id)
    return
  }
  if (op === 'decision') {
    ensure(admin && member && id !== a.id)
    const status = z.enum(['approved', 'changes requested', 'rejected', 'suspended']).parse(value)
    ensure(reason.trim() || status === 'approved', 'Provide a reason')
    ensure(
      status === 'rejected' ||
        !s.members.some((m) => m.id !== id && m.roll === member.roll && m.state !== 'rejected'),
      'Resolve duplicate claim first',
    )
    member.state = status as Status
    member.reason = reason
    if (!approved(member)) withdraw(id)
    notify(id, 'Membership ' + status + '. ' + reason)
  } else if (op === 'assign') {
    ensure(admin && club && s.members.some((m) => m.id === value && approved(m)))
    const old = s.leads.find((l) => l.user === value && l.club === id)
    if (old) s.leads = s.leads.filter((l) => l !== old)
    else s.leads.push({ id: uid(), user: String(value), club: id })
  } else if (op === 'club') {
    ensure(admin || (club && manage(id)))
    const d = clubInput.parse(value)
    if (club) Object.assign(club, admin ? d : { project: d.project, link: d.link, focus: d.focus })
    else {
      const slug = d.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
      ensure(!s.clubs.some((c) => c.id === slug), 'Club exists')
      s.clubs.push({ ...d, id: slug })
      log(slug)
      return
    }
  } else if (op === 'venue' || op === 'credit' || op === 'notice') {
    ensure(admin)
    const d =
      op === 'venue' ? venue.parse(value) : op === 'credit' ? credit.parse(value) : feature.parse(value)
    if ('event' in d)
      ensure(
        d.end > d.start &&
          (d.event ? s.events.some((e) => e.id === d.event && e.state === 'published') : d.text),
        'Choose a published event or add notice text and valid dates',
      )
    const list: { id: string }[] = op === 'venue' ? s.venues : op === 'credit' ? s.credits : s.notices
    let prev = list.find((x) => x.id === id)
    if (prev) Object.assign(prev, d)
    else {
      const key = uid()
      list.push({ ...d, id: key })
      log(key)
      return
    }
  } else if (op === 'removeNotice' || op === 'removeCredit') {
    ensure(admin)
    if (op === 'removeNotice') s.notices = s.notices.filter((n) => n.id !== id)
    else s.credits = s.credits.filter((c) => c.id !== id)
  } else if (op === 'resolve') {
    const report = s.reports.find((r) => r.id === id)
    ensure(admin && report && reason)
    report.resolved = true
  } else if (op === 'save') {
    const d = session.parse(value)
    ensure(
      manage(d.club) && s.clubs.some((c) => c.id === d.club) && (!id || (event && manage(event.club))),
    )
    ensure(
      d.opens < d.deadline && d.deadline <= d.end && d.start < d.end,
      'Check the event and registration dates',
    )
    ensure(
      !d.poster.startsWith('storage:') || d.poster.startsWith('storage:' + d.club + '/'),
      'Wrong poster owner',
    )
    const room = s.venues.find((v) => v.id === d.venue)
    ensure(room && (d.mode === 'Virtual' || room.capacity >= d.capacity), 'Check venue capacity')
    ensure(
      s.passes.filter((p) => p.event === id && !p.wait).length <= d.capacity,
      'Capacity below current bookings',
    )
    if (event) {
      ensure(admin || ['draft', 'returned'].includes(event.state))
      Object.assign(event, d)
      if (event.state === 'published') {
        for (let p of s.passes.filter((p) => p.event === id))
          notify(p.user, 'Event updated · ' + event.title)
        promote(event)
      }
    } else {
      const key = uid()
      s.events.push({ ...d, id: key, author: a.id, state: 'draft', reason: '' })
      log(key)
      return
    }
  } else if (op === 'announce') {
    ensure(event && manage(event.club))
    event.announcement = z.string().max(1200).parse(value)
  } else if (op === 'publish') {
    ensure(event && manage(event.club))
    const state = z.enum(['submitted', 'published', 'returned', 'cancelled', 'archived']).parse(value)
    if (state === 'submitted') ensure(['draft', 'returned'].includes(event.state))
    else
      ensure(admin && (['returned', 'published'].includes(state) ? event.state === 'submitted' : true))
    ensure(!['cancelled', 'returned'].includes(state) || reason.trim(), 'Please give a reason')
    event.state = state
    event.reason = reason
    if (state !== 'published') s.seats = s.seats.filter((p) => p.room !== 'event:' + id)
    for (let p of s.passes.filter((p) => p.event === id))
      notify(p.user, event.title + ' · ' + state + ' ' + reason)
    notify(event.author, event.title + ' · ' + state + ' ' + reason)
  } else if (op === 'check' || op === 'undo') {
    ensure(event && manage(event.club) && event.mode !== 'Virtual' && event.state === 'published')
    const p = s.passes.find((p) => p.event === id && !p.wait && (p.id === value || p.token === value))
    ensure(p && approved(s.members.find((m) => m.id === p.user)), 'Invalid pass for this event')
    if (op === 'undo') {
      ensure(p.checked && reason, 'Reason required')
      delete p.checked
    } else {
      ensure(!p.checked, 'Already checked in')
      p.checked = now
    }
    log(p.id)
    return
  } else {
    ensure(me && active, 'Approved membership required')
    if (op === 'report' || op === 'block') {
      ensure(member && member.id !== a.id)
      if (op === 'block')
        me.blocks = me.blocks.includes(id) ? me.blocks.filter((x) => x !== id) : [...me.blocks, id]
      else {
        ensure(reason.trim())
        s.reports.push({ id: uid(), user: a.id, target: id, text: reason, resolved: false })
      }
    } else if (op === 'follow') {
      ensure(club)
      me.clubs = me.clubs.includes(id) ? me.clubs.filter((x) => x !== id) : [...me.clubs, id]
    } else if (op === 'register') {
      ensure(
        event &&
          event.state === 'published' &&
          now >= event.opens &&
          now < event.deadline &&
          eligible(me, event),
        'Registration closed or eligibility not met',
      )
      if (pass) return
      let wait = s.passes.filter((p) => p.event === id && !p.wait).length >= event.capacity
      s.passes.push({ id: uid(), user: a.id, event: id, at: now, wait, token: uid() })
      notify(a.id, (wait ? 'Waitlisted · ' : 'Registered · ') + event.title)
    } else if (op === 'cancel') {
      ensure(
        pass && event && !pass.checked && !pass.joined && event.end > now,
        'Attendance already recorded or event ended',
      )
      s.passes = s.passes.filter((p) => p !== pass)
      promote(event)
    } else if (op === 'join') {
      ensure(
        pass &&
          !pass.wait &&
          event &&
          event.state === 'published' &&
          event.mode !== 'Physical' &&
          event.start <= now &&
          event.end > now &&
          eligible(me, event),
        'A live session and registration are required',
      )
      pass.joined ??= now
    } else if (op === 'seat' || op === 'stand') {
      const room = event ? 'event:' + id : id
      if (op === 'seat') {
        if (event) ensure(pass?.joined && event.end > now && event.state === 'published')
        else
          ensure(
            rooms.includes(id) ||
              (placeFor(id) &&
                id !== hall &&
                !id.endsWith('exterior') &&
                (!id.startsWith('Booth · ') || s.clubs.some((c) => 'Booth · ' + c.name === id))),
          )
        const seat = z.number().int().nonnegative().parse(value)
        ensure(
          interior(event ? hall : id).some((p) => p.index === seat),
          'Invalid seat',
        )
        ensure(
          !s.seats.some((p) => p.room === room && p.seat === seat && p.user !== a.id),
          'That seat is taken',
        )
        s.seats = s.seats.filter((p) => p.user !== a.id)
        s.seats.push({ id: uid(), user: a.id, room, seat, expires: now + 30000 })
      } else s.seats = s.seats.filter((p) => p.user !== a.id)
      return
    } else throw Error('Unknown action')
  }
  log()
}
