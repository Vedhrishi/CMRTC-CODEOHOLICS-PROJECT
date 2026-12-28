import { z } from 'zod'
import { Club, catalogue } from './catalogue'
import type { Peer } from './world/engine'
export const platforms = ['LinkedIn', 'GitHub', 'Instagram', 'X', 'Portfolio'] as const
export function safeURL(s: string, platform = '') {
  if (!s) return true
  try {
    let u = new URL(s),
      domain: Record<string, string> = {
        LinkedIn: 'linkedin.com',
        GitHub: 'github.com',
        Instagram: 'instagram.com',
        X: 'x.com',
      }
    return (
      u.protocol === 'https:' &&
      !u.username &&
      !u.password &&
      !u.port &&
      u.hostname.includes('.') &&
      (!domain[platform] || u.hostname.replace(/^www\./, '') === domain[platform])
    )
  } catch {
    return false
  }
}
const short = z.string().trim().max(100),
  required = short.min(1),
  body = z.string().trim().max(1200),
  url = z
    .string()
    .max(512)
    .refine((s) => safeURL(s), 'Use a valid HTTPS link'),
  index = (max: number) => z.number().int().min(0).max(max)
export const application = z.object({
  name: required.min(3),
  roll: required.transform((s) => s.toUpperCase()),
  department: required,
  batch: z.number().int().min(1950).max(2100),
  section: short,
  status: z.enum(['Student', 'Alumni']),
  bio: body,
  interests: short,
  company: short,
  job: short,
  avatar: z.object({
    skin: index(4),
    hair: index(3),
    shirt: index(7),
    bag: z.boolean(),
    glasses: z.boolean(),
  }),
  links: z
    .record(z.enum(platforms), url)
    .refine(
      (l) => Object.entries(l).every(([k, v]) => safeURL(v!, k)),
      'Check the social network hostname',
    ),
  public: z.boolean(),
  showCompany: z.boolean(),
  social: z.boolean(),
  presence: z.boolean(),
  hidden: z.boolean(),
})
export const session = z.object({
  title: required,
  banner: required.max(48),
  club: required,
  collaborators: short,
  description: body,
  poster: z
    .string()
    .max(512)
    .refine((s) => safeURL(s) || /^storage:[a-z0-9-]+\/[a-f0-9-]{36}\.png$/.test(s), 'Invalid poster'),
  category: required,
  venue: required,
  meeting: url,
  mode: z.enum(['Hybrid', 'Physical', 'Virtual']),
  start: z.number(),
  end: z.number(),
  opens: z.number(),
  deadline: z.number(),
  capacity: z.number().int().positive().max(50000),
  eligibility: short,
  contact: short,
  agenda: body,
  announcement: body,
})
export const clubInput = z.object({
  name: required,
  focus: body,
  group: required,
  project: body,
  link: url,
})
export const feature = z.object({
  text: short.max(48),
  event: short,
  priority: index(99),
  start: z.number(),
  end: z.number(),
  featured: z.boolean(),
})
export const credit = z.object({ name: required, role: required, link: url })
export const venue = z.object({ name: required, capacity: z.number().int().positive().max(100000) })
export type Status = 'pending' | 'changes requested' | 'approved' | 'rejected' | 'suspended'
export type Member = z.infer<typeof application> & {
  id: string
  state: Status
  reason: string
  clubs: string[]
  blocks: string[]
}
export type Session = z.infer<typeof session> & {
  id: string
  state: 'draft' | 'submitted' | 'returned' | 'published' | 'cancelled' | 'archived'
  author: string
  reason: string
}
export type Pass = {
  id: string
  event: string
  user: string
  at: number
  wait: boolean
  token: string
  joined?: number
  checked?: number
}
export type State = {
  members: Member[]
  admins: string[]
  leads: { id: string; user: string; club: string }[]
  clubs: Club[]
  events: Session[]
  venues: (z.infer<typeof venue> & { id: string })[]
  notices: (z.infer<typeof feature> & { id: string })[]
  passes: Pass[]
  seats: { id: string; user: string; room: string; seat: number; expires: number }[]
  reports: { id: string; user: string; target: string; text: string; resolved: boolean }[]
  messages: { id: string; user: string; text: string; at: number }[]
  credits: (z.infer<typeof credit> & { id: string })[]
  audit: { id: string; user: string; target: string; action: string; reason: string; at: number }[]
}
export function initial(): State {
  return {
    members: [],
    admins: [],
    leads: [],
    clubs: structuredClone(catalogue),
    events: [],
    venues: [
      { id: 'auditorium', name: 'Auditorium', capacity: 1200 },
      { id: 'grounds', name: 'Outdoor grounds', capacity: 300 },
      { id: 'seminar', name: 'Seminar halls', capacity: 100 },
    ],
    notices: [],
    passes: [],
    seats: [],
    reports: [],
    messages: [],
    credits: [],
    audit: [],
  }
}
export const date = (n: number) =>
  new Date(n).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }) + ' IST'
export function when(e: Session, t = Date.now()) {
  return e.end <= t ? 'Past' : e.start > t ? 'Upcoming' : 'Live'
}
export const passCSV = (rows: string[][]) =>
  rows
    .map((row) =>
      row
        .map(
          (s) =>
            '"' + (/^[\s\x00-\x1f]*[=+@-]|^[\t\r\n]/.test(s) ? "'" : '') + s.replaceAll('"', '""') + '"',
        )
        .join(','),
    )
    .join('\r\n')
export type Command = { op: string; id?: string; value?: unknown; reason?: string }
export type Actor = { id: string; email?: string }
export type Location = Peer & { room: string; at: number }
