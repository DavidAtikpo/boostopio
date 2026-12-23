import { signOut } from '@/lib/auth'
import { crossSite, fail } from '@/lib/guard'

export async function POST(request: Request) {
  if (crossSite(request)) return fail('forbidden', 403)
  try {
    await signOut()
    return Response.json({ ok: true })
  } catch (error) {
    console.error('auth/logout', (error as { code?: string }).code ?? 'unknown')
    return fail('failed', 502)
  }
}
