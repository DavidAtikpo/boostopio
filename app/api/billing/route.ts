import { currentUser } from '@/lib/auth'
import { checkout, configured } from '@/lib/billing'
import { fail, guard } from '@/lib/guard'
import { isPlan, isProvider } from '@/lib/plans'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  if (!body || !isPlan(body.plan) || !isProvider(body.provider)) return fail('invalid', 400)
  if (!configured().includes(body.provider)) return fail('config', 503)

  const blocked = guard(request, 'billing', 10, 300)
  if (blocked) return blocked

  try {
    const user = await currentUser()
    if (!user) return fail('auth', 401)
    // SITE_URL en production, pour que le retour de paiement ne dépende pas des en-têtes reçus.
    const origin = process.env.SITE_URL?.replace(/\/$/, '') || new URL(request.url).origin
    const url = await checkout(user, body.provider, body.plan, origin, body.lang === 'en' ? 'en' : 'fr')
    return Response.json({ url })
  } catch (error) {
    console.error('billing', error instanceof Error ? error.message : 'unknown')
    return fail('failed', 502)
  }
}
