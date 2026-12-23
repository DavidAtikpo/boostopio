import Link from 'next/link'
import { AlignLeft, CalendarDays, Clapperboard, FileArchive, Film, Hash, Image as Picture, Lightbulb, type LucideIcon, PencilLine, Scaling, Smartphone, SquarePlay, Type, UserRound } from 'lucide-react'
import type { Lang } from '@/lib/i18n'
import { findTool, type ToolId } from '@/lib/tools'

export const icons: Record<ToolId, LucideIcon> = {
  caption: AlignLeft, hashtags: Hash, ideas: Lightbulb, planner: CalendarDays, post: Picture, thumbnail: SquarePlay, story: Smartphone, video: Film,
  resize: Scaling, script: Clapperboard, youtube: Type, bio: UserRound, rewrite: PencilLine, compress: FileArchive,
}

export default function ToolCard({ id, lang, query = '' }: { id: ToolId; lang: Lang; query?: string }) {
  const tool = findTool(id)
  const Icon = icons[id]
  return (
    <Link className={`tool ${tool.family}`} href={`/${id}${query}`}>
      <span className="tool-icon"><Icon size={20} aria-hidden /></span>
      <span>
        <strong>{tool[lang]}</strong>
        <small>{lang === 'fr' ? tool.frText : tool.enText}</small>
      </span>
    </Link>
  )
}
