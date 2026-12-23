export const networks = ['Instagram', 'YouTube', 'TikTok', 'Facebook', 'LinkedIn', 'X'] as const
export type Network = (typeof networks)[number]
export type Size = { fr: string; en: string; width: number; height: number; use: 'post' | 'story' | 'thumbnail' | 'cover' }

const story = (fr: string, en: string): Size => ({ fr, en, width: 1080, height: 1920, use: 'story' })

/** Limites de caractères (légende, bio) et dimensions d'image par réseau. */
export const networkMeta: Record<Network, { caption: number; bio: number; sizes: Size[] }> = {
  Instagram: {
    caption: 2200,
    bio: 150,
    sizes: [
      { fr: 'Portrait 4:5', en: 'Portrait 4:5', width: 1080, height: 1350, use: 'post' },
      { fr: 'Carré', en: 'Square', width: 1080, height: 1080, use: 'post' },
      story('Story / Reel', 'Story / Reel'),
    ],
  },
  YouTube: {
    caption: 5000,
    bio: 1000,
    sizes: [
      { fr: 'Miniature', en: 'Thumbnail', width: 1280, height: 720, use: 'thumbnail' },
      story('Short', 'Short'),
      { fr: 'Bannière', en: 'Banner', width: 2560, height: 1440, use: 'cover' },
    ],
  },
  TikTok: { caption: 2200, bio: 80, sizes: [story('Vidéo verticale', 'Vertical video')] },
  Facebook: {
    caption: 5000,
    bio: 101,
    sizes: [
      { fr: 'Publication', en: 'Post', width: 1200, height: 630, use: 'post' },
      { fr: 'Carré', en: 'Square', width: 1080, height: 1080, use: 'post' },
      story('Story', 'Story'),
      { fr: 'Couverture', en: 'Cover', width: 1640, height: 624, use: 'cover' },
    ],
  },
  LinkedIn: {
    caption: 3000,
    bio: 220,
    sizes: [
      { fr: 'Publication', en: 'Post', width: 1200, height: 627, use: 'post' },
      { fr: 'Carré', en: 'Square', width: 1080, height: 1080, use: 'post' },
      { fr: 'Bannière', en: 'Banner', width: 1584, height: 396, use: 'cover' },
    ],
  },
  X: {
    caption: 280,
    bio: 160,
    sizes: [
      { fr: 'Publication', en: 'Post', width: 1600, height: 900, use: 'post' },
      { fr: 'En-tête', en: 'Header', width: 1500, height: 500, use: 'cover' },
    ],
  },
}

export function toNetwork(value: string | null): Network | null {
  return networks.find((item) => item === value) ?? null
}
