import 'server-only'
import { query } from './db'
import type { Lang } from './i18n'
import { currency, type PlanId, plans, type Provider, providers } from './plans'

type Json = Record<string, unknown>

export const configured = (): Provider[] =>
  providers.filter((provider) => Boolean(process.env[provider === 'fedapay' ? 'FEDAPAY_SECRET_KEY' : 'STRIPE_SECRET_KEY']))

function fedapay() {
  const key = process.env.FEDAPAY_SECRET_KEY ?? ''
  const mode = process.env.FEDAPAY_MODE
  const live = mode ? mode === 'live' : key.startsWith('sk_live')
  return { key, base: live ? 'https://api.fedapay.com/v1' : 'https://sandbox-api.fedapay.com/v1' }
}

async function call(url: string, key: string, init: RequestInit = {}): Promise<Json> {
  const response = await fetch(url, { ...init, headers: { authorization: `Bearer ${key}`, ...init.headers }, signal: AbortSignal.timeout(15_000) })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) throw new Error(`${new URL(url).hostname} ${response.status}`)
  return data
}

// FedaPay enveloppe ses objets : { "v1/transaction": { … } }.
const unwrap = (data: Json) => (data['v1/transaction'] ?? data.transaction ?? data) as Json

async function open(provider: Provider, plan: PlanId, email: string, back: string, label: string) {
  const amount = plans[plan].price
  if (provider === 'fedapay') {
    const { key, base } = fedapay()
    const body = JSON.stringify({ description: label, amount, currency: { iso: currency }, callback_url: back, customer: { email } })
    const created = unwrap(await call(`${base}/transactions`, key, { method: 'POST', headers: { 'content-type': 'application/json' }, body }))
    const token = await call(`${base}/transactions/${created.id}/token`, key, { method: 'POST' })
    return { ref: String(created.id), url: String(token.url) }
  }
  const body = new URLSearchParams({
    mode: 'payment',
    customer_email: email,
    success_url: back,
    cancel_url: back,
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': currency.toLowerCase(),
    'line_items[0][price_data][unit_amount]': String(amount),
    'line_items[0][price_data][product_data][name]': label,
  })
  const session = await call('https://api.stripe.com/v1/checkout/sessions', process.env.STRIPE_SECRET_KEY ?? '', { method: 'POST', body })
  return { ref: String(session.id), url: String(session.url) }
}

/** Crée la page de paiement et note le paiement en attente ; il ne compte qu'une fois confirmé par le prestataire. */
export async function checkout(user: { id: string; email: string }, provider: Provider, plan: PlanId, origin: string, lang: Lang) {
  const label = `Boostopio Pro · ${plan === 'year' ? (lang === 'fr' ? '1 an' : '1 year') : lang === 'fr' ? '1 mois' : '1 month'}`
  const { ref, url } = await open(provider, plan, user.email, `${origin}/pro`, label)
  await query('INSERT INTO payments (user_id, provider, ref, plan, amount) VALUES ($1, $2, $3, $4, $5)', [user.id, provider, ref, plan, plans[plan].price])
  return url
}

/** L'état vient toujours de l'API du prestataire, jamais de l'adresse de retour, que le visiteur peut modifier. */
async function state(provider: Provider, ref: string, plan: PlanId): Promise<'paid' | 'pending' | 'failed'> {
  const amount = plans[plan].price
  if (provider === 'fedapay') {
    const { key, base } = fedapay()
    const transaction = unwrap(await call(`${base}/transactions/${encodeURIComponent(ref)}`, key))
    if ((transaction.status === 'approved' || transaction.status === 'transferred') && Number(transaction.amount) === amount) return 'paid'
    // « declined » et « canceled » permettent un nouvel essai sur la même page de paiement.
    return transaction.status === 'expired' || transaction.status === 'refunded' ? 'failed' : 'pending'
  }
  const session = await call(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(ref)}`, process.env.STRIPE_SECRET_KEY ?? '')
  if (session.payment_status === 'paid' && session.amount_total === amount && session.currency === currency.toLowerCase()) return 'paid'
  return session.status === 'expired' ? 'failed' : 'pending'
}

/** Vérifie les paiements récents encore en attente ; renvoie la nouvelle date de fin si l'un d'eux est payé. */
export async function confirmPending(userId: string): Promise<Date | null> {
  const pending = await query<{ provider: Provider; ref: string; plan: PlanId }>(
    `UPDATE payments SET checked_at = now()
     WHERE user_id = $1 AND status = 'pending' AND created_at > now() - interval '2 days' AND (checked_at IS NULL OR checked_at < now() - interval '15 seconds')
     RETURNING provider, ref, plan`,
    [userId],
  )
  let until: Date | null = null
  for (const payment of pending) {
    try {
      const now = await state(payment.provider, payment.ref, payment.plan)
      if (now === 'failed') await query("UPDATE payments SET status = 'failed' WHERE provider = $1 AND ref = $2 AND status = 'pending'", [payment.provider, payment.ref])
      if (now !== 'paid') continue
      // Le passage à « paid » et la prolongation se font ensemble : un paiement ne peut pas compter deux fois.
      const [row] = await query<{ pro_until: Date }>(
        `WITH paid AS (UPDATE payments SET status = 'paid', paid_at = now() WHERE provider = $1 AND ref = $2 AND status = 'pending' RETURNING user_id)
         UPDATE users u SET pro_until = greatest(coalesce(u.pro_until, now()), now()) + make_interval(days => $3) FROM paid WHERE u.id = paid.user_id RETURNING u.pro_until`,
        [payment.provider, payment.ref, plans[payment.plan].days],
      )
      if (row) until = row.pro_until
    } catch (error) {
      console.error('billing', payment.provider, error instanceof Error ? error.message : 'unknown')
    }
  }
  return until
}
