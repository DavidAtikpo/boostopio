import type { Metadata } from 'next'
import CreatorApp from '@/components/creator-app'
import JsonLd from '@/components/json-ld'
import { faqJsonLd, organizationJsonLd, siteDescription, siteTitle, softwareJsonLd, websiteJsonLd } from '@/lib/site'

export const metadata: Metadata = {
  title: { absolute: siteTitle },
  description: siteDescription,
  alternates: { canonical: '/' },
}

export default function HomePage() {
  return (
    <>
      <JsonLd data={[websiteJsonLd(), organizationJsonLd(), softwareJsonLd(), faqJsonLd()]} />
      <CreatorApp route="home" />
    </>
  )
}
