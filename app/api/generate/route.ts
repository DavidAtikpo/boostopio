import { generate, type AiTool, visualShapes } from '@/lib/ai'
import { currentUser, isPro } from '@/lib/auth'
import { fail, give, guard, take, visitor } from '@/lib/guard'
import { networks, type Network } from '@/lib/networks'
import { limits } from '@/lib/plans'

export const maxDuration = 60

const allowed: AiTool[] = ['caption', 'hashtags', 'ideas', 'planner', 'script', 'youtube', 'bio', 'rewrite', 'visual']
const text = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '')

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  if (!body || !allowed.includes(body.tool) || !networks.includes(body.network as Network)) return fail('invalid', 400)

  const topic = text(body.topic, 300)
  const source = text(body.source, 6000)
  if (body.tool === 'rewrite' ? !source : !topic) return fail('invalid', 400)
  if (!process.env.ANTHROPIC_API_KEY) return fail('config', 503)

  const blocked = guard(request, 'generate', 30, 500)
  if (blocked) return blocked

  // Quota du jour : par compte s'il y en a un, sinon par adresse IP.
  const user = await currentUser().catch(() => null)
  const pro = isPro(user)
  const quota = `ai:${user ? user.id : visitor(request)}`
  if (!take(quota, pro ? limits.pro.ai : limits.free.ai, 24 * 3_600_000)) return fail(pro ? 'proLimit' : 'quota', 429)

  try {
    const variants = await generate({
      tool: body.tool,
      lang: body.lang === 'en' ? 'en' : 'fr',
      network: body.network,
      topic,
      source: body.tool === 'rewrite' ? source : '',
      tone: text(body.tone, 40),
      goal: text(body.goal, 40),
      audience: text(body.audience, 200),
      shape: visualShapes.find((shape) => shape === body.shape),
      short: body.short === true,
    })
    return Response.json({ variants })
  } catch (error) {
    give(quota)
    console.error('generate', error instanceof Error ? error.message : 'unknown')
    return fail('failed', 502)
  }
}
