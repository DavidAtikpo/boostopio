'use client'

import Link from 'next/link'
import { useLang } from '@/components/site-shell'
import { legal, legalMeta, type LegalId } from '@/lib/legal'

export default function Legal({ page }: { page: LegalId }) {
  const lang = useLang()
  const doc = legal[lang][page]
  const others = (Object.keys(legalMeta) as LegalId[]).filter((id) => id !== page)

  return (
    <main className="wrap narrow legal-doc">
      <header className="page-head">
        <h1>{doc.title}</h1>
        <p>{doc.updated}</p>
      </header>
      <nav aria-label={lang === 'fr' ? 'Autres pages légales' : 'Other legal pages'}>
        {others.map((id) => (
          <Link key={id} href={legalMeta[id].path}>{legal[lang][id].title}</Link>
        ))}
      </nav>
      <p>{doc.intro}</p>
      {doc.sections.map((section) => (
        <section key={section.title}>
          <h2>{section.title}</h2>
          {section.blocks.map((block, index) => (
            'p' in block
              ? <p key={index}>{block.p}</p>
              : <ul key={index}>{block.ul.map((item) => <li key={item}>{item}</li>)}</ul>
          ))}
        </section>
      ))}
      <p>
        <Link href="/contact">{lang === 'fr' ? 'Écrire à l’équipe' : 'Contact the team'}</Link>
      </p>
    </main>
  )
}
