'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { useAccount } from '@/components/account-provider'
import Brand from '@/components/brand'
import ToolSide from '@/components/tool-side'
import { bindCameraHalt, cutCameras } from '@/lib/camera-session'
import { copy, type Lang } from '@/lib/i18n'
import { findTool, tools, type ToolId } from '@/lib/tools'

const LangContext = createContext<Lang>('fr')
export const useLang = () => useContext(LangContext)

// Dans le layout et non dans les pages : Next remonte alors bien en haut à chaque navigation.
export default function SiteShell({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>('fr')
  const [open, setOpen] = useState(false)
  const { email, pro, admin } = useAccount()
  const t = copy[lang]
  const path = usePathname()
  const tool = tools.find((item) => item.id === path.split('/').filter(Boolean)[0])

  useEffect(() => {
    bindCameraHalt()
    if (localStorage.getItem('tcc-lang') === 'en') setLang('en')
  }, [])

  useEffect(() => {
    if (!path.startsWith('/video')) cutCameras()
  }, [path])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  useEffect(() => {
    document.body.classList.toggle('nav-open', open)
    if (!open) return
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    addEventListener('keydown', onKey)
    return () => {
      document.body.classList.remove('nav-open')
      removeEventListener('keydown', onKey)
    }
  }, [open])

  function toggleLang() {
    const next = lang === 'fr' ? 'en' : 'fr'
    localStorage.setItem('tcc-lang', next)
    setLang(next)
  }

  const footerLink = (id: ToolId) => <li key={id}><Link href={`/${id}`}>{findTool(id)[lang]}</Link></li>

  return (
    <LangContext value={lang}>
      <header className="top">
        <div className="wrap">
          <div className="brand-line">
            <Brand />
            {tool && <p className="page-name">{tool[lang]}</p>}
            {path.startsWith('/admin') && !tool && <p className="page-name">{t.nav.admin}</p>}
          </div>
          <button type="button" className="menu-toggle" aria-expanded={open} aria-controls="nav" aria-label={open ? t.nav.close : t.nav.menu} onClick={() => setOpen(!open)}>
            {open ? <X aria-hidden /> : <Menu aria-hidden />}
          </button>
          {open && <button type="button" className="nav-back" aria-label={t.nav.close} onClick={() => setOpen(false)} />}
          <nav id="nav" className={open ? 'open' : ''} onClick={(event) => { if ((event.target as HTMLElement).closest('a')) setOpen(false) }}>
            <Link href="/#tools">{t.nav.tools}</Link>
            <Link href="/#how">{t.nav.how}</Link>
            <Link href="/compress">{t.nav.compress}</Link>
            <Link href="/contact">{t.nav.contact}</Link>
            {!pro && <Link className="pro-link" href="/pro">{t.nav.pro}</Link>}
            {admin && <Link href="/admin">{t.nav.admin}</Link>}
            <Link href="/account">{email ? t.nav.account : t.nav.signIn}</Link>
            <button type="button" className="lang" lang={lang === 'fr' ? 'en' : 'fr'} onClick={toggleLang}>{t.nav.switchTo}</button>
            <Link className="btn" href="/caption">{t.nav.start}</Link>
          </nav>
        </div>
      </header>
      {tool ? (
        <div className="work">
          <ToolSide lang={lang} current={tool.id} />
          {children}
        </div>
      ) : children}
      <footer className="bottom">
        <div className="wrap">
          <div>
            <Brand />
            <p>{t.footer.text}</p>
          </div>
          <div><h2>{t.footer.create}</h2><ul>{(['caption', 'planner', 'post', 'story', 'video'] as const).map(footerLink)}</ul></div>
          <div><h2>{t.footer.improve}</h2><ul>{(['rewrite', 'bio', 'resize', 'compress'] as const).map(footerLink)}</ul></div>
          <div>
            <h2>{t.footer.site}</h2>
            <ul>
              <li><Link href="/#tools">{t.nav.tools}</Link></li>
              <li><Link href="/pro">{t.nav.pro}</Link></li>
              <li><Link href="/account">{email ? t.nav.account : t.nav.signIn}</Link></li>
              <li><Link href="/contact">{t.nav.contact}</Link></li>
              <li><Link href="/conditions">{t.footer.terms}</Link></li>
              <li><Link href="/confidentialite">{t.footer.privacy}</Link></li>
              <li><Link href="/rgpd">{t.footer.gdpr}</Link></li>
            </ul>
          </div>
        </div>
        <p className="wrap legal">
          Boostopio. {t.footer.rights}
          {' · '}
          <Link href="/conditions">{t.footer.terms}</Link>
          {' · '}
          <Link href="/confidentialite">{t.footer.privacy}</Link>
          {' · '}
          <Link href="/rgpd">{t.footer.gdpr}</Link>
        </p>
      </footer>
    </LangContext>
  )
}
