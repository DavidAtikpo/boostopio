import { box, type LiveLayout, type Rect } from './live-layouts'

export type LiveMedia =
  | { id: string; kind: 'image'; element: HTMLImageElement; url: string; name: string }
  | { id: string; kind: 'video'; element: HTMLVideoElement; url: string; name: string }

export type DrawnSlot = { rect: Rect; media: LiveMedia | null; active?: boolean }

export type LiveState = {
  layout: LiveLayout
  camera: HTMLVideoElement | null
  slots: DrawnSlot[]
  colors: [string, string, string]
  badge: string
  headline: string
  mirror: boolean
  radius: number
  dim: number
}

function sourceSize(media: CanvasImageSource) {
  if (media instanceof HTMLVideoElement) return { w: media.videoWidth, h: media.videoHeight }
  if (media instanceof HTMLImageElement) return { w: media.naturalWidth, h: media.naturalHeight }
  return { w: 0, h: 0 }
}

function fillCover(
  ctx: CanvasRenderingContext2D,
  media: CanvasImageSource,
  x: number,
  y: number,
  w: number,
  h: number,
  mirror = false,
) {
  const { w: sw, h: sh } = sourceSize(media)
  if (!sw || !sh || w <= 0 || h <= 0) return
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  if (mirror) {
    ctx.translate(x + w, y)
    ctx.scale(-1, 1)
    x = 0
    y = 0
  }
  const s = Math.max(w / sw, h / sh)
  const dw = sw * s
  const dh = sh * s
  ctx.drawImage(media, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh)
  ctx.restore()
}

function roundSlot(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, radius)
  else ctx.rect(x, y, w, h)
}

function drawSlot(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  rect: Rect,
  media: LiveMedia | null,
  colors: [string, string, string],
  radius: number,
  active: boolean,
) {
  const { x, y, w, h } = box(rect, width, height)
  ctx.save()
  roundSlot(ctx, x, y, w, h, radius)
  ctx.clip()
  ctx.fillStyle = media ? '#0b1226' : 'rgba(11, 18, 38, 0.42)'
  ctx.fillRect(x, y, w, h)
  if (media) fillCover(ctx, media.element, x, y, w, h)
  else {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'
    ctx.setLineDash([12, 10])
    ctx.lineWidth = Math.max(2, Math.round(width * 0.004))
    ctx.strokeRect(x + 16, y + 16, w - 32, h - 32)
    ctx.setLineDash([])
  }
  ctx.restore()
  ctx.save()
  roundSlot(ctx, x, y, w, h, radius)
  ctx.strokeStyle = active ? '#ffffff' : colors[1]
  ctx.lineWidth = Math.max(active ? 6 : 3, Math.round(width * (active ? 0.009 : 0.006)))
  ctx.stroke()
  ctx.restore()
}

export function hitSlot(slots: { rect: Rect }[], width: number, height: number, x: number, y: number) {
  for (let i = slots.length - 1; i >= 0; i -= 1) {
    const frame = box(slots[i].rect, width, height)
    if (x >= frame.x && x <= frame.x + frame.w && y >= frame.y && y <= frame.y + frame.h) return i
  }
  return -1
}

export function drawLiveFrame(ctx: CanvasRenderingContext2D, width: number, height: number, state: LiveState) {
  const { layout, camera, slots, colors, badge, headline, mirror, radius, dim } = state
  ctx.fillStyle = colors[0]
  ctx.fillRect(0, 0, width, height)

  const cam = box(layout.camera, width, height)
  ctx.save()
  roundSlot(ctx, cam.x, cam.y, cam.w, cam.h, slots.length ? Math.round(width * 0.012) : 0)
  ctx.clip()
  ctx.fillStyle = '#111827'
  ctx.fillRect(cam.x, cam.y, cam.w, cam.h)
  if (camera) fillCover(ctx, camera, cam.x, cam.y, cam.w, cam.h, mirror)
  if (dim > 0) {
    ctx.fillStyle = `rgba(0,0,0,${dim})`
    ctx.fillRect(cam.x, cam.y, cam.w, cam.h)
  }
  ctx.restore()

  for (const slot of slots) drawSlot(ctx, width, height, slot.rect, slot.media, colors, radius, Boolean(slot.active))

  const pad = Math.round(width * 0.045)
  if (badge) {
    ctx.font = `700 ${Math.round(width * 0.028)}px system-ui, sans-serif`
    const label = badge.toUpperCase()
    const tw = ctx.measureText(label).width
    const bh = Math.round(width * 0.048)
    const bx = pad
    const by = pad
    ctx.fillStyle = colors[1]
    ctx.beginPath()
    if (typeof ctx.roundRect === 'function') ctx.roundRect(bx, by, tw + 24, bh, 999)
    else ctx.rect(bx, by, tw + 24, bh)
    ctx.fill()
    ctx.fillStyle = colors[0]
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.fillText(label, bx + 12, by + Math.round(width * 0.01))
  }
  if (headline) {
    ctx.fillStyle = colors[2]
    ctx.font = `800 ${Math.round(width * 0.042)}px system-ui, sans-serif`
    ctx.textAlign = 'left'
    ctx.textBaseline = 'bottom'
    ctx.fillText(headline, pad, height - pad)
  }
}
