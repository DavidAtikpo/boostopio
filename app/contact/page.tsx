import type { Metadata } from 'next'
import CreatorApp from '@/components/creator-app'

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Une question, un problème ou une idée d’outil ? Écrivez à l’équipe de Boostopio.',
  alternates: { canonical: '/contact' },
}

export default function ContactPage() {
  return <CreatorApp route="contact" />
}
