'use client'

import { useSearchParams } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { BookmarkPlus, Crown, Download, Link2, RotateCcw, Sparkles, Trash2 } from 'lucide-react'
import { useAccount } from '@/components/account-provider'
import Problem from '@/components/problem'
import VisualCanvas from '@/components/visual-canvas'
import VisualEditor, { scaleRange, still } from '@/components/visual-editor'
import { type Colors, fontIds, type Move, type Slot, type TextSlot } from '@/lib/canvas'
import { api, errorKey, type Variant } from '@/lib/client'
import { copy, type ErrorKey, type Lang } from '@/lib/i18n'
import { accepted, checkImage, downloadBlob, loadImage, toBlob } from '@/lib/image'
import { networkMeta, networks, toNetwork, type Network } from '@/lib/networks'
import { limits } from '@/lib/plans'
import { findTemplate, type Template, templatesFor } from '@/lib/templates'
import { findTool, type VisualToolId } from '@/lib/tools'
import { blank, type Edits, type Model, readModels, resolve, slotsOf, textKey, textsFromCopy, writeModels } from '@/lib/visual-edits'

const palettes: Colors[] = [
  ['#001034', '#FF7300', '#FFFFFF'],
  ['#FF7300', '#001034', '#001034'],
  ['#F4EFE6', '#E4572E', '#1F2A24'],
  ['#0F5C4D', '#FFD166', '#FFFFFF'],
  ['#5B1A3A', '#FFB4A2', '#FFFFFF'],
  ['#FFFFFF', '#1746D1', '#0B1226'],
  ['#111111', '#D9B26F', '#F7F2E8'],
  ['#24124D', '#FF5C8A', '#FFFFFF'],
]
const tabs = ['content', 'style'] as const

const sizesFor = (network: Network, kind: VisualToolId) => networkMeta[network].sizes.filter((size) => size.use === kind || (kind === 'post' && size.use === 'cover' && network !== 'YouTube'))

