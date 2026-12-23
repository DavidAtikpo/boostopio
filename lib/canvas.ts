export const textSlots = ['badge', 'highlight', 'headline', 'subtitle', 'footer'] as const
export type TextSlot = (typeof textSlots)[number]
export type Slot = TextSlot | 'photo' | 'logo'
export type Texts = Partial<Record<TextSlot, string>>
/** Décalage en fraction du visuel, et facteur de taille. */
export type Move = { x: number; y: number; s: number }
export type Moves = Partial<Record<Slot, Move>>
/** Zone occupée par un élément, en fractions du visuel. */
export type Box = { slot: Slot; x: number; y: number; w: number; h: number; /** Recadrage réellement appliqué à la photo. */ pan?: { x: number; y: number } }

export const fontIds = ['modern', 'impact', 'elegant', 'friendly'] as const
export type FontId = (typeof fontIds)[number]
export type Sample = 'person' | 'product' | 'food' | 'scene'
export type Colors = [bg: string, accent: string, text: string]

export type VisualState = {
  layout: LayoutId
  texts: Texts
  colors: Colors
  font: FontId
  /** Voile posé sur les photos en pleine page. */
  overlay: number
  sample: Sample
  image: HTMLImageElement | null
  logo: HTMLImageElement | null
  moves: Moves
}

const fontMeta: Record<FontId, { variable: string; weight: number; leading: number; size?: number; upper?: boolean }> = {
  modern: { variable: '--font-head', weight: 800, leading: 1.07 },
  impact: { variable: '--font-impact', weight: 400, leading: 1.2, upper: true },
  elegant: { variable: '--font-elegant', weight: 600, leading: 1.12, size: 1.18 },
  friendly: { variable: '--font-friendly', weight: 700, leading: 1.06, size: 1.06 },
}

function families(font: FontId) {
  const root = getComputedStyle(document.documentElement)
  const read = (name: string) => root.getPropertyValue(name).trim() || 'sans-serif'
  return { head: read(fontMeta[font].variable), body: read('--font-body') }
}

export function loadFonts(font: FontId) {
  const { head, body } = families(font)
  return Promise.all([`${fontMeta[font].weight} 40px ${head}`, `500 40px ${body}`, `700 40px ${body}`].map((name) => document.fonts.load(name)))
}

type Ctx = CanvasRenderingContext2D
type Area = { x: number; y: number; w: number; h: number }

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const mix = (a: string, b: string, t: number) => {
  const to = channels(b)
  return `#${channels(a).map((v, i) => Math.round(v + (to[i] - v) * t).toString(16).padStart(2, '0')).join('')}`
}
const alpha = (hex: string, a: number) => `rgba(${channels(hex).join(',')},${Math.min(1, Math.max(0, a))})`
const luminance = (hex: string) => {
  const [r, g, b] = channels(hex).map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return r * 0.2126 + g * 0.7152 + b * 0.0722
}
const contrast = (a: string, b: string) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (high + 0.05) / (low + 0.05)
}
/** Encre lisible sur un fond donné ; le blanc est préféré sur les couleurs vives (textes grands ou gras). */
const ink = (on: string) => (contrast(on, '#ffffff') >= 3.2 ? '#ffffff' : '#0b1226')

type Look = 'plain' | 'pill' | 'button' | 'mark' | 'numbers' | 'checks' | 'options' | 'table'
type Item = {
  slot: TextSlot
  /** Taille en centièmes du plus petit côté. */
  size: number
  look?: Look
  gap?: number
  head?: boolean
  weight?: number
  upper?: boolean
  color?: string
  /** Couleur de fond des pastilles, boutons et surlignages. */
  on?: string
}
type Measured = { slot: TextSlot; gap: number; w: number; h: number; fits: boolean; draw: (x: number, y: number) => void }

