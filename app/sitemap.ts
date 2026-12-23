import type { MetadataRoute } from 'next'
import { pageUrl, publicPaths } from '@/lib/site'

const legal = new Set(['/conditions', '/confidentialite', '/rgpd'])

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  return publicPaths.map((path) => ({
    url: pageUrl(path),
    lastModified: now,
    changeFrequency: path === '/' ? 'weekly' : legal.has(path) ? 'yearly' : 'monthly',
    priority: path === '/' ? 1 : path === '/pro' ? 0.7 : path === '/contact' ? 0.4 : legal.has(path) ? 0.3 : 0.8,
  }))
}
