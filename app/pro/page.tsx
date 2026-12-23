import type { Metadata } from 'next'
import CreatorApp from '@/components/creator-app'

export const metadata: Metadata = {
  title: 'Offre Pro',
  description: 'Tous les modèles de visuels, 100 textes par jour et les liens de partage. Paiement unique par Mobile Money ou par carte, sans engagement.',
  alternates: { canonical: '/pro' },
  openGraph: { url: '/pro', title: 'Offre Pro · Boostopio' },
}

export default function ProPage() {
  return <CreatorApp route="pro" />
}
