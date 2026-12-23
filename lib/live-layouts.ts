export type Rect = { x: number; y: number; w: number; h: number }

export type LiveLayout = {
  id: string
  pro?: boolean
  advanced?: boolean
  camera: Rect
  slots: Rect[]
  fr: string
  en: string
}

export const MAX_SLOTS = 4

export const liveLayouts: LiveLayout[] = [
  {
    id: 'solo',
    camera: { x: 0, y: 0, w: 1, h: 1 },
    slots: [],
    fr: 'Caméra seule',
    en: 'Camera only',
  },
  {
    id: 'left',
    camera: { x: 0.5, y: 0.07, w: 0.46, h: 0.86 },
    slots: [{ x: 0.04, y: 0.07, w: 0.43, h: 0.86 }],
    fr: 'Média à gauche',
    en: 'Media on the left',
  },
  {
    id: 'right',
    camera: { x: 0.04, y: 0.07, w: 0.46, h: 0.86 },
    slots: [{ x: 0.53, y: 0.07, w: 0.43, h: 0.86 }],
    fr: 'Média à droite',
    en: 'Media on the right',
  },
  {
    id: 'pip',
    pro: true,
    camera: { x: 0, y: 0, w: 1, h: 1 },
    slots: [{ x: 0.62, y: 0.58, w: 0.34, h: 0.36 }],
    fr: 'Incrustation',
    en: 'Picture-in-picture',
  },
  {
    id: 'stack',
    pro: true,
    camera: { x: 0.08, y: 0.52, w: 0.84, h: 0.42 },
    slots: [{ x: 0.08, y: 0.06, w: 0.84, h: 0.42 }],
    fr: 'Haut / bas',
    en: 'Stacked',
  },
  {
    id: 'dual',
    pro: true,
    camera: { x: 0.08, y: 0.52, w: 0.84, h: 0.42 },
    slots: [
      { x: 0.04, y: 0.05, w: 0.44, h: 0.42 },
      { x: 0.52, y: 0.05, w: 0.44, h: 0.42 },
    ],
    fr: 'Deux visuels',
    en: 'Two visuals',
  },
  {
    id: 'advanced',
    pro: true,
    advanced: true,
    camera: { x: 0, y: 0, w: 1, h: 1 },
    slots: [{ x: 0.58, y: 0.1, w: 0.36, h: 0.52 }],
    fr: 'Personnalisé',
    en: 'Custom',
  },
]

export const findLiveLayout = (id: string) => liveLayouts.find((item) => item.id === id) ?? liveLayouts[0]

export function box(rect: Rect, width: number, height: number) {
  return {
    x: Math.round(rect.x * width),
    y: Math.round(rect.y * height),
    w: Math.round(rect.w * width),
    h: Math.round(rect.h * height),
  }
}

export function clampRect(rect: Rect): Rect {
  const w = Math.min(0.88, Math.max(0.12, rect.w))
  const h = Math.min(0.88, Math.max(0.12, rect.h))
  return {
    w,
    h,
    x: Math.min(Math.max(0.01, rect.x), 1 - w - 0.01),
    y: Math.min(Math.max(0.01, rect.y), 1 - h - 0.01),
  }
}

const extras: Rect[] = [
  { x: 0.58, y: 0.08, w: 0.36, h: 0.4 },
  { x: 0.06, y: 0.08, w: 0.36, h: 0.4 },
  { x: 0.58, y: 0.52, w: 0.36, h: 0.4 },
  { x: 0.06, y: 0.52, w: 0.36, h: 0.4 },
]

export function nextSlotRect(used: Rect[]) {
  const free = extras.find((rect) => !used.some((item) => Math.abs(item.x - rect.x) < 0.04 && Math.abs(item.y - rect.y) < 0.04))
  return clampRect(free ?? extras[used.length % extras.length])
}
