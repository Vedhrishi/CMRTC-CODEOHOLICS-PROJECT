'use client'
import { useEffect, useState } from 'react'
import { cloud } from '../client'
import { signIn } from './client'
import css from './panel.module.css'

const google = process.env.NEXT_PUBLIC_GOOGLE_SIGN_IN === 'yes'
// Supabase's own mailer only reaches the project's team, so links need a mail service first
const links = !google || process.env.NEXT_PUBLIC_EMAIL_LINKS === 'yes'

export default function SignIn({ onDone }: { onDone: () => void }) {
  const [email, set] = useState(''),
    [sent, mark] = useState(false),
    [busy, wait] = useState(false),
    [error, fail] = useState('')
  useEffect(() => {
    const sub = cloud?.auth.onAuthStateChange((_, session) => session && setTimeout(onDone, 0))
    return () => sub?.data.subscription.unsubscribe()
  }, [onDone])
  return (
    <div className={css.back}>
      <form
        className={css.panel}
        style={{ maxWidth: 420 }}
        onSubmit={async (e) => {
          e.preventDefault()
          wait(true)
          fail('')
          try {
            await signIn(email.trim())
            mark(true)
          } catch (err) {
            fail((err as Error).message)
          }
          wait(false)
        }}
      >
        <h1>Enter the campus</h1>
        {sent ? (
          <>
            <p>Open the sign-in link we sent to {email}. You can close this tab once the game opens there.</p>
            <button type="button" onClick={() => mark(false)}>
              Use another email
            </button>
          </>
        ) : (
          <>
            {google && (
              <p>
                <button
                  type="button"
                  className={css.main}
                  onClick={async () => {
                    const res = await cloud?.auth.signInWithOAuth({
                      provider: 'google',
                      options: { redirectTo: location.origin + location.pathname },
                    })
                    if (res?.error) fail(res.error.message)
                  }}
                >
                  Continue with Google
                </button>
              </p>
            )}
            {links && (
              <>
                <label>
                  Email
                  <input
                    className={css.field}
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => set(e.target.value)}
                  />
                </label>
                <button className={google ? undefined : css.main} disabled={busy}>
                  {busy ? 'Sending…' : 'Email me a sign-in link'}
                </button>
              </>
            )}
          </>
        )}
        <p className={css.quiet}>
          We save your email, name, progress and what you post here. Other players see your name, never your email. Only
          an admin can remove an account.{' '}
          <a href="/privacy" target="_blank" style={{ color: 'inherit' }}>
            Privacy
          </a>
        </p>
        {error && <p className={css.warn}>{error}</p>}
      </form>
    </div>
  )
}
