'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import ToolCard from '@/components/tool-card'
import VisualCanvas from '@/components/visual-canvas'
import { copy, type Lang } from '@/lib/i18n'
import { networks, type Network } from '@/lib/networks'
import { findTemplate } from '@/lib/templates'
import { families, tools } from '@/lib/tools'
import { blank, resolve } from '@/lib/visual-edits'

const hero = findTemplate('annonce')!
const showcase = ['promo', 'beaute', 'evenement', 'produit', 'recrutement', 'avis'].map((id) => findTemplate(id)!)

export default function Home({ lang }: { lang: Lang }) {
  const t = copy[lang]
  const router = useRouter()
  const [network, setNetwork] = useState<Network>('Instagram')
  const [topic, setTopic] = useState('')
  const query = `?network=${network}`

  const preview = useMemo(() => {
    const texts = { badge: '', footer: '', headline: t.hero.sampleHead, 'subtitle-plain': t.hero.sampleSub }
    return resolve(hero, { ...blank(hero.id), texts }, lang, null, null)
  }, [t, lang])
  const samples = useMemo(() => showcase.map((item) => ({ item, state: resolve(item, blank(item.id), lang, null, null) })), [lang])

  return (
    <main>
      <section className="hero wrap">
        <div>
          <h1>{t.hero.title}</h1>
          <p className="lead">{t.hero.text}</p>
          <form
            className="starter"
            onSubmit={(event) => {
              event.preventDefault()
              router.push(`/caption${query}&topic=${encodeURIComponent(topic.trim())}`)
            }}
          >
            <div className="chips" role="group" aria-label={t.form.network}>
              {networks.map((item) => (
                <button key={item} type="button" className="chip" aria-pressed={item === network} onClick={() => setNetwork(item)}>{item}</button>
              ))}
            </div>
            <div className="starter-row">
              <input value={topic} maxLength={300} required aria-label={t.form.topic} placeholder={t.hero.placeholder} onChange={(event) => setTopic(event.target.value)} />
              <button className="btn" type="submit">{t.hero.submit}</button>
            </div>
            <Link className="text-link" href="/post">{t.hero.alt} <ArrowRight size={16} aria-hidden /></Link>
          </form>
        </div>
        <div className="preview-stack">
          <VisualCanvas state={preview} width={1080} height={1080} label={`${t.hero.sampleHead}. ${t.hero.sampleSub}`} />
          <div className="caption-sample">
            <b>{t.hero.sampleLabel}</b>
            <p>{t.hero.sampleCaption}</p>
            <p className="tags">{t.hero.sampleTags}</p>
          </div>
        </div>
      </section>

      <section id="tools" className="band">
        <div className="wrap">
          <header className="section-head">
            <h2>{t.toolsTitle}</h2>
            <p>{t.toolsText}</p>
          </header>
          {families.map((family) => (
            <div key={family} className="family">
              <div>
                <h3>{t.families[family].title}</h3>
                <p>{t.families[family].text}</p>
              </div>
              <div className="tools">
                {tools.filter((tool) => tool.family === family).map((tool) => (
                  <ToolCard key={tool.id} id={tool.id} lang={lang} query={family === 'visuals' || tool.id === 'compress' ? '' : query} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="wrap section">
        <header className="section-head split">
          <div>
            <h2>{t.showcaseTitle}</h2>
            <p>{t.showcaseText}</p>
          </div>
          <Link className="btn ghost" href="/post">{t.showcaseCta}</Link>
        </header>
        <div className="showcase">
          {samples.map(({ item, state }) => (
            <Link key={item.id} href={`/post?template=${item.id}`}>
              <VisualCanvas state={state} width={720} height={900} label={item[lang].name} />
              <strong>{item[lang].name}{item.pro && <b className="pro-tag">Pro</b>}</strong>
            </Link>
          ))}
        </div>
      </section>

      <section id="how" className="wrap section">
        <h2>{t.howTitle}</h2>
        <ol className="how">
          {t.how.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap section columns">
        <div>
          <h2>{t.forTitle}</h2>
          <dl className="for-who">
            {t.forWho.map((item) => (
              <div key={item.title}>
                <dt>{item.title}</dt>
                <dd>{item.text}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h2>{t.faqTitle}</h2>
          {t.faq.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="closing">
        <div className="wrap">
          <div>
            <h2>{t.ctaTitle}</h2>
            <p>{t.ctaText}</p>
          </div>
          <Link className="btn" href="/caption">{t.nav.start}</Link>
        </div>
      </section>
    </main>
  )
}
