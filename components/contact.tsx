'use client'

import { type FormEvent, useState } from 'react'
import { api, errorKey } from '@/lib/client'
import { copy, type ErrorKey, type Lang } from '@/lib/i18n'

export default function Contact({ lang }: { lang: Lang }) {
  const t = copy[lang]
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle')
  const [error, setError] = useState<ErrorKey | null>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    setState('busy')
    setError(null)
    try {
      await api('/api/contact', Object.fromEntries(new FormData(form)))
      form.reset()
      setState('sent')
    } catch (failure) {
      setError(errorKey(failure))
      setState('idle')
    }
  }

  return (
    <main className="wrap narrow">
      <header className="page-head">
        <h1>{t.contact.title}</h1>
        <p>{t.contact.lead}</p>
      </header>
      <form className="panel" onSubmit={submit}>
        <label>{t.contact.name}<input name="name" required maxLength={100} autoComplete="name" /></label>
        <label>{t.contact.email}<input name="email" type="email" required maxLength={200} autoComplete="email" /></label>
        <label>{t.contact.message}<textarea name="message" required maxLength={5000} rows={7} /></label>
        <input className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <button className="btn" disabled={state === 'busy'}>{state === 'busy' ? t.contact.sending : t.contact.send}</button>
        <div role="status">
          {state === 'sent' && <p className="success">{t.contact.sent}</p>}
          {error && <p className="error">{t.errors[error]}</p>}
        </div>
      </form>
    </main>
  )
}
