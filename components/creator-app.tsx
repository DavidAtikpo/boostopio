'use client'

import { Suspense } from 'react'
import Account from '@/components/account'
import Admin from '@/components/admin'
import Compressor from '@/components/compressor'
import Contact from '@/components/contact'
import Home from '@/components/home'
import Pro from '@/components/pro'
import Resizer from '@/components/resizer'
import { useLang } from '@/components/site-shell'
import TextTool from '@/components/text-tool'
import VideoStudio from '@/components/video-studio'
import VisualStudio from '@/components/visual-studio'
import { copy, type Lang } from '@/lib/i18n'
import { isText, isVisual, tools, type ToolId } from '@/lib/tools'

export type Route = ToolId | 'home' | 'contact' | 'account' | 'pro' | 'admin'

function Screen({ route, lang }: { route: Route; lang: Lang }) {
  if (route === 'home') return <Home lang={lang} />
  if (route === 'contact') return <Contact lang={lang} />
  if (route === 'account') return <Account lang={lang} />
  if (route === 'pro') return <Pro lang={lang} />
  if (route === 'admin') return <Admin lang={lang} />
  if (route === 'compress') return <Compressor lang={lang} />
  if (route === 'resize') return <Resizer lang={lang} />
  if (route === 'video') return <VideoStudio key="video" lang={lang} />
  if (isVisual(route)) return <VisualStudio key={route} lang={lang} kind={route} />
  if (isText(route)) return <TextTool key={route} lang={lang} tool={route} />
  return null
}

function IndexFallback({ route, lang }: { route: Route; lang: Lang }) {
  if (route === 'pro' || route === 'admin') {
    const t = route === 'admin' ? copy[lang].admin : copy[lang].pro
    return (
      <main className="wrap page-head">
        <h1>{t.title}</h1>
        <p>{t.lead}</p>
      </main>
    )
  }
  const tool = tools.find((item) => item.id === route)
  if (!tool) return <main className="wrap loading" />
  return (
    <main className="wrap page-head">
      <h1>{tool[lang]}</h1>
      <p>{lang === 'fr' ? tool.frText : tool.enText}</p>
    </main>
  )
}

export default function CreatorApp({ route }: { route: Route }) {
  const lang = useLang()
  const screen = <Screen route={route} lang={lang} />
  if (route === 'home' || route === 'contact') return screen
  return (
    <Suspense fallback={<IndexFallback route={route} lang={lang} />}>
      {screen}
    </Suspense>
  )
}
