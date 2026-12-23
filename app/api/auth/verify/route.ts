import { cleanEmail, signIn } from '@/lib/auth'
import { fail, guard } from '@/lib/guard'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const email = cleanEmail(body?.email)
  const code = typeof body?.code === 'string' ? body.code.replace(/\s/g, '') : ''
  if (!email || !/^\d{6}$/.test(code)) return fail('code', 400)
  const blocked = guard(request, 'verify', 30, 3000)
  if (blocked) return blocked
  try {
    return (await signIn(email, code)) ? Response.json({ email }) : fail('code', 400)
  } catch (error) {
    console.error('auth/verify', (error as { code?: string }).code ?? 'unknown')
    return fail('failed', 502)
  }
}
