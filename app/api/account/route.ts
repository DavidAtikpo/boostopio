import { isAdmin } from '@/lib/admin'
import { currentUser, signOut } from '@/lib/auth'
import { configured, confirmPending } from '@/lib/billing'
import { query } from '@/lib/db'
import { crossSite, fail } from '@/lib/guard'

export async function GET() {
  try {
    const user = await currentUser()
    const proUntil = user ? ((await confirmPending(user.id)) ?? user.proUntil ?? null) : null
    return Response.json({ email: user?.email ?? null, proUntil, providers: configured(), admin: isAdmin(user) })
  } catch (error) {
    console.error('account', (error as { code?: string }).code ?? 'unknown')
    return fail('failed', 502)
  }
}

/** Supprime le compte ; sessions et textes partent avec lui (ON DELETE CASCADE). */
export async function DELETE(request: Request) {
  if (crossSite(request)) return fail('forbidden', 403)
  try {
    const user = await currentUser()
    if (!user) return fail('auth', 401)
    await query('DELETE FROM users WHERE id = $1', [user.id])
    await signOut()
    return Response.json({ ok: true })
  } catch (error) {
    console.error('account', (error as { code?: string }).code ?? 'unknown')
    return fail('failed', 502)
  }
}
