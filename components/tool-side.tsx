import Link from 'next/link'
import { icons } from '@/components/tool-card'
import { copy, type Lang } from '@/lib/i18n'
import { families, tools, type ToolId } from '@/lib/tools'

export default function ToolSide({ lang, current }: { lang: Lang; current: ToolId }) {
  const t = copy[lang]
  return (
    <aside className="tool-side" aria-label={t.nav.tools}>
      {families.map((family) => (
        <section key={family}>
          <h2>{t.families[family].title}</h2>
          {tools.filter((item) => item.family === family).map((item) => {
            const Icon = icons[item.id]
            return (
              <Link key={item.id} className={item.family} href={`/${item.id}`} aria-current={item.id === current ? 'page' : undefined}>
                <span className="tool-icon"><Icon size={16} aria-hidden /></span>
                {item[lang]}
              </Link>
            )
          })}
        </section>
      ))}
    </aside>
  )
}
