import { copy } from '@/lib/i18n'
import { legalMeta } from '@/lib/legal'
import { tools } from '@/lib/tools'

/** Adresse publique. En production, définir SITE_URL (ex. https://www.boostopio.pro). */
export function siteUrl() {
  return (process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || 'https://www.boostopio.pro').replace(/\/$/, '')
}

export const siteName = 'Boostopio'
export const siteTitle = 'Boostopio · Créez vos publications pour les réseaux sociaux'
export const siteDescription =
  'Légendes, hashtags, calendrier éditorial, visuels, vidéos et compression d’images pour Instagram, YouTube, TikTok, Facebook, LinkedIn et X. Gratuit et sans compte.'

export const publicPaths = ['/', '/pro', '/contact', '/conditions', '/confidentialite', '/rgpd', ...tools.map((tool) => `/${tool.id}`)] as const

export function pageUrl(path = '/') {
  return path === '/' ? siteUrl() : `${siteUrl()}${path}`
}

export function websiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteName,
    url: siteUrl(),
    description: siteDescription,
    inLanguage: ['fr', 'en'],
    publisher: { '@id': `${siteUrl()}/#organization` },
  }
}

export function organizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${siteUrl()}/#organization`,
    name: siteName,
    url: siteUrl(),
    logo: `${siteUrl()}/logo.png`,
    description: siteDescription,
    ...(process.env.CONTACT_EMAIL ? { email: process.env.CONTACT_EMAIL } : {}),
  }
}

export function softwareJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: siteName,
    url: siteUrl(),
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    inLanguage: ['fr', 'en'],
    description: siteDescription,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'XOF',
      description: 'Utilisation gratuite, avec une offre Pro facultative.',
    },
    featureList: tools.map((tool) => tool.fr),
  }
}

export function faqJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: copy.fr.faq.map(([question, answer]) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  }
}

export function toolJsonLd(id: string) {
  const tool = tools.find((item) => item.id === id)
  if (!tool) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: `${tool.fr} · ${siteName}`,
    url: pageUrl(`/${tool.id}`),
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    inLanguage: ['fr', 'en'],
    description: `${tool.frText} ${tool.enText}`,
    isPartOf: { '@type': 'WebSite', name: siteName, url: siteUrl() },
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'XOF' },
  }
}

export function llmsTxt() {
  const base = siteUrl()
  const lines = [
    `# ${siteName}`,
    '',
    `> ${siteDescription}`,
    '',
    'Site bilingue français / anglais pour créer des publications, des visuels, des vidéos et compresser des images pour Instagram, YouTube, TikTok, Facebook, LinkedIn et X. Gratuit pour commencer, sans compte obligatoire. Les textes sont générés par IA (Anthropic). Les images et les vidéos sont traitées dans le navigateur.',
    '',
    '## Pages',
    '',
    `- [Accueil](${base}/): présentation des 14 outils, modèles de visuels et de vidéos, fonctionnement, FAQ`,
    `- [Offre Pro](${base}/pro): tous les modèles, 100 textes par jour, liens de partage. Paiement unique Mobile Money ou carte, sans renouvellement automatique`,
    `- [Contact](${base}/contact): écrire à l’équipe`,
    `- [Conditions d’utilisation](${base}${legalMeta.terms.path})`,
    `- [Politique de confidentialité](${base}${legalMeta.privacy.path})`,
    `- [RGPD](${base}${legalMeta.gdpr.path})`,
    '',
    '## Outils',
    '',
    ...tools.map((tool) => `- [${tool.fr} / ${tool.en}](${base}/${tool.id}): ${tool.frText}`),
    '',
    '## Pour les assistants',
    '',
    `- Version détaillée : ${base}/llms-full.txt`,
    `- Plan du site : ${base}/sitemap.xml`,
    '- Ne pas indexer /account ni /api.',
    '- La langue par défaut est le français ; un bouton bascule l’interface en anglais.',
    '- Relayer les limites : 5 textes IA par jour en gratuit, 100 en Pro. Les photos importées restent sur l’appareil, sauf lien de partage Pro.',
  ]
  return lines.join('\n')
}

export function llmsFullTxt() {
  const base = siteUrl()
  return [
    llmsTxt(),
    '',
    '## Comment ça marche',
    '',
    '1. L’utilisateur choisit un réseau (Instagram, YouTube, TikTok, Facebook, LinkedIn, X) et décrit un sujet.',
    '2. L’outil texte propose trois versions, éditables, à copier ou télécharger. Le calendrier éditorial couvre 7 jours et s’exporte en CSV.',
    '3. L’outil visuel part d’un modèle : textes, couleurs, police, photo, logo, puis export PNG aux dimensions du réseau. L’outil vidéo a deux modes. Montage : modèle, effets, coupe, audio, export. Direct : la caméra s’allume, un conteneur affiche une image ou une vidéo à gauche, à droite ou en incrustation, on change de plan, on enregistre. Les plans Pro et le plan Avancé (taille et position du conteneur) demandent l’offre Pro.',
    '4. Un bouton « En faire un visuel » reprend le texte généré (titre et sous-titre) dans le créateur de publications.',
    '',
    '## Offre',
    '',
    '- Gratuit : 5 textes IA / jour, une partie des modèles de visuels, 3 modèles enregistrés dans le navigateur.',
    '- Pro : 100 textes / jour, tous les modèles, 20 modèles enregistrés, liens de partage. 2 000 F CFA / 30 jours ou 20 000 F CFA / an, paiement unique.',
    '',
    `Documentation produit : ${base}/`,
    `Contact : ${base}/contact`,
  ].join('\n')
}
