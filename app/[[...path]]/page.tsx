import { redirect } from 'next/navigation'
import Campus from '../../src/Campus'
export default function Home() {
  // The older campus page needs the service role key. Without it, every other address opens the game.
  if (process.env.NODE_ENV === 'production' && !process.env.SUPABASE_SERVICE_ROLE_KEY) redirect('/play')
  return <Campus />
}