export default function VisualStudio({ lang, kind }: { lang: Lang; kind: VisualToolId }) {
  const t = copy[lang]
  const v = t.visual
  const meta = findTool(kind)
  const params = useSearchParams()
  const { pro } = useAccount()
  const available = networks.filter((item) => sizesFor(item, kind).length > 0)
  const wanted = toNetwork(params.get('network'))
  const [network, setNetwork] = useState<Network>(wanted && available.includes(wanted) ? wanted : available[0])
  const [sizeIndex, setSizeIndex] = useState(0)
  const [tab, setTab] = useState<(typeof tabs)[number]>('content')
  const [edits, setEdits] = useState<Edits>(() => blank(findTemplate(params.get('template'))?.id ?? templatesFor(kind)[0].id))
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [logo, setLogo] = useState<HTMLImageElement | null>(null)
  const [selected, setSelected] = useState<Slot | null>(null)
  const [models, setModels] = useState<Model[]>([])
  const [topic, setTopic] = useState(params.get('topic')?.slice(0, 300) ?? '')
  const [ideas, setIdeas] = useState<Variant[]>([])
  const [busy, setBusy] = useState<'text' | 'share' | null>(null)
  const [link, setLink] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState<ErrorKey | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const stage = useRef<HTMLElement>(null)
  const [focus, setFocus] = useState<Slot | null>(null)

  const sizes = sizesFor(network, kind)
  const size = sizes[sizeIndex] ?? sizes[0]
  const list = templatesFor(kind, size.width / size.height > 2.2)
  const template = list.find((item) => item.id === edits.template) ?? list[0]
  const state = useMemo(() => resolve(template, edits, lang, image, logo), [template, edits, lang, image, logo])
  const mine = models.filter((item) => item.kind === kind && list.some((entry) => entry.id === item.edits.template))
  const locked = Boolean(template.pro) && !pro
  const landscape = size.width / size.height > 1.25
  const thumb = 200 / Math.max(size.width, size.height)
  const thumbSize = { width: Math.round(size.width * thumb), height: Math.round(size.height * thumb) }

  useEffect(() => setModels(readModels()), [])

  useEffect(() => {
    let incoming = params.get('text')
    try {
      incoming = incoming || sessionStorage.getItem('tcc-from-text')
      sessionStorage.removeItem('tcc-from-text')
    } catch { /* privé */ }
    if (!incoming) return
    const next = textsFromCopy(incoming, template)
    if (Object.keys(next).length) setEdits((now) => ({ ...now, texts: { ...now.texts, ...next } }))
    // Une seule fois, au premier affichage : le modèle de départ suffit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Le lien et le message ne valent que pour le visuel tel qu'il était.
  useEffect(() => { setLink(''); setNote('') }, [state, size])

  // Le champ n'existe qu'une fois son onglet affiché.
  useEffect(() => {
    if (!focus) return
    form.current?.querySelector<HTMLElement>(`[name="${focus}"]`)?.focus()
    setFocus(null)
  }, [focus, tab])

  const change = (part: Partial<Edits>) => setEdits((now) => ({ ...now, ...part }))

  function setText(slot: TextSlot, value: string) {
    setEdits((now) => ({ ...now, texts: { ...now.texts, [textKey(template, slot)]: value } }))
  }

  function setMove(slot: Slot, move: Move) {
    // Sur une bannière, le modèle affiché peut différer de celui choisi : le déplacement appartient au modèle affiché.
    setEdits((now) => ({ ...now, template: template.id, moves: { ...(now.template === template.id ? now.moves : {}), [slot]: move } }))
  }

  function choose(next: Template) {
    if (next.shape !== template.shape) setIdeas([])
    setSelected(null)
    setLink('')
    setEdits((now) => ({ ...now, template: next.id, moves: {} }))
  }

  function edit(slot: Slot) {
    setTab('content')
    setFocus(slot)
  }

  function saveModel() {
    if (!pro && models.length >= limits.free.models) return setError('models')
    const next = [{ id: Date.now(), kind, edits: { ...edits, template: template.id } }, ...models].slice(0, limits.pro.models)
    if (!writeModels(next)) return setError('storage')
    setModels(next)
    setNote(v.saved)
  }

  function removeModel(id: number) {
    const next = models.filter((item) => item.id !== id)
    writeModels(next)
    setModels(next)
  }

  async function pick(file: File | undefined, set: (image: HTMLImageElement) => void) {
    if (!file) return
    const problem = checkImage(file)
    setError(problem)
    if (!problem) await loadImage(file).then(set, () => setError('imageRead'))
  }

  async function suggest() {
    setBusy('text')
    setError(null)
    try {
      const { variants } = await api<{ variants: Variant[] }>('/api/generate', { tool: 'visual', lang, network, topic, tone: t.form.tones[2], goal: t.form.goals[2], shape: template.shape ?? 'plain', short: kind === 'thumbnail' })
      setIdeas(variants)
      apply(variants[0])
    } catch (failure) {
      setError(errorKey(failure))
    } finally {
      setBusy(null)
    }
  }

  function apply(idea: Variant) {
    const [first = '', ...rest] = idea.text.split('\n').map((line) => line.trim()).filter(Boolean)
    setText('headline', first)
    if (rest.length && template.shape !== 'name' && template.shape !== 'table') setText('subtitle', rest.join(template.shape ? '\n' : ' '))
  }

  async function share() {
    if (!pro) return setError('pro')
    setBusy('share')
    setError(null)
    setLink('')
    try {
      const body = new FormData()
      body.set('file', await toBlob(canvas.current!), 'visual.png')
      const { url } = await api<{ url: string }>('/api/share', body)
      setLink(url)
      await navigator.clipboard.writeText(url).catch(() => {})
    } catch (failure) {
      setError(errorKey(failure))
    } finally {
      setBusy(null)
    }
  }

  const fileButton = (slot: 'photo' | 'logo', text: string, named = false) => (
    <label className="btn ghost small">
      {text}
      <input type="file" name={named ? slot : undefined} accept={accepted} aria-label={v.slots[slot]} onChange={(event) => { void pick(event.target.files?.[0], slot === 'photo' ? setImage : setLogo); event.target.value = '' }} />
    </label>
  )

  const picker = (slot: 'photo' | 'logo', value: HTMLImageElement | null, clear: () => void) => (
    <div className="picker">
      <span>{v.slots[slot]}</span>
      <div className="actions">
        {fileButton(slot, value ? v.replace : v.add, true)}
        {value && <button type="button" className="btn ghost small" onClick={() => { clear(); setSelected(null) }}>{v.remove}</button>}
      </div>
    </div>
  )

  const move = selected ? (state.moves[selected] ?? still) : still
  const hasPhoto = Boolean(template.sample)

  const thumbs = (items: Template[], saved = false) => (
    <div className={landscape ? 'gallery large' : 'gallery'}>
      {saved ? mine.map((item) => {
        const base = findTemplate(item.edits.template)!
        return (
          <div key={item.id} className="saved">
            <button type="button" onClick={() => { setSelected(null); setEdits(item.edits) }}>
              <VisualCanvas state={resolve(base, item.edits, lang, image, logo)} {...thumbSize} label={base[lang].name} />
              <span>{base[lang].name}</span>
            </button>
            <button type="button" className="icon-btn" aria-label={`${v.removeModel} : ${base[lang].name}`} onClick={() => removeModel(item.id)}><Trash2 size={16} aria-hidden /></button>
          </div>
        )
      }) : items.map((item) => (
        <button key={item.id} type="button" aria-pressed={item.id === template.id} onClick={() => choose(item)}>
          <VisualCanvas state={resolve(item, { ...edits, moves: {} }, lang, image, logo)} {...thumbSize} label={item[lang].name} />
          <span>{item[lang].name}{item.pro && <b className="pro-tag">Pro</b>}</span>
        </button>
      ))}
    </div>
  )

  return (
    <main className="wrap app-page">
      <header className="page-head">
        <h1>{meta[lang]}</h1>
        {available.length > 1 && (
          <div className="chips">
            {available.map((item) => <button key={item} type="button" className="chip" aria-pressed={item === network} onClick={() => { setNetwork(item); setSizeIndex(0) }}>{item}</button>)}
          </div>
        )}
        {sizes.length > 1 && (
          <label className="format-pick">{v.format}
            <select value={sizeIndex} onChange={(event) => setSizeIndex(Number(event.target.value))}>
              {sizes.map((item, index) => <option key={item.en} value={index}>{item[lang]} · {item.width} × {item.height}</option>)}
            </select>
          </label>
        )}
      </header>
      <div className="workspace studio">
        <form ref={form} className="panel" onSubmit={(event) => { event.preventDefault(); void suggest() }}>
          <div className="tabs">
            {tabs.map((item) => <button key={item} type="button" aria-pressed={item === tab} onClick={() => setTab(item)}>{v.tabs[item]}</button>)}
          </div>

          <div className="tab-body">
          {tab === 'content' && (
            <>
              <div className="suggest">
                <label>{v.suggestEx}<input value={topic} required maxLength={300} placeholder={t.form.topicEx} onChange={(event) => setTopic(event.target.value)} /></label>
                <button className="btn ghost small" disabled={busy !== null}><Sparkles size={16} aria-hidden />{busy === 'text' ? t.form.busy : v.suggest}</button>
                {ideas.length > 0 && <div className="chips">{ideas.map((idea) => <button key={idea.label} type="button" className="chip" onClick={() => apply(idea)}>{idea.label}</button>)}</div>}
              </div>
              {slotsOf(template).map((slot) => {
                const long = slot === 'headline' || (slot === 'subtitle' && template.shape && template.shape !== 'name')
                const field = { name: slot, value: state.texts[slot] ?? '', maxLength: slot === 'subtitle' ? 400 : slot === 'headline' ? 220 : 60, onFocus: () => setSelected(slot), onChange: (event: { target: { value: string } }) => setText(slot, event.target.value) }
                const hint = slot === 'subtitle' && template.shape && template.shape !== 'name' ? v.hints[template.shape] : ''
                return <label key={slot}>{v.slots[slot]}{long ? <textarea rows={slot === 'subtitle' ? 4 : 2} {...field} /> : <input {...field} />}{hint && <small>{hint}</small>}</label>
              })}
              {hasPhoto && picker('photo', image, () => setImage(null))}
              {picker('logo', logo, () => setLogo(null))}
            </>
          )}

          {tab === 'style' && (
            <>
              <fieldset>
                <legend>{v.palette}</legend>
                <div className="palettes">
                  {[template.colors, ...palettes].map((palette, index) => (
                    <button key={index} type="button" title={index ? undefined : v.original} aria-label={index ? palette.join(', ') : v.original} aria-pressed={index ? palette.join() === edits.colors?.join() : !edits.colors} onClick={() => change({ colors: index ? palette : null })}>
                      {palette.map((item, i) => <i key={i} style={{ background: item }} />)}
                    </button>
                  ))}
                </div>
                <div className="colors">
                  {[v.bg, v.accent, v.text].map((label, index) => (
                    <label key={label}>{label}<input type="color" value={state.colors[index].toLowerCase()} onChange={(event) => change({ colors: state.colors.map((item, i) => (i === index ? event.target.value : item)) as Colors })} /></label>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend>{v.font}</legend>
                <div className="chips">
                  {fontIds.map((item) => <button key={item} type="button" className={`chip font-${item}`} aria-pressed={item === state.font} onClick={() => change({ font: item })}>{v.fonts[item]}</button>)}
                </div>
              </fieldset>
              {(['editorial', 'cinema', 'marker', 'poll'] as string[]).includes(template.layout) && (
                <label>{v.overlay}<input type="range" min={0} max={0.7} step={0.05} value={state.overlay} onChange={(event) => change({ overlay: Number(event.target.value) })} /></label>
              )}
              <small>{v.styleNote}</small>
            </>
          )}
          </div>
          <div className="studio-more">
            <div className="actions">
              <button type="button" className="text-link" onClick={saveModel}><BookmarkPlus size={17} aria-hidden />{v.save}</button>
              <button type="button" className="text-link" onClick={() => { setEdits(blank(template.id)); setSelected(null); setNote('') }}><RotateCcw size={16} aria-hidden />{v.reset}</button>
            </div>
            <small>{v.shareNote}</small>
            <div role="status">
              {link && <p className="success">{v.shared} : <a href={link} target="_blank" rel="noreferrer">{link}</a></p>}
              {note && <p className="success">{note}</p>}
              <Problem lang={lang} error={error} />
            </div>
          </div>
        </form>

        <section ref={stage} className="panel stage">
          <div className="fit">
            <VisualEditor
              ref={canvas} state={state} width={size.width} height={size.height} names={v.slots}
              label={Object.values(state.texts).filter(Boolean).join('. ')}
              selected={selected} onSelect={setSelected} onMove={setMove} onEdit={edit}
            />
            {selected && (
              <div className="element-bar">
                <strong>{v.slots[selected]}</strong>
                {selected === 'photo' && !image ? fileButton('photo', v.add) : (
                  <>
                    <label>{selected === 'photo' ? v.zoom : v.size}<input type="range" {...scaleRange(selected)} step={0.02} value={move.s} onChange={(event) => setMove(selected, { ...move, s: Number(event.target.value) })} /></label>
                    <button type="button" className="text-link" onClick={() => setMove(selected, still)}>{v.place}</button>
                  </>
                )}
                {selected !== 'photo' && selected !== 'logo' && <button type="button" className="text-link" onClick={() => edit(selected)}>{v.edit}</button>}
              </div>
            )}
          </div>
          {!selected && <p className="count tip">{v.tip}</p>}
          <p className="count">{size[lang]} · {size.width} × {size.height} px</p>
          <div className="studio-dock">
            {locked ? (
              <div className="locked">
                <p>{v.locked}</p>
                <Link className="btn" href="/pro"><Crown size={18} aria-hidden />{v.unlock}</Link>
              </div>
            ) : (
              <div className="actions">
                <button type="button" className="btn" onClick={() => toBlob(canvas.current!).then((blob) => downloadBlob(blob, `tcc-${kind}-${network.toLowerCase()}-${size.width}x${size.height}.png`), () => setError('imageRead'))}>
                  <Download size={18} aria-hidden />{v.download}
                </button>
                <button type="button" className="btn ghost" disabled={busy !== null} onClick={() => void share()}><Link2 size={18} aria-hidden />{busy === 'share' ? v.sharing : v.share}{!pro && <b className="pro-tag">Pro</b>}</button>
              </div>
            )}
          </div>
        </section>

        <aside className="panel models-rail" aria-label={v.gallery}>
          {mine.length > 0 && (
            <fieldset>
              <legend>{v.mine}</legend>
              {thumbs(list, true)}
            </fieldset>
          )}
          <fieldset>
            <legend>{v.gallery}</legend>
            {thumbs(list)}
          </fieldset>
        </aside>
      </div>
    </main>
  )
}
