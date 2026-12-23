'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { Check, CreditCard, Smartphone } from 'lucide-react'
import { useAccount } from '@/components/account-provider'
import Problem from '@/components/problem'
import { api, errorKey } from '@/lib/client'
import { copy, type ErrorKey, type Lang } from '@/lib/i18n'
import { limits, money, type PlanId, plans, type Provider } from '@/lib/plans'
import { templates } from '@/lib/templates'

const freeTemplates = templates.filter((item) => !item.pro).length

export default function Pro({ lang }: { lang: Lang }) {
  const t = copy[lang]
  const p = t.pro
  const { email, pro, proUntil, providers, refresh } = useAccount()
  const params = useSearchParams()
  // FedaPay revient avec ?id=…&status=…, Stripe sans paramètre : l'état réel est demandé au serveur dans les deux cas.
  const [back] = useState(() => params.has('id') || params.has('status'))
  const [plan, setPlan] = useState<PlanId>('year')
  const [busy, setBusy] = useState<Provider | 'check' | null>(null)
  const [note, setNote] = useState('')
  const [error, setError] = useState<ErrorKey | null>(null)

  async function pay(provider: Provider) {
    setBusy(provider)
    setError(null)
    try {
      const { url } = await api<{ url: string }>('/api/billing', { provider, plan, lang })
      location.assign(url)
    } catch (failure) {
      setError(errorKey(failure))
      setBusy(null)
    }
  }

  async function check() {
    setBusy('check')
    setError(null)
    setNote('')
    try {
      await refresh()
      setNote(p.notYet)
    } catch (failure) {
      setError(errorKey(failure))
    } finally {
      setBusy(null)
    }
  }

  const date = proUntil && new Date(proUntil).toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric' })
  const rows: [string, string, string][] = [
    [p.rows.ai, `${limits.free.ai} ${p.perDay}`, `${limits.pro.ai} ${p.perDay}`],
    [p.rows.templates, String(freeTemplates), `${p.all} (${templates.length})`],
    [p.rows.models, String(limits.free.models), String(limits.pro.models)],
    [p.rows.share, '—', p.yes],
    [p.rows.live, '3', p.all],
    [p.rows.tools, p.unlimited, p.unlimited],
  ]

  return (
    <main className="wrap pro-page">
      <header className="page-head">
        <h1>{p.title}</h1>
        <p>{p.lead}</p>
      </header>

      <div className="pro-grid">
        <section className="panel">
          {pro && <p className="success">{back ? p.done : `${p.active} ${date}.`} {p.extendNote}</p>}
          {back && !pro && email && (
            <div className="pro-back">
              <p>{p.back}</p>
              <button type="button" className="btn ghost small" disabled={busy !== null} onClick={() => void check()}>{p.check}</button>
            </div>
          )}

          <fieldset>
            <legend>{p.choose}</legend>
            <div className="plans">
              {(['month', 'year'] as const).map((id) => (
                <button key={id} type="button" aria-pressed={plan === id} onClick={() => setPlan(id)}>
                  <span>{p[id]}</span>
                  <strong>{money(plans[id].price, lang)}</strong>
                  {id === 'year' ? <small>{p.save} · {p.perMonth} {money(Math.round(plans.year.price / 12 / 10) * 10, lang)} {p.perMonthAfter}</small> : <small>&nbsp;</small>}
                </button>
              ))}
            </div>
          </fieldset>

          {email === undefined ? (
            <div className="loading" aria-busy="true" />
          ) : email === null ? (
            <div className="pay">
              <Link className="btn wide" href="/account?next=pro">{p.signIn}</Link>
              <small>{p.signInNote}</small>
            </div>
          ) : (
            <div className="pay">
              {providers.includes('fedapay') && (
                <button type="button" className="btn wide" disabled={busy !== null} onClick={() => void pay('fedapay')}>
                  <Smartphone size={18} aria-hidden />{busy === 'fedapay' ? p.opening : pro ? `${p.extend} · ${p.mobile}` : p.mobile}
                </button>
              )}
              {providers.includes('fedapay') && <small>{p.mobileNote}</small>}
              {providers.includes('stripe') && (
                <button type="button" className="btn ghost wide" disabled={busy !== null} onClick={() => void pay('stripe')}>
                  <CreditCard size={18} aria-hidden />{busy === 'stripe' ? p.opening : pro ? `${p.extend} · ${p.card}` : p.card}
                </button>
              )}
              {providers.includes('stripe') && <small>{p.cardNote}</small>}
              {!providers.length && <p className="error">{t.errors.config}</p>}
            </div>
          )}
          <div role="status">
            {note && !pro && <p>{note}</p>}
            <Problem lang={lang} error={error} />
          </div>
          <small>{p.terms}</small>
        </section>

        <section className="panel">
          <h2>{p.compare}</h2>
          <div className="table-scroll">
          <table className="plan-table">
            <thead>
              <tr><th scope="col">{p.feature}</th><th scope="col">{p.free}</th><th scope="col">{p.pro}</th></tr>
            </thead>
            <tbody>
              {rows.map(([label, free, paid]) => (
                <tr key={label}><th scope="row">{label}</th><td>{free}</td><td><Check size={16} aria-hidden /> {paid}</td></tr>
              ))}
            </tbody>
          </table>
          </div>
        </section>
      </div>
    </main>
  )
}
