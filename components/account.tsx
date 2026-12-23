'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { type FormEvent, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useAccount } from '@/components/account-provider'
import { api, errorKey } from '@/lib/client'
import { copy, type ErrorKey, type Lang } from '@/lib/i18n'
import { findTool, isText } from '@/lib/tools'

function SignIn({ lang }: { lang: Lang }) {
  const t = copy[lang]
  const a = t.account
  const { signedIn, history } = useAccount()
  const router = useRouter()
  const next = useSearchParams().get('next')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ErrorKey | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (sent) {
        const account = await api<{ email: string }>('/api/auth/verify', { email, code })
        await signedIn(account.email)
        if (next === 'pro') router.push('/pro')
        if (next === 'admin') router.push('/admin')
      } else {
        await api('/api/auth/code', { email, lang })
        setSent(true)
      }
    } catch (failure) {
      setError(errorKey(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="wrap narrow">
      <header className="page-head">
        <h1>{a.signInTitle}</h1>
        <p>{a.signInLead}</p>
      </header>
      <form className="panel" onSubmit={submit}>
        {sent ? (
          <>
            <p>{a.sentTo} <strong>{email}</strong>. {a.spam}</p>
            <label>{a.code}<input key="code" className="code" name="code" value={code} required autoFocus inputMode="numeric" autoComplete="one-time-code" pattern="\s*(\d\s*){6}" maxLength={12} onChange={(event) => setCode(event.target.value)} /></label>
          </>
        ) : (
          <label>{t.contact.email}<input key="email" name="email" type="email" value={email} required maxLength={200} autoComplete="email" onChange={(event) => setEmail(event.target.value)} /></label>
        )}
        <button className="btn" disabled={busy}>{busy ? a.wait : sent ? a.confirm : a.getCode}</button>
        {sent && <button type="button" className="text-link" onClick={() => { setSent(false); setCode(''); setError(null) }}>{a.restart}</button>}
        <div role="status">{error && <p className="error">{t.errors[error]}</p>}</div>
        {history.length > 0 && <small>{a.merge}</small>}
      </form>
    </main>
  )
}

export default function Account({ lang }: { lang: Lang }) {
  const t = copy[lang]
  const a = t.account
  const { email, pro, proUntil, admin, history, syncError, erase, signOut, removeAccount } = useAccount()
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ErrorKey | null>(null)

  if (email === undefined) return <main className="wrap loading" aria-busy="true" />
  if (email === null) return <SignIn lang={lang} />

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    await action().catch((failure) => setError(errorKey(failure)))
    setBusy(false)
  }

  const shown = error ?? syncError
  return (
    <main className="wrap account">
      <header className="page-head split">
        <div>
          <h1>{a.title}</h1>
          <p>{a.signedAs} <strong>{email}</strong></p>
        </div>
        <button type="button" className="btn ghost" disabled={busy} onClick={() => void run(signOut)}>{a.signOut}</button>
      </header>
      <div role="status">{shown && <p className="error">{t.errors[shown]}</p>}</div>

      <section className="plan">
        <h2>{t.pro.status}</h2>
        <p>{pro ? `${t.pro.active} ${new Date(proUntil!).toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric' })}.` : t.pro.freePlan}</p>
        <Link className={pro ? 'text-link' : 'btn small'} href="/pro">{pro ? t.pro.extend : t.pro.cta}</Link>
        {admin && <p><Link className="text-link" href="/admin">{t.nav.admin}</Link></p>}
      </section>

      <section className="history">
        <h2>{a.texts}</h2>
        <p>{a.textsNote}</p>
        {history.length ? (
          <ul>
            {history.map((item) => isText(item.tool) && (
              <li key={item.id}>
                <Link href={`/${item.tool}?item=${item.id}`}>
                  <strong>{item.topic}</strong>
                  <span>{findTool(item.tool)[lang]} · {item.network} · {new Date(item.id).toLocaleDateString(lang, { day: 'numeric', month: 'long' })}</span>
                </Link>
                <button type="button" className="icon-btn" disabled={busy} aria-label={`${a.erase} : ${item.topic}`} onClick={() => void run(() => erase({ id: item.id }))}><Trash2 size={18} aria-hidden /></button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty"><p>{a.none}</p><Link className="btn" href="/caption">{t.nav.start}</Link></div>
        )}
      </section>

      <section className="danger">
        <h2>{a.remove}</h2>
        <p>{a.removeNote}</p>
        {asking ? (
          <div className="actions">
            <button type="button" className="btn ghost" disabled={busy} onClick={() => void run(removeAccount)}>{a.removeYes}</button>
            <button type="button" className="btn ghost" disabled={busy} onClick={() => setAsking(false)}>{a.removeNo}</button>
          </div>
        ) : (
          <button type="button" className="text-link" onClick={() => setAsking(true)}>{a.remove}</button>
        )}
      </section>
    </main>
  )
}
