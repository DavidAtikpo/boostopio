import type { Metadata, Viewport } from 'next'
import { Anton, Baloo_2, Bodoni_Moda, Bricolage_Grotesque, Figtree } from 'next/font/google'
import AccountProvider from '@/components/account-provider'
import SiteShell from '@/components/site-shell'
import { siteDescription, siteName, siteTitle, siteUrl } from '@/lib/site'
import './globals.css'

const head = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-head' })
const body = Figtree({ subsets: ['latin'], variable: '--font-body' })
// Polices des modèles de visuels : chargées seulement quand un visuel les utilise.
const impact = Anton({ subsets: ['latin'], weight: '400', variable: '--font-impact', preload: false })
const elegant = Bodoni_Moda({ subsets: ['latin'], variable: '--font-elegant', preload: false })
const friendly = Baloo_2({ subsets: ['latin'], variable: '--font-friendly', preload: false })

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: siteTitle, template: `%s · ${siteName}` },
  description: siteDescription,
  applicationName: siteName,
  authors: [{ name: siteName }],
  creator: siteName,
  keywords: [
    'Boostopio', 'générateur de légendes', 'légendes Instagram', 'hashtags', 'calendrier éditorial',
    'créateur de publications', 'miniature YouTube', 'stories', 'compresser une image',
    'TikTok', 'Facebook', 'LinkedIn', 'réseaux sociaux', 'visuels', 'gratuit',
  ],
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'fr_FR',
    alternateLocale: 'en_US',
    url: '/',
    siteName,
    title: siteTitle,
    description: siteDescription,
  },
  twitter: {
    card: 'summary_large_image',
    title: siteTitle,
    description: siteDescription,
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true } },
  category: 'technology',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: '#ffffff',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" data-scroll-behavior="smooth" className={[head, body, impact, elegant, friendly].map((font) => font.variable).join(' ')}>
      <body><AccountProvider><SiteShell>{children}</SiteShell></AccountProvider></body>
    </html>
  )
}
