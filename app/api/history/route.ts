import { currentUser, type User } from '@/lib/auth'
import type { Saved, Variant } from '@/lib/client'
import { query } from '@/lib/db'
import { crossSite, fail, guard } from '@/lib/guard'
import { networks } from '@/lib/networks'
import { isText } from '@/lib/tools'

const KEEP = 200

async function withUser(request: Request, run: (user: User) => Promise<Response>) {
  if (crossSite(request)) return fail('forbidden', 403)
  try {
    const user = await currentUser()
    return user ? await run(user) : fail('auth', 401)
  } catch (error) {
    console.error('history', (error as { code?: string }).code ?? 'unknown')
    return fail('failed', 502)
  }
}

// PostgreSQL refuse le caractère nul.
const clean = (value: string, max: number) => value.replaceAll('\0', '').slice(0, max)

function parse(value: unknown): Saved | null {
  const item = value as Saved
  if (!item || !Number.isSafeInteger(item.id) || item.id <= 0 || !isText(item.tool) || !(networks as readonly string[]).includes(item.network)) return null
  if (typeof item.topic !== 'string' || !Array.isArray(item.variants) || !item.variants.length || item.variants.length > 6) return null
  const variants: Variant[] = []
  for (const variant of item.variants) {
    if (typeof variant?.label !== 'string' || typeof variant.text !== 'string') return null
    variants.push({ label: clean(variant.label, 80), text: clean(variant.text, 30_000), ...(variant.file === 'csv' && { file: 'csv' as const }) })
  }
  return { id: item.id, tool: item.tool, network: item.network, topic: clean(item.topic, 300), variants }
}

export function GET(request: Request) {
  return withUser(request, async (user) => {
    const rows = await query<Omit<Saved, 'id'> & { id: string }>('SELECT id, tool, network, topic, variants FROM history WHERE user_id = $1 ORDER BY id DESC LIMIT $2', [user.id, KEEP])
    return Response.json({ items: rows.map((row) => ({ ...row, id: Number(row.id) })) })
  })
}

export function POST(request: Request) {
  return withUser(request, async (user) => {
    const blocked = guard(request, 'history', 300, 20_000)
    if (blocked) return blocked
    const body = await request.json().catch(() => null)
    if (!Array.isArray(body?.items) || body.items.length > 30) return fail('invalid', 400)
    // Un ancien élément illisible est ignoré : il ne doit pas bloquer l'envoi des autres.
    const unique = new Map((body.items as unknown[]).map(parse).filter((item) => item !== null).map((item) => [item.id, item]))
    if (unique.size) {
      await query(
        `INSERT INTO history (user_id, id, tool, network, topic, variants)
         SELECT $1, i.id, i.tool, i.network, i.topic, i.variants
         FROM jsonb_to_recordset($2::jsonb) AS i(id bigint, tool text, network text, topic text, variants jsonb)
         ON CONFLICT (user_id, id) DO UPDATE SET variants = excluded.variants`,
        [user.id, JSON.stringify([...unique.values()])],
      )
      await query('DELETE FROM history WHERE user_id = $1 AND id NOT IN (SELECT id FROM history WHERE user_id = $1 ORDER BY id DESC LIMIT $2)', [user.id, KEEP])
    }
    return Response.json({ ok: true })
  })
}

export function DELETE(request: Request) {
  return withUser(request, async (user) => {
    const body = await request.json().catch(() => null)
    if (Number.isSafeInteger(body?.id)) await query('DELETE FROM history WHERE user_id = $1 AND id = $2', [user.id, body.id])
    else if (typeof body?.tool === 'string') await query('DELETE FROM history WHERE user_id = $1 AND tool = $2', [user.id, body.tool])
    else return fail('invalid', 400)
    return Response.json({ ok: true })
  })
}
