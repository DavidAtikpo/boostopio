import 'server-only'

// Compteurs en mémoire : ils repartent à zéro au redémarrage et ne sont pas partagés entre plusieurs instances.
const hits = new Map<string, { count: number; reset: number }>()
const HOUR = 3_600_000

export function take(key: string, max: number, windowMs: number) {
  const now = Date.now()
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k)
  const entry = hits.get(key)
  if (!entry || entry.reset < now) {
    hits.set(key, { count: 1, reset: now + windowMs })
    return true
  }
  entry.count += 1
  return entry.count <= max
}

/** Rend une unité consommée, par exemple quand la génération a échoué. */
export function give(key: string) {
  const entry = hits.get(key)
  if (entry && entry.count > 0) entry.count -= 1
}

export const visitor = (request: Request) => request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local'

export type ApiError = 'forbidden' | 'limit' | 'busy' | 'invalid' | 'config' | 'failed' | 'auth' | 'code' | 'quota' | 'proLimit' | 'pro'

export function fail(error: ApiError, status: number) {
  return Response.json({ error }, { status })
}

export const crossSite = (request: Request) => request.headers.get('sec-fetch-site') === 'cross-site'

/** Refuse les appels venant d'autres sites, puis limite par visiteur (heure) et pour tout le site (jour). */
export function guard(request: Request, name: string, perHour: number, perDay: number) {
  if (crossSite(request)) return fail('forbidden', 403)
  const ip = visitor(request)
  if (!take(`${name}:${ip}`, perHour, HOUR)) return fail('limit', 429)
  if (!take(`${name}:site`, perDay, 24 * HOUR)) return fail('busy', 429)
  return null
}
