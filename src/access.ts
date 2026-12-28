import { State, Actor, Member, Session, Location } from './model'
export const approved = (m?: Member) => m?.state === 'approved'
export function rights(s: State, a: Actor) {
  const me = s.members.find((m) => m.id === a.id),
    active = approved(me),
    admin = s.admins.includes(a.id) && (!me || active)
  const lead = active ? s.leads.filter((l) => l.user === a.id).map((l) => l.club) : []
  const manage = (club: string) => admin || lead.includes(club)
  return { me, active, admin, lead, manage }
}
export function project(s: State, a: Actor, now = Date.now()) {
  const { me, active, admin, lead, manage } = rights(s, a)
  const people = s.members
    .filter(
      (m) =>
        approved(m) &&
        !m.hidden &&
        (active || m.public) &&
        !m.blocks.includes(a.id) &&
        !me?.blocks.includes(m.id),
    )
    .map((m) => ({
      id: m.id,
      name: m.name,
      department: m.department,
      batch: m.batch,
      section: m.section,
      status: m.status,
      bio: m.bio,
      interests: m.interests,
      avatar: m.avatar,
      clubs: m.clubs,
      links: m.social ? m.links : {},
      company: m.showCompany ? m.company : '',
      job: m.showCompany ? m.job : '',
    }))
  const events = s.events
    .filter((e) => manage(e.club) || e.state === 'published')
    .map((e) => {
      const roster = s.passes.filter((p) => p.event === e.id),
        mine = active ? roster.find((p) => p.user === a.id) : undefined
      const allowed = manage(e.club)
      return {
        ...e,
        author: allowed ? e.author : '',
        reason: allowed ? e.reason : '',
        meeting:
          allowed || (mine && !mine.wait && eligible(me, e) && now >= e.start && now < e.end)
            ? e.meeting
            : '',
        remaining: e.capacity - roster.filter((p) => !p.wait).length,
        mine,
        position: mine?.wait
          ? roster
              .filter((p) => p.wait)
              .sort((a, b) => a.at - b.at)
              .indexOf(mine) + 1
          : 0,
        roster: allowed
          ? roster.map((p) => ({
              id: p.id,
              name: s.members.find((m) => m.id === p.user)?.name || 'Former member',
              wait: p.wait,
              joined: p.joined,
              checked: p.checked,
            }))
          : [],
      }
    })
  const notices = s.notices
    .filter(
      (n) =>
        n.start <= now &&
        n.end > now &&
        (!n.event || events.some((e) => e.id === n.event && e.state === 'published' && e.end > now)),
    )
    .sort((a, b) => b.priority - a.priority)
  return {
    user: a.id,
    me,
    admin,
    active,
    lead,
    people,
    events,
    clubs: s.clubs,
    credits: s.credits,
    venues: s.venues,
    notices,
    leads: s.leads.filter((l) => admin || people.some((m) => m.id === l.user)),
    messages: s.messages.filter((m) => m.user === a.id).sort((a, b) => b.at - a.at),
    applications: admin ? s.members : [],
    reports: admin ? s.reports : [],
    schedules: admin ? s.notices : [],
    audit: admin ? s.audit.slice().reverse() : [],
    seats: active
      ? s.seats
          .filter((p) => p.expires > now)
          .map((p) => ({ room: p.room, seat: p.seat, mine: p.user === a.id }))
      : [],
  }
}
export type View = ReturnType<typeof project>
export function nearby(s: State, a: Actor, locations: Location[], room: string, t: number) {
  const { me, active } = rights(s, a)
  if (!active || !me?.presence || me.hidden) return []
  return locations
    .filter(
      (p) =>
        p.id !== a.id &&
        p.room === room &&
        t - p.at < 6000 &&
        s.members.some(
          (m) =>
            m.id === p.id &&
            approved(m) &&
            m.presence &&
            !m.hidden &&
            !m.blocks.includes(a.id) &&
            !me.blocks.includes(m.id),
        ),
    )
    .map(({ id, x, y, dir, wave, seat }) => ({ id, x, y, dir, wave, seat }))
}
export function eligible(m: Member | undefined, e: Session) {
  return (
    !!m &&
    approved(m) &&
    (!e.eligibility ||
      e.eligibility === 'All' ||
      [m.department, m.status, String(m.batch)].includes(e.eligibility))
  )
}
