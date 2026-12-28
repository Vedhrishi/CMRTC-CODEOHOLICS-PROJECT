'use client'
import dynamic from 'next/dynamic'
import { useState } from 'react'
import * as client from './client'
import { joinLive } from './live'
import { practiceNews, practiceSocial } from './practiceSocial'
import { news, social } from './social'
import { practice, type Backend } from './practice'

const Game = dynamic(() => import('./Game'), { ssr: false })

/** Uses real accounts once Supabase is set up, and a practice game saved in the browser until then. */
export default function Play() {
  const [opt] = useState(() => {
    const local = !client.configured
    return { base: '/game/', practice: local, backend: (local ? practice() : client) as Backend, news: local ? practiceNews : news, social: local ? practiceSocial : social, ...(local ? {} : { live: joinLive, signOut: client.signOut }) }
  })
  return <Game {...opt} />
}
