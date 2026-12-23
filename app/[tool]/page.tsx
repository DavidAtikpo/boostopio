import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import CreatorApp from '@/components/creator-app'
import JsonLd from '@/components/json-ld'
import { siteName, toolJsonLd } from '@/lib/site'
import { tools } from '@/lib/tools'

type Props = { params: Promise<{ tool: string }> }

export function generateStaticParams() {
  return tools.map((tool) => ({ tool: tool.id }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tool: id } = await params
  const tool = tools.find((item) => item.id === id)
  if (!tool) return { robots: { index: false } }
  const description = `${tool.frText} Outil gratuit en ligne pour Instagram, TikTok, Facebook, LinkedIn, YouTube et X.`
  return {
    title: tool.fr,
    description,
    keywords: [tool.fr, tool.en, 'réseaux sociaux', 'Instagram', 'TikTok', 'gratuit'],
    alternates: { canonical: `/${tool.id}` },
    openGraph: { title: `${tool.fr} · ${siteName}`, description, url: `/${tool.id}`, type: 'website', locale: 'fr_FR' },
    twitter: { card: 'summary_large_image', title: `${tool.fr} · ${siteName}`, description },
  }
}

export default async function ToolPage({ params }: Props) {
  const { tool: id } = await params
  const tool = tools.find((item) => item.id === id)
  if (!tool) notFound()
  return (
    <>
      <JsonLd data={toolJsonLd(tool.id)!} />
      <CreatorApp route={tool.id} />
    </>
  )
}
