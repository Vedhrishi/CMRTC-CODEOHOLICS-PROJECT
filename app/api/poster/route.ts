import { createClient } from '@supabase/supabase-js'
import { rights } from '../../../src/access'
import { validPoster } from '../../../src/poster'
import { limit } from '../../../src/server'
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.SUPABASE_SERVICE_ROLE_KEY
const denied = () => Response.json({ error: 'Poster unavailable or invalid' }, { status: 403 })
export async function POST(req: Request) {
  if (
    !url ||
    !key ||
    req.headers.get('content-type') !== 'image/png' ||
    Number(req.headers.get('content-length')) > 2097152
  )
    return denied()
  const client = createClient(url, key, { auth: { persistSession: false } })
  const {
    data: { user },
  } = await client.auth.getUser(req.headers.get('Authorization')?.replace(/^Bearer /, '') || '')
  if (!user?.email_confirmed_at) return denied()
  const actor = { id: user.id }
  try {
    limit(actor.id + '-poster', 8)
  } catch {
    return denied()
  }
  const state = await client.rpc('campus_read')
  const club = new URL(req.url).searchParams.get('club') || ''
  if (
    !state.data ||
    !rights(state.data.data, actor).manage(club) ||
    !state.data.data.clubs.some((c: { id: string }) => c.id === club)
  )
    return denied()
  const bytes = new Uint8Array(await req.arrayBuffer())
  if (!validPoster(bytes)) return denied()
  const path = club + '/' + crypto.randomUUID() + '.png'
  const { error } = await client.storage
    .from('campus-art')
    .upload(path, bytes, { contentType: 'image/png' })
  return error ? denied() : Response.json({ path: 'storage:' + path })
}
export async function GET(req: Request) {
  if (!url || !key) return denied()
  const client = createClient(url, key, { auth: { persistSession: false } })
  const path = new URL(req.url).searchParams.get('path') || ''
  if (!/^[a-z0-9-]+\/[a-f0-9-]{36}\.png$/.test(path)) return denied()
  const state = await client.rpc('campus_read')
  if (
    !state.data?.data.events.some(
      (e: { state: string; poster: string }) =>
        e.state === 'published' && e.poster === 'storage:' + path,
    )
  )
    return denied()
  const { data } = await client.storage.from('campus-art').createSignedUrl(path, 60)
  return data ? Response.redirect(data.signedUrl) : denied()
}
