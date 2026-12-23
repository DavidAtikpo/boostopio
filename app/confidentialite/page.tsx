import type { Metadata } from 'next'
import Legal from '@/components/legal'
import { legalMeta } from '@/lib/legal'
import { siteName } from '@/lib/site'

const page = legalMeta.privacy

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: page.path },
  openGraph: { title: `${page.title} · ${siteName}`, url: page.path },
}

export default function PrivacyPage() {
  return <Legal page="privacy" />
}