function createPen(ctx: Ctx, state: VisualState) {
  const { width: W, height: H } = ctx.canvas
  const u = Math.min(W, H) / 100
  const story = H / W > 1.7
  const wide = W / H > 1.25
  const strip = W / H > 2.2
  const [bg, accent, text] = state.colors
  const meta = fontMeta[state.font]
  const family = families(state.font)
  const boxes: Box[] = []
  // En story, l'application masque le haut et le bas de l'écran.
  const padY = story ? H * 0.13 : 8 * u
  const area: Area = { x: 8 * u, y: padY, w: W - 16 * u, h: H - padY * 2 }

  /** Dessine un élément modifiable en appliquant le déplacement choisi par l'utilisateur. */
  function element(slot: Slot, x: number, y: number, w: number, h: number, draw: () => void) {
    const { x: dx, y: dy, s } = state.moves[slot] ?? { x: 0, y: 0, s: 1 }
    const cx = x + w / 2
    const cy = y + h / 2
    ctx.save()
    ctx.translate(cx + dx * W, cy + dy * H)
    ctx.scale(s, s)
    ctx.translate(-cx, -cy)
    draw()
    ctx.restore()
    boxes.push({ slot, x: (cx + dx * W - (w * s) / 2) / W, y: (cy + dy * H - (h * s) / 2) / H, w: (w * s) / W, h: (h * s) / H })
  }

  function rect(x: number, y: number, w: number, h: number, fill: string | CanvasGradient, radius = 0) {
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, radius)
    ctx.fill()
  }

  function disc(x: number, y: number, r: number, fill: string) {
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  function ring(x: number, y: number, r: number, stroke: string, line: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(-0.5)
    ctx.strokeStyle = stroke
    ctx.lineWidth = line
    ctx.beginPath()
    ctx.ellipse(0, 0, r, r * 0.54, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  /** Illustration aux couleurs du modèle, en attendant la photo de l'utilisateur. */
  function illustrate({ x, y, w, h }: Area, deep = false) {
    const s = Math.min(w, h)
    const cx = x + w / 2
    const light = deep ? mix(bg, accent, 0.8) : mix(accent, '#ffffff', 0.72)
    const back = deep ? mix(bg, '#ffffff', 0.16) : mix(accent, '#ffffff', 0.45)
    rect(x, y, w, h, back)
    if (state.sample === 'scene') {
      disc(x + w * (deep ? 0.84 : 0.7), y + h * (deep ? 0.19 : 0.34), s * (deep ? 0.1 : 0.17), light)
      const hill = (top: number, lift: number, fill: string) => {
        ctx.fillStyle = fill
        ctx.beginPath()
        ctx.moveTo(x, y + h)
        ctx.lineTo(x, y + h * top)
        ctx.bezierCurveTo(x + w * 0.3, y + h * (top - lift), x + w * 0.55, y + h * (top + lift), x + w, y + h * (top - lift * 0.6))
        ctx.lineTo(x + w, y + h)
        ctx.fill()
      }
      hill(0.58, 0.16, deep ? mix(bg, '#ffffff', 0.25) : mix(back, accent, 0.45))
      hill(0.7, -0.12, deep ? mix(bg, '#ffffff', 0.09) : mix(accent, '#0b1226', 0.2))
      hill(0.84, 0.1, deep ? mix(bg, '#000000', 0.15) : mix(accent, '#0b1226', 0.5))
      return
    }
    disc(cx, y + h * 0.52, s * 0.42, deep ? light : mix(back, light, 0.6))
    if (state.sample === 'person') {
      const base = y + h
      const p = Math.max(s, h * 0.8)
      const cloth = mix(accent, '#0b1226', 0.12)
      disc(cx, base - p * 0.6, p * 0.225, '#2b1a14')
      rect(cx - p * 0.07, base - p * 0.5, p * 0.14, p * 0.26, '#7d4e33', p * 0.04)
      ctx.fillStyle = cloth
      ctx.beginPath()
      ctx.moveTo(cx - p * 0.36, base)
      ctx.bezierCurveTo(cx - p * 0.36, base - p * 0.26, cx - p * 0.2, base - p * 0.3, cx - p * 0.09, base - p * 0.32)
      ctx.quadraticCurveTo(cx, base - p * 0.22, cx + p * 0.09, base - p * 0.32)
      ctx.bezierCurveTo(cx + p * 0.2, base - p * 0.3, cx + p * 0.36, base - p * 0.26, cx + p * 0.36, base)
      ctx.fill()
      ctx.fillStyle = '#945f40'
      ctx.beginPath()
      ctx.ellipse(cx, base - p * 0.54, p * 0.125, p * 0.155, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#4a2a1c'
      ctx.lineWidth = p * 0.011
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.arc(cx, base - p * 0.51, p * 0.05, 0.35, Math.PI - 0.35)
      ctx.stroke()
      disc(cx - p * 0.05, base - p * 0.56, p * 0.011, '#2b1a14')
      disc(cx + p * 0.05, base - p * 0.56, p * 0.011, '#2b1a14')
    } else if (state.sample === 'product') {
      const top = y + h * 0.52 - s * 0.12
      ctx.strokeStyle = mix(accent, '#0b1226', 0.55)
      ctx.lineWidth = s * 0.028
      ctx.beginPath()
      ctx.arc(cx, top, s * 0.13, Math.PI, 0)
      ctx.stroke()
      ctx.fillStyle = mix(accent, '#0b1226', 0.12)
      ctx.beginPath()
      ctx.moveTo(cx - s * 0.22, top)
      ctx.lineTo(cx + s * 0.22, top)
      ctx.lineTo(cx + s * 0.27, top + s * 0.38)
      ctx.quadraticCurveTo(cx, top + s * 0.43, cx - s * 0.27, top + s * 0.38)
      ctx.fill()
      rect(cx - s * 0.232, top, s * 0.464, s * 0.1, mix(accent, '#0b1226', 0.32), s * 0.02)
      disc(cx, top + s * 0.1, s * 0.026, light)
    } else {
      const cy = y + h * 0.52
      disc(cx, cy, s * 0.36, '#ffffff')
      disc(cx, cy, s * 0.27, '#f0ebe2')
      disc(cx - s * 0.07, cy - s * 0.05, s * 0.13, '#e9a13b')
      disc(cx + s * 0.09, cy - s * 0.06, s * 0.1, '#5e8c4a')
      disc(cx + s * 0.04, cy + s * 0.09, s * 0.115, '#c8472f')
      disc(cx - s * 0.1, cy + s * 0.1, s * 0.06, '#7fab63')
      for (const [a, r] of [[0.4, 0.2], [2.2, 0.21], [4.4, 0.2]]) disc(cx + Math.cos(a) * s * r, cy + Math.sin(a) * s * r, s * 0.014, '#5e8c4a')
    }
  }

  /** Photo cadrée dans une forme ; la déplacer revient à la recadrer, jamais à découvrir un vide. */
  function photo(frame: Area, shape?: () => void, deep = false, subject = frame) {
    const { x, y, w, h } = frame
    ctx.save()
    ctx.beginPath()
    if (shape) shape()
    else ctx.rect(x, y, w, h)
    ctx.clip()
    const { image } = state
    let shift: Box['pan']
    if (image) {
      const move = state.moves.photo ?? { x: 0, y: 0, s: 1 }
      const ratio = Math.max(w / image.naturalWidth, h / image.naturalHeight) * Math.max(1, move.s)
      const iw = image.naturalWidth * ratio
      const ih = image.naturalHeight * ratio
      const pan = (value: number, room: number) => Math.min(room, Math.max(-room, value))
      const px = pan(move.x * W, (iw - w) / 2)
      const py = pan(move.y * H, (ih - h) / 2)
      shift = { x: px / W, y: py / H }
      ctx.drawImage(image, x + (w - iw) / 2 + px, y + (h - ih) / 2 + py, iw, ih)
    } else {
      rect(x, y, w, h, mix(bg, '#ffffff', 0.16))
      illustrate(subject, deep)
    }
    ctx.restore()
    boxes.push({ slot: 'photo', x: x / W, y: y / H, w: w / W, h: h / H, pan: shift })
  }

  function backdrop(fade: 'full' | 'bottom' | 'left') {
    photo({ x: 0, y: 0, w: W, h: H }, undefined, fade !== 'bottom', fade === 'left' && wide ? { x: W * 0.5, y: 0, w: W * 0.5, h: H } : undefined)
    if (fade === 'full') rect(0, 0, W, H, alpha(bg, state.image ? state.overlay + 0.2 : state.overlay * 0.5))
    else {
      const shade = fade === 'bottom' ? ctx.createLinearGradient(0, H * 0.2, 0, H * 0.92) : ctx.createLinearGradient(W * 0.2, 0, W * 0.85, 0)
      shade.addColorStop(0, alpha(bg, fade === 'left' ? state.overlay + 0.5 : 0))
      shade.addColorStop(fade === 'bottom' ? 0.55 : 0.5, alpha(bg, fade === 'left' ? state.overlay + 0.25 : state.overlay + 0.3))
      shade.addColorStop(1, alpha(bg, fade === 'left' ? 0 : state.overlay + 0.55))
      rect(0, 0, W, H, shade)
    }
  }

  function wrap(value: string, max: number) {
    const lines: string[] = []
    for (const part of value.split('\n')) {
      let line = ''
      for (const word of part.split(/[ \t]+/).filter(Boolean)) {
        const next = line ? `${line} ${word}` : word
        if (line && ctx.measureText(next).width > max) {
          lines.push(line)
          line = word
        } else line = next
      }
      if (line) lines.push(line)
    }
    return lines
  }

  /** Répartit un titre sur des lignes de longueur voisine, sans mot seul à la fin. */
  function balance(value: string, max: number) {
    const lines = wrap(value, max)
    if (lines.length < 2) return lines
    let low = Math.max(...value.split(/\s+/).map((word) => ctx.measureText(word).width))
    let high = max
    for (let i = 0; i < 8 && low < high; i++) {
      const middle = (low + high) / 2
      if (wrap(value, middle).length > lines.length) low = middle
      else high = middle
    }
    return wrap(value, high)
  }

  function measure(item: Item, k: number, max: number, center: boolean): Measured {
    const { slot, look = 'plain', color = text, on = accent } = item
    const isHead = item.head ?? (slot === 'headline' || slot === 'highlight')
    const upper = item.upper ?? (isHead && meta.upper)
    // La ponctuation double et les unités ne passent jamais seules à la ligne.
    const raw = (state.texts[slot] ?? '').trim().replace(/[ \t]+(?=[?!:;%€»])/g, '\u00a0').replace(/(\d)[ \t]+(?=(h|F|FCFA|min|kg|g|cm|m)(?![\p{L}]))/gu, '$1\u00a0')
    const value = upper ? raw.toLocaleUpperCase() : raw
    const weight = isHead ? meta.weight : (item.weight ?? (look === 'pill' || look === 'button' ? 700 : 500))
    const leading = isHead ? meta.leading : 1.3
    let size = item.size * u * k * (strip ? 1.55 : story ? 1.14 : 1) * (isHead ? (meta.size ?? 1) : 1)
    const use = (px = size, bold = weight) => { ctx.font = `${bold} ${px}px ${isHead ? family.head : family.body}` }
    const width = (line: string) => ctx.measureText(line).width
    const rows = value.split('\n').map((row) => row.trim()).filter(Boolean)
    // Centre la hauteur des capitales dans la ligne, quelle que soit la police.
    const put = (line: string, x: number, top: number, height: number, fill: string) => {
      ctx.fillStyle = fill
      ctx.fillText(line, x, top + (height + ctx.measureText('H').actualBoundingBoxAscent) / 2)
    }
    const gap = (item.gap ?? 3) * u * k
    use()

    if (look === 'pill' || look === 'button') {
      const line = value.replace(/\s+/g, ' ')
      const side = look === 'pill' ? 0.95 : 1.25
      const room = width(line) + side * 2 * size
      if (room > max) size *= max / room
      use()
      const w = Math.min(max, width(line) + side * 2 * size)
      const h = size * (look === 'pill' ? 2.05 : 2.7)
      return { slot, gap, w, h, fits: true, draw: (x, y) => { rect(x, y, w, h, on, look === 'pill' ? h / 2 : size * 0.55); use(); put(line, x + side * size, y, h, ink(on)) } }
    }

    if (look === 'mark') {
      const side = size * 0.24
      const lines = balance(value, max - side * 2)
      const h = size * (meta.upper ? 1.3 : 1.24)
      const widths = lines.map(width)
      return {
        slot, gap, w: Math.max(0, ...widths) + side * 2, h: lines.length * h, fits: widths.every((w) => w <= max - side * 2),
        draw: (x, y) => { use(); lines.forEach((line, i) => { rect(x, y + i * h, widths[i] + side * 2, h + 1, on); put(line, x + side, y + i * h, h, ink(on)) }) },
      }
    }

    if (look === 'numbers' || look === 'checks') {
      const dot = size * 1.9
      const step = size * 0.75
      const blocks = rows.map((row) => { const lines = wrap(row, max - dot - size * 0.8); return { lines, h: Math.max(dot, lines.length * size * leading) } })
      return {
        slot, gap, w: max, h: blocks.reduce((sum, block) => sum + block.h + step, -step),
        fits: blocks.every((block) => block.lines.every((line) => width(line) <= max - dot - size * 0.8)),
        draw: (x, y) => {
          let top = y
          blocks.forEach((block, index) => {
            disc(x + dot / 2, top + dot / 2, dot / 2, on)
            if (look === 'numbers') {
              use(size, 700)
              const n = String(index + 1)
              put(n, x + (dot - width(n)) / 2, top, dot, ink(on))
            } else {
              ctx.strokeStyle = ink(on)
              ctx.lineWidth = size * 0.2
              ctx.lineCap = ctx.lineJoin = 'round'
              ctx.beginPath()
              ctx.moveTo(x + dot * 0.3, top + dot * 0.52)
              ctx.lineTo(x + dot * 0.44, top + dot * 0.66)
              ctx.lineTo(x + dot * 0.7, top + dot * 0.36)
              ctx.stroke()
            }
            use()
            const offset = (block.h - block.lines.length * size * leading) / 2
            block.lines.forEach((line, i) => put(line, x + dot + size * 0.8, top + offset + i * size * leading, size * leading, color))
            top += block.h + step
          })
        },
      }
    }

    if (look === 'options') {
      const h = size * 2.9
      const step = size * 0.8
      return {
        slot, gap, w: max, h: rows.length * (h + step) - step, fits: rows.every((row) => width(row) <= max - size * 2),
        draw: (x, y) => rows.forEach((row, i) => {
          const fill = i % 2 ? on : text
          rect(x, y + i * (h + step), max, h, fill, h * 0.28)
          use()
          put(row, x + (max - width(row)) / 2, y + i * (h + step), h, ink(fill))
        }),
      }
    }

    if (look === 'table') {
      const h = size * 2.15
      const cells = rows.map((row) => row.split(/\s*[:|]\s+(.*)/).slice(0, 2))
      return {
        slot, gap, w: max, h: rows.length * h, fits: cells.every(([a, b = '']) => width(a) + width(b) + size <= max),
        draw: (x, y) => cells.forEach(([label, detail = ''], i) => {
          rect(x, y + (i + 1) * h - 0.2 * u, max, 0.2 * u, alpha(color, 0.28))
          use(size, 700)
          put(label, x, y + i * h, h, color)
          use()
          put(detail, x + max - width(detail), y + i * h, h, color)
        }),
      }
    }

    const lines = (isHead || center ? balance : wrap)(value, max)
    const h = size * leading
    const widths = lines.map(width)
    const w = Math.max(0, ...widths)
    return { slot, gap, w, h: lines.length * h, fits: w <= max, draw: (x, y) => { use(); lines.forEach((line, i) => put(line, center ? x + (w - widths[i]) / 2 : x, y + i * h, h, color)) } }
  }

  /** Empile les textes non vides dans une zone, en réduisant l'ensemble jusqu'à ce que tout tienne. */
  function stack(zone: Area, items: Item[], { v = 'start', center = false }: { v?: 'start' | 'center' | 'end'; center?: boolean } = {}) {
    const present = items.filter((item) => state.texts[item.slot]?.trim())
    if (!present.length) return { top: v === 'end' ? zone.y + zone.h : zone.y, bottom: zone.y }
    let blocks: Measured[] = []
    let total = 0
    for (let k = 1; k > 0.12; k *= 0.96) {
      blocks = present.map((item) => measure(item, k, zone.w, center))
      total = blocks.reduce((sum, block, index) => sum + block.h + (index ? block.gap : 0), 0)
      if (total <= zone.h && blocks.every((block) => block.fits)) break
    }
    const top = v === 'end' ? zone.y + zone.h - total : v === 'center' ? zone.y + (zone.h - total) / 2 : zone.y
    let y = top
    blocks.forEach((block, index) => {
      if (index) y += block.gap
      const x = center ? zone.x + (zone.w - block.w) / 2 : zone.x
      element(block.slot, x, y, block.w, block.h, () => block.draw(x, y))
      y += block.h
    })
    return { top, bottom: y }
  }

  /** Place le logo dans un coin et rend la zone restante, pour que le texte ne passe pas dessous. */
  function logo(zone: Area = area, side: 'right' | 'left' | 'center' = 'right'): Area {
    const { logo: mark } = state
    if (!mark) return zone
    const h = (strip ? 20 : 12) * u
    const ratio = Math.min(Math.min(30 * u, zone.w * 0.6) / mark.naturalWidth, h / mark.naturalHeight)
    const w = mark.naturalWidth * ratio
    const x = side === 'left' ? zone.x : side === 'center' ? zone.x + (zone.w - w) / 2 : zone.x + zone.w - w
    element('logo', x, zone.y, w, mark.naturalHeight * ratio, () => ctx.drawImage(mark, x, zone.y, w, mark.naturalHeight * ratio))
    return strip ? { ...zone, w: zone.w - w - 4 * u } : { ...zone, y: zone.y + h + 3 * u, h: zone.h - h - 3 * u }
  }

  const has = (slot: TextSlot) => Boolean(state.texts[slot]?.trim())

  return { boxes, has, ctx, W, H, u, story, wide, strip, area, bg, accent, text, rect, disc, ring, photo, backdrop, stack, logo }
}

type Pen = ReturnType<typeof createPen>

const layouts = {
  /** Grand titre et anneau inspiré du logo. */
  statement(p: Pen) {
    const { u } = p
    p.rect(0, 0, p.W, p.H, p.bg)
    p.ring(p.W * 0.92, p.H * (p.story ? 0.16 : 0.1), 50 * u, p.accent, 5.5 * u)
    const zone = p.logo()
    const texts: Item[] = [{ slot: 'headline', size: p.wide ? 15 : 13 }, { slot: 'subtitle', size: 4.8, gap: 3.5 }, { slot: 'footer', size: 3.6, weight: 700, color: p.accent, gap: 4 }]
    const w = p.wide ? zone.w * 0.74 : zone.w
    if (p.strip) return void p.stack({ ...zone, w }, [{ slot: 'badge', size: 4.4, look: 'pill' }, ...texts], { v: 'center' })
    const badge = p.stack({ ...zone, h: 9 * u }, [{ slot: 'badge', size: 3.6, look: 'pill' }])
    const from = Math.max(badge.bottom, zone.y) + 5 * u
    const { top } = p.stack({ ...zone, w, y: from, h: zone.y + zone.h - from }, texts, { v: 'end' })
    p.rect(zone.x, top - 3.2 * u, 12 * u, 1.2 * u, p.accent)
  },

  /** Photo pleine page, texte en bas. */
  editorial(p: Pen) {
    p.backdrop('bottom')
    const zone = p.logo()
    const badge = p.stack({ ...zone, h: 9 * p.u }, [{ slot: 'badge', size: 3.6, look: 'pill' }])
    const from = Math.max(badge.bottom, zone.y) + 4 * p.u
    p.stack({ ...zone, w: p.wide ? zone.w * 0.72 : zone.w, y: from, h: zone.y + zone.h - from }, [
      { slot: 'headline', size: p.wide ? 13 : 11.5 }, { slot: 'subtitle', size: 4.4 }, { slot: 'footer', size: 3.8, look: 'button', gap: 5 },
    ], { v: 'end' })
  },

  /** Photo pleine page, texte centré dans un cadre fin. */
  cinema(p: Pen) {
    const { u } = p
    p.backdrop('full')
    p.ctx.strokeStyle = alpha(p.text, 0.75)
    p.ctx.lineWidth = 0.35 * u
    const inset = 4.5 * u
    p.ctx.strokeRect(inset, inset, p.W - inset * 2, p.H - inset * 2)
    const zone = p.logo({ ...p.area, x: 12 * u, w: p.W - 24 * u, y: p.area.y + 3 * u, h: p.area.h - 6 * u }, 'center')
    p.stack(zone, [
      { slot: 'badge', size: 3.3, weight: 700, upper: true, color: p.accent }, { slot: 'headline', size: p.wide ? 16 : 13, gap: 4 }, { slot: 'subtitle', size: 4.3, gap: 4 }, { slot: 'footer', size: 3.4, weight: 700, gap: 6 },
    ], { v: 'center', center: true })
  },

  /** Moitié photo, moitié texte. */
  split(p: Pen) {
    const { u, W, H } = p
    p.rect(0, 0, W, H, p.bg)
    const texts: Item[] = [
      { slot: 'badge', size: 3.4, weight: 700, upper: true, color: p.accent }, { slot: 'headline', size: p.wide ? 14 : 9.5, gap: 2.5 }, { slot: 'subtitle', size: p.wide ? 5 : 4, gap: 3 }, { slot: 'footer', size: 3.6, look: 'button', gap: 5 },
    ]
    if (p.wide) {
      const cut = W * (p.strip ? 0.62 : 0.54)
      p.photo({ x: cut, y: 0, w: W - cut, h: H })
      const zone = p.logo({ ...p.area, w: cut - p.area.x - 6 * u }, p.strip ? 'right' : 'left')
      p.stack(zone, texts, { v: 'center' })
    } else {
      const cut = H * 0.52
      p.photo({ x: 0, y: 0, w: W, h: cut })
      p.logo()
      p.rect(8 * u, cut - 0.8 * u, 18 * u, 1.6 * u, p.accent)
      p.stack({ ...p.area, y: cut + 6 * u, h: p.area.y + p.area.h - cut - 6 * u }, texts, { v: 'center' })
    }
  },

  /** Remise ou prix en très grand. */
  offer(p: Pen) {
    const { u, W, H } = p
    p.rect(0, 0, W, H, p.bg)
    p.disc(W * (p.wide ? 0.24 : 0.86), H * (p.wide ? 0.5 : 0.3), (p.wide ? 58 : 52) * u, mix(p.bg, p.accent, 0.16))
    const band = p.has('footer') ? (p.story ? H * 0.2 : (p.strip ? 20 : 14) * u) : 0
    p.rect(0, H - band, W, band, p.accent)
    p.stack({ x: p.area.x, y: H - band, w: p.area.w, h: p.story ? band * 0.55 : band }, [{ slot: 'footer', size: p.strip ? 6 : 4.2, weight: 700, color: ink(p.accent) }], { v: 'center' })
    const zone = p.logo({ ...p.area, h: H - band - p.area.y - 5 * u })
    if (p.wide) {
      p.stack({ ...zone, w: p.area.w * 0.46 }, [{ slot: 'highlight', size: 40, color: p.accent }], { v: 'center' })
      p.stack({ ...zone, x: p.area.x + p.area.w * 0.52, w: zone.w - p.area.w * 0.52 }, [
        { slot: 'badge', size: 3.8, look: 'pill', on: p.text }, { slot: 'headline', size: 11, gap: 4 }, { slot: 'subtitle', size: 4.6 },
      ], { v: 'center' })
    } else {
      p.stack(zone, [
        { slot: 'badge', size: 3.6, look: 'pill', on: p.text }, { slot: 'highlight', size: 36, color: p.accent, gap: 4 }, { slot: 'headline', size: 10, gap: 2 }, { slot: 'subtitle', size: 4.4, gap: 3 },
      ], { v: 'center' })
    }
  },

  /** Photo sous une arche, texte centré. */
  arch(p: Pen) {
    const { u, W, H, ctx } = p
    p.rect(0, 0, W, H, p.bg)
    const draw = (x: number, y: number, w: number, h: number) => {
      const shape = (d: number) => () => { ctx.roundRect(x - d, y - d, w + d * 2, h + d * 2, [w / 2 + d, w / 2 + d, 1.5 * u, 1.5 * u]) }
      ctx.strokeStyle = p.accent
      ctx.lineWidth = 0.4 * u
      ctx.beginPath()
      shape(2.2 * u)()
      ctx.stroke()
      p.photo({ x, y, w, h }, shape(0))
    }
    const texts: Item[] = [{ slot: 'badge', size: 3.2, weight: 700, upper: true, color: p.accent }, { slot: 'headline', size: p.wide ? 12 : 9.5, gap: 2.5 }, { slot: 'subtitle', size: 4, gap: 2.5 }, { slot: 'footer', size: 3.3, look: 'pill', gap: 4 }]
    if (p.wide) {
      const w = H * 0.62
      draw(W - w - 12 * u, 11 * u, w, H - 19 * u)
      p.stack(p.logo({ ...p.area, w: W - w - 28 * u }, 'left'), texts, { v: 'center' })
    } else {
      const h = p.area.h * (p.story ? 0.56 : 0.54)
      const w = Math.min(W * 0.6, h * 0.8)
      draw((W - w) / 2, p.area.y + 2 * u, w, h)
      p.logo()
      p.stack({ ...p.area, y: p.area.y + h + 7 * u, h: p.area.h - h - 7 * u }, texts, { v: 'center', center: true })
    }
  },

  /** Billet avec talon de date. */
  ticket(p: Pen) {
    const { u, W, H, ctx } = p
    p.rect(0, 0, W, H, p.bg)
    p.ring(W * 0.06, H * 0.95, 46 * u, mix(p.bg, p.accent, 0.35), 4 * u)
    p.ring(W * 0.97, H * 0.06, 40 * u, mix(p.bg, p.accent, 0.35), 4 * u)
    const zone = p.logo(p.area, 'center')
    const paper = p.text
    const dark = ink(paper)
    const cut = p.wide ? zone.w * 0.34 : zone.h * 0.36
    const r = 3.2 * u
    p.rect(zone.x, zone.y, zone.w, zone.h, paper, r)
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(zone.x, zone.y, zone.w, zone.h, r)
    ctx.clip()
    p.rect(zone.x, zone.y, p.wide ? cut : zone.w, p.wide ? zone.h : cut, p.accent)
    ctx.restore()
    ctx.save()
    ctx.strokeStyle = alpha(dark, 0.45)
    ctx.lineWidth = 0.5 * u
    ctx.setLineDash([1.6 * u, 1.6 * u])
    ctx.beginPath()
    if (p.wide) { ctx.moveTo(zone.x + cut, zone.y + r * 2); ctx.lineTo(zone.x + cut, zone.y + zone.h - r * 2) }
    else { ctx.moveTo(zone.x + r * 2, zone.y + cut); ctx.lineTo(zone.x + zone.w - r * 2, zone.y + cut) }
    ctx.stroke()
    ctx.restore()
    for (const end of [0, 1]) p.disc(p.wide ? zone.x + cut : zone.x + end * zone.w, p.wide ? zone.y + end * zone.h : zone.y + cut, r, p.bg)
    const g = 6 * u
    const stub: Area = p.wide ? { x: zone.x + g, y: zone.y + g, w: cut - g * 2, h: zone.h - g * 2 } : { x: zone.x + g, y: zone.y + g, w: zone.w - g * 2, h: cut - g * 2 }
    p.stack(stub, [{ slot: 'badge', size: 3.6, weight: 700, upper: true, color: ink(p.accent) }, { slot: 'highlight', size: 22, color: ink(p.accent), gap: 2 }], { v: 'center', center: true })
    const main: Area = p.wide ? { x: zone.x + cut + g, y: zone.y + g, w: zone.w - cut - g * 2, h: zone.h - g * 2 } : { x: zone.x + g, y: zone.y + cut + g, w: zone.w - g * 2, h: zone.h - cut - g * 2 }
    p.stack(main, [{ slot: 'headline', size: 10.5, color: dark }, { slot: 'subtitle', size: 4.3, color: dark, gap: 3.5 }, { slot: 'footer', size: 3.6, look: 'button', on: p.bg, gap: 5 }], { v: 'center' })
  },

  /** Citation avec grand guillemet. */
  quote(p: Pen) {
    const { u } = p
    p.rect(0, 0, p.W, p.H, p.bg)
    const zone = p.logo()
    const size = p.strip ? 0 : 34 * u
    p.ctx.fillStyle = p.accent
    p.ctx.font = `800 ${size}px Georgia, serif`
    if (size) p.ctx.fillText('“', zone.x - 1.5 * u, zone.y + size * 0.72)
    const top = zone.y + size * 0.42
    p.stack({ ...zone, y: top, h: zone.y + zone.h - top }, [
      { slot: 'headline', size: p.wide ? 13 : 11 }, { slot: 'subtitle', size: 4.4, weight: 700, color: p.accent, gap: 6 }, { slot: 'footer', size: 3.6, gap: 1 },
    ], { v: 'center' })
  },

  /** Avis client sur une carte, avec portrait rond. */
  review(p: Pen) {
    const { u, W, H, ctx } = p
    p.rect(0, 0, W, H, p.bg)
    p.disc(W, 0, 46 * u, p.accent)
    p.disc(0, H, 30 * u, mix(p.bg, p.accent, 0.5))
    const zone = p.logo()
    const face = (p.wide ? 26 : 24) * u
    const h = Math.min(zone.h - face / 2, (p.story ? 108 : 100) * u)
    const card: Area = { x: zone.x, y: zone.y + (zone.h - h + face / 2) / 2, w: zone.w, h }
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,.18)'
    ctx.shadowBlur = 5 * u
    ctx.shadowOffsetY = 1.5 * u
    p.rect(card.x, card.y, card.w, card.h, p.text, 4 * u)
    ctx.restore()
    const dark = ink(p.text)
    const cx = p.wide ? card.x + 22 * u : W / 2
    p.disc(cx, card.y, face / 2 + 1.3 * u, p.text)
    p.photo({ x: cx - face / 2, y: card.y - face / 2, w: face, h: face }, () => ctx.arc(cx, card.y, face / 2, 0, Math.PI * 2))
    p.stack({ x: card.x + 8 * u, y: card.y + face / 2 + 4 * u, w: card.w - 16 * u, h: card.h - face / 2 - 11 * u }, [
      { slot: 'highlight', size: 6.5, head: false, weight: 700, color: mix(p.accent, dark, luminance(p.text) > 0.5 ? 0.12 : 0) }, { slot: 'headline', size: 7.4, color: dark, gap: 3 }, { slot: 'subtitle', size: 4, weight: 700, color: dark, gap: 5 }, { slot: 'footer', size: 3.4, color: dark, gap: 0.8 },
    ], { v: 'center', center: !p.wide })
  },

  /** Conseils numérotés. */
  list(p: Pen) {
    const { u, W, H } = p
    p.rect(0, 0, W, H, p.bg)
    const rows: Item = { slot: 'subtitle', size: 4.6, look: 'numbers', weight: 500, gap: 7 }
    const head: Item[] = [{ slot: 'badge', size: 3.4, look: 'pill' }, { slot: 'headline', size: p.wide ? 12 : 11, gap: 4 }]
    const foot: Item = { slot: 'footer', size: 3.6, weight: 700, color: p.accent, gap: 7 }
    if (p.wide) {
      p.rect(W * 0.47, 0, W, H, mix(p.bg, p.text, 0.08))
      p.stack(p.logo({ ...p.area, w: W * 0.47 - 14 * u }, 'left'), [...head, foot], { v: 'center' })
      p.stack({ ...p.area, x: W * 0.47 + 6 * u, w: W * 0.53 - 14 * u }, [rows], { v: 'center' })
    } else {
      p.rect(0, 0, 2.4 * u, H, p.accent)
      p.stack(p.logo(), [...head, rows, foot], { v: 'center' })
    }
  },

  /** Affiche typographique encadrée. */
  poster(p: Pen) {
    const { u, W, H } = p
    p.rect(0, 0, W, H, p.accent)
    const inset = 4 * u
    p.rect(inset, inset, W - inset * 2, H - inset * 2, p.bg)
    const zone = p.logo({ x: 10 * u, y: Math.max(p.area.y, 10 * u), w: W - 20 * u, h: H - Math.max(p.area.y, 10 * u) * 2 })
    const head = p.stack({ ...zone, h: 9 * u }, [{ slot: 'badge', size: 3.8, weight: 700, upper: true, color: p.accent }])
    const foot = p.stack({ ...zone, y: zone.y + zone.h - 14 * u, h: 14 * u }, [{ slot: 'footer', size: 4, look: 'button' }], { v: 'end' })
    const from = Math.max(head.bottom, zone.y) + 4 * u
    p.stack({ ...zone, w: p.wide ? zone.w * 0.85 : zone.w, y: from, h: foot.top - 5 * u - from }, [{ slot: 'headline', size: p.wide ? 21 : 20 }, { slot: 'subtitle', size: 4.8, gap: 4 }], { v: 'center' })
  },

  /** Produit sur disque de couleur, avec macaron de prix. */
  product(p: Pen) {
    const { u, W, H, ctx } = p
    p.rect(0, 0, W, H, p.bg)
    const r = p.wide ? H * 0.37 : Math.min(W * 0.35, p.area.h * 0.28)
    const cx = p.wide ? W - r - 11 * u : W / 2
    const cy = p.wide ? H / 2 : p.area.y + r + 2 * u
    p.disc(cx + r * 0.14, cy + r * 0.1, r * 1.06, p.accent)
    p.photo({ x: cx - r, y: cy - r, w: r * 2, h: r * 2 }, () => ctx.arc(cx, cy, r, 0, Math.PI * 2))
    const texts: Item[] = [{ slot: 'badge', size: 3.4, weight: 700, upper: true, color: p.accent }, { slot: 'headline', size: p.wide ? 13 : 10, gap: 2 }, { slot: 'subtitle', size: 4.2, gap: 3 }, { slot: 'footer', size: 3.6, look: 'button', gap: 4.5 }]
    if (p.wide) p.stack(p.logo({ ...p.area, w: cx - r - 14 * u }, 'left'), texts, { v: 'center' })
    else {
      p.logo()
      const top = cy + r + 8 * u
      p.stack({ ...p.area, y: top, h: p.area.y + p.area.h - top }, texts, { v: 'center', center: true })
    }
    p.stack({ x: cx + r * (p.wide ? -1.05 : 0.3), y: cy + r * (p.wide ? 0.5 : 0.42), w: r * 0.95, h: r * 0.5 }, [{ slot: 'highlight', size: 8, look: 'mark', on: p.text }], { v: 'center' })
  },

  /** Titre surligné sur photo, pensé pour les miniatures. */
  marker(p: Pen) {
    p.backdrop('left')
    const zone = p.logo()
    p.stack({ ...zone, w: zone.w * (p.wide ? 0.62 : 1) }, [
      { slot: 'badge', size: 4.6, look: 'pill', on: p.text }, { slot: 'headline', size: 21, look: 'mark', gap: 4 }, { slot: 'subtitle', size: 6.4, weight: 700, gap: 4 },
    ], { v: 'center' })
  },

  /** Grand chiffre et photo découpée en biais. */
  number(p: Pen) {
    const { u, W, H, ctx } = p
    p.rect(0, 0, W, H, p.bg)
    const cut = W * 0.58
    const lean = H * 0.16
    ctx.fillStyle = p.accent
    ctx.beginPath()
    ctx.moveTo(cut + lean - 3.5 * u, 0)
    ctx.lineTo(W, 0)
    ctx.lineTo(W, H)
    ctx.lineTo(cut - lean - 3.5 * u, H)
    ctx.fill()
    p.photo({ x: cut - lean, y: 0, w: W - cut + lean, h: H }, () => { ctx.moveTo(cut + lean, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(cut - lean, H); ctx.closePath() })
    p.stack({ ...p.logo({ ...p.area, w: cut - lean - 14 * u }, 'left') }, [
      { slot: 'highlight', size: 50, color: p.accent }, { slot: 'headline', size: 17, gap: 0 }, { slot: 'subtitle', size: 5.4, weight: 700, gap: 3 },
    ], { v: 'center' })
  },

  /** Comparatif : une moitié contre l'autre. */
  versus(p: Pen) {
    const { u, W, H, ctx } = p
    p.rect(0, 0, W, H, p.bg)
    const lean = p.wide ? H * 0.12 : 0
    ctx.fillStyle = p.accent
    ctx.beginPath()
    if (p.wide) { ctx.moveTo(W / 2 + lean, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(W / 2 - lean, H) }
    else { ctx.rect(0, H / 2, W, H / 2) }
    ctx.fill()
    const g = 7 * u
    const half: Area = p.wide ? { x: g, y: 22 * u, w: W / 2 - lean - g * 2 - 6 * u, h: H - 44 * u } : { x: p.area.x, y: p.area.y, w: p.area.w, h: H / 2 - p.area.y - 14 * u }
    p.stack(half, [{ slot: 'headline', size: 19, color: p.text }], { v: 'center', center: true })
    p.stack(p.wide ? { ...half, x: W - half.w - g } : { ...half, y: H / 2 + 14 * u }, [{ slot: 'subtitle', head: true, size: 19, color: ink(p.accent) }], { v: 'center', center: true })
    p.disc(W / 2, H / 2, 13.5 * u, p.text)
    p.stack({ x: W / 2 - 9 * u, y: H / 2 - 9 * u, w: 18 * u, h: 18 * u }, [{ slot: 'highlight', size: 12, color: ink(p.text) }], { v: 'center', center: true })
    p.stack({ x: g, y: 6 * u, w: W / 2 - g, h: 11 * u }, [{ slot: 'badge', size: 4.4, look: 'pill', on: p.text }])
    p.logo({ x: W - g - 30 * u, y: 6 * u, w: 30 * u, h: 12 * u })
  },

  /** Photo dans une carte inclinée, pour les tutoriels. */
  window(p: Pen) {
    const { u, W, H, ctx } = p
    p.rect(0, 0, W, H, p.bg)
    p.disc(W * (p.wide ? 0.8 : 0.5), H * (p.wide ? 0.5 : 0.3), (p.wide ? 56 : 46) * u, mix(p.bg, p.accent, 0.3))
    const w = p.wide ? W * 0.42 : W * 0.76
    const h = p.wide ? H * 0.7 : p.area.h * 0.44
    const x = p.wide ? W - w - 9 * u : (W - w) / 2
    const y = p.wide ? (H - h) / 2 : p.area.y + 4 * u
    ctx.save()
    ctx.translate(x + w / 2, y + h / 2)
    ctx.rotate(0.05)
    ctx.translate(-x - w / 2, -y - h / 2)
    p.rect(x - 1.6 * u, y - 1.6 * u, w + 3.2 * u, h + 3.2 * u, p.text, 4 * u)
    p.photo({ x, y, w, h }, () => ctx.roundRect(x, y, w, h, 2.8 * u))
    ctx.restore()
    const texts: Item[] = [{ slot: 'badge', size: 4.2, look: 'pill' }, { slot: 'headline', size: p.wide ? 15.5 : 11, gap: 4 }, { slot: 'subtitle', size: p.wide ? 5.4 : 4.2, gap: 3.5 }, { slot: 'footer', size: 3.8, weight: 700, color: p.accent, gap: 4 }]
    if (p.wide) p.stack(p.logo({ ...p.area, w: x - p.area.x - 7 * u }, 'left'), texts, { v: 'center' })
    else p.stack({ ...p.area, y: y + h + 9 * u, h: p.area.y + p.area.h - y - h - 9 * u }, texts, { v: 'center' })
  },

  /** Question et réponses au choix. */
  poll(p: Pen) {
    p.backdrop('full')
    const zone = p.logo(p.area, 'center')
    p.stack({ ...zone, x: zone.x + 2 * p.u, w: zone.w - 4 * p.u }, [
      { slot: 'badge', size: 3.8, look: 'pill' }, { slot: 'headline', size: 11.5, gap: 6 }, { slot: 'subtitle', size: 5.2, look: 'options', weight: 700, gap: 9 }, { slot: 'footer', size: 3.8, gap: 7 },
    ], { v: 'center', center: true })
  },

  /** Horaires ou tarifs en tableau. */
  board(p: Pen) {
    const { u, W, H } = p
    p.rect(0, 0, W, H, p.bg)
    const texts: Item[] = [{ slot: 'badge', size: 3.4, weight: 700, upper: true, color: p.accent }, { slot: 'headline', size: p.wide ? 11 : 10.5, gap: 2 }, { slot: 'subtitle', size: 4.3, look: 'table', gap: 4 }, { slot: 'footer', size: 3.6, look: 'button', gap: 6 }]
    if (p.wide) {
      p.photo({ x: 0, y: 0, w: W * 0.36, h: H })
      p.stack(p.logo({ ...p.area, x: W * 0.36 + 7 * u, w: W * 0.64 - 15 * u }), texts, { v: 'center' })
    } else {
      const h = H * (p.story ? 0.34 : 0.3)
      p.photo({ x: 0, y: 0, w: W, h })
      p.logo()
      p.stack({ ...p.area, y: h + 5 * u, h: p.area.y + p.area.h - h - 5 * u }, texts, { v: 'center' })
    }
  },
} satisfies Record<string, (p: Pen) => void>

export type LayoutId = keyof typeof layouts

/** Dessine le visuel et rend la position de chaque élément modifiable, du fond vers le premier plan. */
export function drawVisual(canvas: HTMLCanvasElement, state: VisualState): Box[] {
  const ctx = canvas.getContext('2d')
  if (!ctx) return []
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.imageSmoothingQuality = 'high'
  const pen = createPen(ctx, state)
  layouts[state.layout](pen)
  return pen.boxes
}
