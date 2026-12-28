import { check, processRequest } from '../../../src/server'
import { ZodError } from 'zod'
export const dynamic = 'force-dynamic'
export async function POST(req: Request) {
  try {
    const host = req.headers.get('host') || ''
    const origin = req.headers.get('origin')
    if (
      (origin && new URL(origin).host !== host) ||
      !req.headers.get('content-type')?.startsWith('application/json')
    )
      throw Error('Invalid origin or content type')
    const raw = await req.text()
    if (raw.length > 32768) throw Error('Payload too large')
    const q = check(JSON.parse(raw))
    const result = await processRequest(
      q,
      req.headers.get('authorization')?.replace(/^Bearer /, '') || '',
      /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host),
    )
    return Response.json(result, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (e) {
    const error =
      e instanceof ZodError
        ? e.issues[0].path.join(' ') + ' · ' + e.issues[0].message
        : e instanceof Error
          ? e.message
          : 'Request failed'
    return Response.json({ error }, { status: error === 'Permission denied' ? 403 : 400 })
  }
}
