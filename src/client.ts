import type { View } from './access'
import type { Peer } from './world/engine'
import type { Command } from './model'
import { createClient } from '@supabase/supabase-js'
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
export const cloud = url && key ? createClient(url, key) : null
export const local =
  (process.env.NODE_ENV === 'development' && !cloud) || process.env.NEXT_PUBLIC_OFFLINE === 'yes'
export type RequestData = { cmd?: Command; role?: string; room?: string; pos?: Peer }
export type Reply = { view?: View; peers?: Peer[]; error?: string }
declare global {
  interface Window {
    offline?: (q: RequestData) => Promise<Reply>
  }
}
export async function request(q: RequestData = {}) {
  if (local) q.role = sessionStorage.getItem('role') || 'guest'
  if (local && window.offline) return window.offline(q)
  const token = (await cloud?.auth.getSession())?.data.session?.access_token
  const res = await fetch('/api/campus', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: JSON.stringify(q),
  })
  const data: Reply = await res.json()
  if (data.error) throw Error(data.error)
  return data
}
