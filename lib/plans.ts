import type { Lang } from './i18n'

/** Paiement unique pour une durée, sans renouvellement automatique : FedaPay ne prélève pas tout seul. */
export const plans = {
  month: { price: 2000, days: 30 },
  year: { price: 20000, days: 365 },
} as const
export type PlanId = keyof typeof plans
export const isPlan = (value: unknown): value is PlanId => value === 'month' || value === 'year'

export const currency = 'XOF'

export const providers = ['fedapay', 'stripe'] as const
export type Provider = (typeof providers)[number]
export const isProvider = (value: unknown): value is Provider => (providers as readonly unknown[]).includes(value)

export const limits = {
  free: { ai: 5, models: 3 },
  pro: { ai: 100, models: 20 },
}

export const money = (amount: number, lang: Lang) => `${amount.toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US')} F CFA`

export const isActive = (until: string | Date | null | undefined) => Boolean(until && new Date(until).getTime() > Date.now())
