import type { Metadata } from 'next'
import CreatorApp from '@/components/creator-app'

export const metadata: Metadata = {
  title: 'Mon compte',
  description: 'Retrouver ses textes Boostopio sur tous ses appareils.',
  robots: { index: false, follow: false },
  alternates: { canonical: '/account' },
}

export default function AccountPage() {
  return <CreatorApp route="account" />
}
