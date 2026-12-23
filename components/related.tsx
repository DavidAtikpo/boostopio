import ToolCard from '@/components/tool-card'
import { copy, type Lang } from '@/lib/i18n'
import { findTool, type ToolId } from '@/lib/tools'

export default function Related({ lang, current, query = '' }: { lang: Lang; current: ToolId; query?: string }) {
  return (
    <section className="related">
      <h2>{copy[lang].related}</h2>
      <div className="tools three">
        {findTool(current).next.map((id) => <ToolCard key={id} id={id} lang={lang} query={query} />)}
      </div>
    </section>
  )
}
