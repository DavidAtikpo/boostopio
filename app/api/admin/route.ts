import {
  deleteMessage,
  deleteUser,
  grantPro,
  listMessages,
  listPayments,
  listUsers,
  overview,
  readMessage,
  requireAdmin,
  revokePro,
} from '@/lib/admin'
import { crossSite, fail } from '@/lib/guard'
import { plans } from '@/lib/plans'

export async function GET(request: Request) {
  const gate = await requireAdmin()
  if (gate.error) return gate.error
  const url = new URL(request.url)
  const tab = url.searchParams.get('tab') || 'overview'
  const q = (url.searchParams.get('q') || '').trim().slice(0, 120)
  const page = Math.max(0, Number(url.searchParams.get('page')) || 0)
  try {
    if (tab === 'users') return Response.json(await listUsers(q, page))
    if (tab === 'payments') return Response.json(await listPayments(page))
    if (tab === 'messages') return Response.json(await listMessages(page))
    return Response.json(await overview())
  } catch (error) {
    console.error('admin', error instanceof Error ? error.message : 'unknown')
    return fail('failed', 502)
  }
}

export async function POST(request: Request) {
  if (crossSite(request)) return fail('forbidden', 403)
  const gate = await requireAdmin()
  if (gate.error) return gate.error
  const body = await request.json().catch(() => null)
  const action = typeof body?.action === 'string' ? body.action : ''
  try {
    if (action === 'grant') {
      const days = body?.days === plans.year.days ? plans.year.days : plans.month.days
      const userId = typeof body?.userId === 'string' ? body.userId : ''
      if (!userId) return fail('invalid', 400)
      await grantPro(userId, days)
      return Response.json({ ok: true })
    }
    if (action === 'revoke') {
      const userId = typeof body?.userId === 'string' ? body.userId : ''
      if (!userId) return fail('invalid', 400)
      await revokePro(userId)
      return Response.json({ ok: true })
    }
    if (action === 'deleteUser') {
      const userId = typeof body?.userId === 'string' ? body.userId : ''
      if (!userId) return fail('invalid', 400)
      const ok = await deleteUser(userId, gate.user.id)
      if (!ok) return fail('forbidden', 403)
      return Response.json({ ok: true })
    }
    if (action === 'readMessage') {
      const id = Number(body?.id)
      if (!id) return fail('invalid', 400)
      await readMessage(id)
      return Response.json({ ok: true })
    }
    if (action === 'deleteMessage') {
      const id = Number(body?.id)
      if (!id) return fail('invalid', 400)
      await deleteMessage(id)
      return Response.json({ ok: true })
    }
    return fail('invalid', 400)
  } catch (error) {
    console.error('admin', error instanceof Error ? error.message : 'unknown')
    return fail('failed', 502)
  }
}
