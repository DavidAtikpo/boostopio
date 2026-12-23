import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Page introuvable', robots: { index: false, follow: false } }

export default function NotFound() {
  return (
    <main className="wrap narrow page-head">
      <h1>Page introuvable</h1>
      <p>Cette adresse ne correspond à aucun outil.</p>
      <Link className="btn" href="/">Retour à l’accueil</Link>
    </main>
  )
}
