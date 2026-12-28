import type { News, People, Person, Post, Social } from './social'

// Sample content for the practice version, which has no server. Nothing here is a real event.
const hour = 3600000
const base = {
  link: '', level: 1, capacity: null, pinned: false, state: 'published', reason: '', changed: 0,
  going: 0, waitlist: 0, mine: null, position: null, friends: [],
} as const
let posts: Post[] | undefined
const all = (): Post[] =>
  (posts ??= [
    {
      ...base, friends: [], id: 'sample-1', kind: 'event', title: 'Sample: evening cricket match', group: 'sports', by: 'Sports Club',
      from: 'club', body: 'A sample event. Clubs will post real ones once player accounts are switched on.',
      starts: Date.now() - hour / 2, ends: Date.now() + 2 * hour, place: 'ground', placeName: 'Playground', setting: 'game', capacity: 22, going: 9, isNew: true,
    },
    {
      ...base, friends: [], id: 'sample-2', kind: 'event', title: 'Sample: robotics demo', group: 'robotics', by: 'Robotics Club',
      from: 'club', body: 'A sample event.', starts: Date.now() + 26 * hour, ends: Date.now() + 28 * hour,
      place: 'block-b', placeName: 'Block B', setting: 'both', going: 14, isNew: true,
    },
    {
      ...base, friends: [], id: 'sample-3', kind: 'notice', title: 'Sample: college notice', group: 'college', by: 'CMR Technical Campus',
      from: 'college', body: 'Notices from the college, departments and clubs appear here.', starts: Date.now() - hour, ends: Date.now() + 72 * hour,
      place: null, placeName: null, setting: null, pinned: true, isNew: true,
    },
  ])
const nobody = () => Promise.reject(Error('Other players need an account. This is the practice version.'))
let mine = { about: '', department: '', year: '', link: '' }

export const practiceNews = async (): Promise<News> => {
  const now = Date.now(),
    list = all().filter((p) => p.ends > now)
  return {
    unread: list.filter((p) => p.isNew).length,
    requests: 0,
    blocked: [],
    board: [...list].sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.starts - b.starts),
    live: list
      .filter((p) => p.kind === 'event' && p.starts <= now)
      .map((p) => ({ id: p.id, title: p.title, by: p.by, place: p.place!, x: -81, z: -83, setting: p.setting!, ends: p.ends })),
  }
}
export const practiceSocial: Social = {
  async posts() {
    const list = all()
      .filter((p) => p.ends > Date.now())
      .map((p) => ({ ...p }))
    return { posts: list, canPost: false, at: Date.now() }
  },
  async seen(kind) {
    for (const p of all()) if (p.kind === kind) p.isNew = false
  },
  async go(id, going) {
    const p = all().find((q) => q.id === id)!
    if (going !== !!p.mine) p.going += going ? 1 : -1
    p.mine = going ? 'going' : null
    return { ...p }
  },
  async people() {
    const me: Person = {
      id: 'me', name: 'You', character: { model: 'arjun' }, level: 1, about: mine.about, department: null, year: mine.year,
      link: mine.link, online: true, posts: [], friend: 'none', place: null,
    }
    return { me: { ...me, group: null }, departments: [], friends: [], requests: [], asked: [], blocked: [], found: [] } satisfies People
  },
  person: nobody,
  async profile(p) {
    mine = p
  },
  friend: nobody,
  report: nobody,
}
