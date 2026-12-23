'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { type FormEvent, useEffect, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { useAccount } from '@/components/account-provider'
import Problem from '@/components/problem'
import { api, errorKey, type Saved, type Variant } from '@/lib/client'
import { copy, type ErrorKey, type Lang } from '@/lib/i18n'
import { downloadBlob } from '@/lib/image'
import { networkMeta, networks, toNetwork, type Network } from '@/lib/networks'
import { findTool, type TextToolId } from '@/lib/tools'

export default function TextTool({ lang, tool }: { lang: Lang; tool: TextToolId }) {
  const t = copy[lang]
  const meta = findTool(tool)
  const params = useSearchParams()
  const [network, setNetwork] = useState<Network>(toNetwork(params.get('network')) ?? (tool === 'youtube' ? 'YouTube' : tool === 'script' ? 'TikTok' : 'Instagram'))
  const [topic, setTopic] = useState(params.get('topic')?.slice(0, 300) ?? '')
  const [tone, setTone] = useState(0)
  const [goal, setGoal] = useState(0)
  const [audience, setAudience] = useState('')
  const [source, setSource] = useState('')
  const [variants, setVariants] = useState<Variant[]>([])
  const [made, setMade] = useState<Network>(network)
  const [shown, setShown] = useState<Saved | null>(null)
  const [active, setActive] = useState(0)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<ErrorKey | null>(null)
  const { history, save, erase } = useAccount()

  function show(item: Saved) {
    setShown(item)
    setVariants(item.variants)
    setMade(toNetwork(item.network) ?? network)
    setActive(0)
    setCopied(false)
  }

  // Lien venu de la page « Mon compte » : le texte s'ouvre dès que l'historique est chargé.
  const wanted = params.get('item')
  const [opened, setOpened] = useState(false)
  useEffect(() => {
    const item = !opened && wanted && history.find((entry) => String(entry.id) === wanted && entry.tool === tool)
    if (!item) return
    setOpened(true)
    show(item)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [history, wanted, opened, tool])

  const current = variants[active]
  // Seuls ces outils produisent un texte publié tel quel dans un champ limité.
  const limit = tool === 'bio' ? networkMeta[made].bio : tool === 'caption' || tool === 'rewrite' ? networkMeta[made].caption : 0
  const over = Boolean(limit && current && current.text.length > limit)
  const past = history.filter((item) => item.tool === tool)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const { variants: next } = await api<{ variants: Variant[] }>('/api/generate', {
        tool, lang, network, topic, source, audience, tone: t.form.tones[tone], goal: t.form.goals[goal],
      })
      const item = { id: Date.now(), tool, network, topic: topic || source.slice(0, 80), variants: next }
      show(item)
      save(item)
    } catch (failure) {
      setError(errorKey(failure))
    } finally {
      setBusy(false)
    }
  }

  function edit(text: string) {
    setVariants(variants.map((item, index) => (index === active ? { ...item, text } : item)))
    setCopied(false)
  }

  // Les retouches sont enregistrées en quittant le champ, pas à chaque frappe.
  function keepEdits() {
    if (!shown || JSON.stringify(shown.variants) === JSON.stringify(variants)) return
    const item = { ...shown, variants }
    setShown(item)
    save(item)
  }

  function download() {
    const csv = current.file === 'csv'
    // Le BOM permet à Excel de lire correctement les accents.
    downloadBlob(new Blob([csv ? '\ufeff' : '', current.text], { type: `${csv ? 'text/csv' : 'text/plain'};charset=utf-8` }), `tcc-${tool}-${made.toLowerCase()}.${csv ? 'csv' : 'txt'}`)
  }

  function clear() {
    setShown(null)
    erase({ tool }).catch((failure) => setError(errorKey(failure)))
  }

  return (
    <main className="wrap app-page">
      <header className="page-head">
        <h1>{meta[lang]}</h1>
      </header>
      <div className="workspace">
        <form className="panel" onSubmit={submit}>
          {tool !== 'youtube' && (
            <fieldset>
              <legend>{t.form.network}</legend>
              <div className="chips">
                {networks.map((item) => <button key={item} type="button" className="chip" aria-pressed={item === network} onClick={() => setNetwork(item)}>{item}</button>)}
              </div>
            </fieldset>
          )}
          {tool === 'rewrite' && (
            <label>{t.form.source}<textarea value={source} required maxLength={6000} rows={8} onChange={(event) => setSource(event.target.value)} /></label>
          )}
          <label>
            {tool === 'rewrite' ? t.form.topicOptional : t.form.topic}
            <textarea value={topic} required={tool !== 'rewrite'} maxLength={300} rows={2} placeholder={t.form.topicEx} onChange={(event) => setTopic(event.target.value)} />
            {tool !== 'rewrite' && <small>{t.form.topicHint}</small>}
          </label>
          <div className="pair">
            <label>{t.form.tone}<select value={tone} onChange={(event) => setTone(Number(event.target.value))}>{t.form.tones.map((item, index) => <option key={item} value={index}>{item}</option>)}</select></label>
            <label>{t.form.goal}<select value={goal} onChange={(event) => setGoal(Number(event.target.value))}>{t.form.goals.map((item, index) => <option key={item} value={index}>{item}</option>)}</select></label>
          </div>
          <label>{t.form.audience}<input value={audience} maxLength={200} placeholder={t.form.audienceEx} onChange={(event) => setAudience(event.target.value)} /></label>
          <button className="btn wide" disabled={busy}>{busy ? t.form.busy : variants.length ? t.form.again : t.form.generate}</button>
          <div role="status"><Problem lang={lang} error={error} /></div>
          {past.length > 0 && (
            <section className="history compact">
              <header>
                <h2>{t.form.history}</h2>
                <button type="button" className="text-link" onClick={clear}>{t.form.clear}</button>
              </header>
              <ul>
                {past.slice(0, 6).map((item) => (
                  <li key={item.id}>
                    <button type="button" onClick={() => show(item)}>
                      <strong>{item.topic}</strong>
                      <span>{item.network}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </form>

        <section className="panel result" id="result" aria-label={t.form.result} aria-busy={busy}>
          {!current ? (
            <p className="empty">{busy ? t.form.busy : t.form.empty}</p>
          ) : (
            <>
              <div className="tabs">
                {variants.map((item, index) => (
                  <button key={item.label} type="button" aria-pressed={index === active} onClick={() => { setActive(index); setCopied(false) }}>{item.label}</button>
                ))}
              </div>
              <textarea aria-label={current.label} value={current.text} rows={18} onChange={(event) => edit(event.target.value)} onBlur={keepEdits} />
              <p className={over ? 'count error' : 'count'}>
                {current.text.length}{limit ? ` / ${limit}` : ''} {t.form.chars}{over ? `. ${t.form.over} ${made}.` : ''}
              </p>
              <div className="actions">
                <button
                  type="button"
                  className="btn"
                  onClick={() => navigator.clipboard.writeText(current.text).then(() => { setCopied(true); setError(null) }, () => setError('copy'))}
                >
                  {copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}{copied ? t.form.copied : t.form.copy}
                </button>
                <button type="button" className="btn ghost" onClick={download}><Download size={18} aria-hidden />{t.form.download}</button>
                {tool !== 'bio' && tool !== 'hashtags' && tool !== 'planner' && (
                  <Link
                    className="btn ghost"
                    href={`/${tool === 'youtube' ? 'thumbnail' : tool === 'script' ? 'story' : 'post'}?network=${encodeURIComponent(made)}&topic=${encodeURIComponent((topic || current.text).slice(0, 300))}`}
                    onClick={() => {
                      try { sessionStorage.setItem('tcc-from-text', current.text) } catch { /* quota */ }
                    }}
                  >
                    {t.form.toVisual}
                  </Link>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  )
}
