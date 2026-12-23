import type { EffectId, OverlayId, TextPlace, TransitionId, VideoTemplate } from './video-templates'

export type ClipBase = {
  id: string
  url: string
  name: string
  duration: number
  effect: EffectId | 'inherit'
  transition: TransitionId | 'inherit'
}

export type Clip =
  | (ClipBase & { kind: 'image'; element: HTMLImageElement })
  | (ClipBase & { kind: 'video'; element: HTMLVideoElement; trimStart: number; trimEnd: number; sourceDuration: number })

export type Soundtrack = {
  element: HTMLAudioElement
  url: string
  name: string
  volume: number
  fadeIn: number
  fadeOut: number
  loop: boolean
}

export type VideoState = {
  template: VideoTemplate
  clips: Clip[]
  effect: EffectId
  transition: TransitionId
  transDuration: number
  overlay: OverlayId
  textPlace: TextPlace
  colors: [string, string, string]
  badge: string
  headline: string
  subtitle: string
}

export type Span = { start: number; end: number; duration: number; index: number }

export const MIN_CLIP = 0.4
export const MAX_CLIP = 30

const wrap = (ctx: CanvasRenderingContext2D, text: string, max: number) => {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width > max && line) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines.slice(0, 4)
}

function mediaSize(media: Clip['element']) {
  if (media instanceof HTMLVideoElement) return { w: media.videoWidth, h: media.videoHeight }
  return { w: media.naturalWidth, h: media.naturalHeight }
}

function cover(ctx: CanvasRenderingContext2D, media: Clip['element'], width: number, height: number, scale: number, panX: number, panY: number) {
  const { w, h } = mediaSize(media)
  if (!w || !h) return
  const s = Math.max(width / w, height / h) * scale
  const dw = w * s
  const dh = h * s
  ctx.drawImage(media, (width - dw) / 2 + panX * (dw - width) * 0.5, (height - dh) / 2 + panY * (dh - height) * 0.5, dw, dh)
}

function placeholder(ctx: CanvasRenderingContext2D, width: number, height: number, color: string, index: number) {
  ctx.fillStyle = color
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = 'rgba(255,255,255,0.12)'
  ctx.beginPath()
  ctx.arc(width * (0.2 + (index % 3) * 0.25), height * 0.35, width * 0.28, 0, Math.PI * 2)
  ctx.fill()
}

function effectOf(clip: Clip | undefined, state: VideoState): EffectId {
  if (!clip || clip.effect === 'inherit') return state.effect
  return clip.effect
}

function transitionOf(clip: Clip | undefined, state: VideoState): TransitionId {
  if (!clip || clip.transition === 'inherit') return state.transition
  return clip.transition
}

export function clipDuration(clip: Clip) {
  if (clip.kind === 'video') {
    const window = Math.max(MIN_CLIP, clip.trimEnd - clip.trimStart)
    return Math.min(MAX_CLIP, Math.max(MIN_CLIP, Math.min(clip.duration, window)))
  }
  return Math.min(MAX_CLIP, Math.max(MIN_CLIP, clip.duration))
}

export function overlapBetween(from: Clip, to: Clip, state: VideoState) {
  if (transitionOf(from, state) === 'cut') return 0
  const want = Math.max(0, state.transDuration)
  if (want <= 0) return 0
  return Math.min(want, clipDuration(from) * 0.45, clipDuration(to) * 0.45)
}

export function buildTimeline(state: VideoState) {
  const clips = state.clips
  const fallback = Math.max(MIN_CLIP, state.template.beat)
  if (!clips.length) return { spans: [{ start: 0, end: fallback, duration: fallback, index: 0 }], total: fallback }
  let t = 0
  const spans: Span[] = clips.map((clip, index) => {
    if (index > 0) t -= overlapBetween(clips[index - 1], clip, state)
    const duration = clipDuration(clip)
    const start = Math.max(0, t)
    t = start + duration
    return { start, end: t, duration, index }
  })
  return { spans, total: Math.max(MIN_CLIP, t) }
}

export function compositionLength(state: VideoState) {
  return buildTimeline(state).total
}

export function spanAt(spans: Span[], time: number) {
  if (!spans.length) return { span: { start: 0, end: 1, duration: 1, index: 0 }, local: 0 }
  const last = spans[spans.length - 1]
  const t = Math.min(Math.max(0, time), Math.max(0, last.end - 0.0001))
  const span = spans.find((item) => t >= item.start && t < item.end) ?? last
  return { span, local: t - span.start }
}

function motion(effect: EffectId, t: number) {
  const p = Math.min(1, Math.max(0, t))
  if (effect === 'kenburns') return { scale: 1.08 + p * 0.14, panX: p * 0.22, panY: p * 0.1, alpha: 1 }
  if (effect === 'kenburns-out') return { scale: 1.24 - p * 0.14, panX: (1 - p) * 0.18, panY: (1 - p) * 0.08, alpha: 1 }
  if (effect === 'zoom-in') return { scale: 1 + p * 0.2, panX: 0, panY: 0, alpha: 1 }
  if (effect === 'zoom-out') return { scale: 1.2 - p * 0.2, panX: 0, panY: 0, alpha: 1 }
  if (effect === 'pan-left') return { scale: 1.18, panX: -0.4 + p * 0.8, panY: 0, alpha: 1 }
  if (effect === 'pan-right') return { scale: 1.18, panX: 0.4 - p * 0.8, panY: 0, alpha: 1 }
  if (effect === 'pulse') return { scale: 1.04 + Math.sin(p * Math.PI) * 0.1, panX: 0, panY: 0, alpha: 1 }
  if (effect === 'rise') return { scale: 1.12, panX: 0, panY: 0.22 - p * 0.44, alpha: Math.min(1, 0.4 + p * 1.6) }
  return { scale: 1, panX: 0, panY: 0, alpha: 1 }
}

function mixTransition(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  transition: TransitionId,
  amount: number,
  drawNext: () => void,
) {
  const a = Math.min(1, Math.max(0, amount))
  if (a <= 0 || transition === 'cut') return
  ctx.save()
  if (transition === 'fade' || transition === 'dissolve') {
    ctx.globalAlpha = transition === 'dissolve' ? a * a * (3 - 2 * a) : a
    drawNext()
  } else if (transition === 'flash') {
    ctx.globalAlpha = a
    drawNext()
    ctx.globalAlpha = a * (1 - a) * 1.5
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, width, height)
  } else if (transition === 'slide') {
    ctx.beginPath()
    ctx.rect(width * (1 - a), 0, width * a, height)
    ctx.clip()
    ctx.translate(-width * (1 - a), 0)
    drawNext()
  } else if (transition === 'slide-up') {
    ctx.beginPath()
    ctx.rect(0, height * (1 - a), width, height * a)
    ctx.clip()
    ctx.translate(0, -height * (1 - a))
    drawNext()
  } else if (transition === 'wipe') {
    ctx.beginPath()
    ctx.rect(0, 0, width * a, height)
    ctx.clip()
    drawNext()
  } else if (transition === 'wipe-up') {
    ctx.beginPath()
    ctx.rect(0, height * (1 - a), width, height * a)
    ctx.clip()
    drawNext()
  } else if (transition === 'zoom') {
    ctx.globalAlpha = a
    ctx.translate(width / 2, height / 2)
    ctx.scale(1.28 - a * 0.28, 1.28 - a * 0.28)
    ctx.translate(-width / 2, -height / 2)
    drawNext()
  } else {
    if (a < 0.5) {
      ctx.fillStyle = `rgba(0,0,0,${a * 2})`
      ctx.fillRect(0, 0, width, height)
    } else {
      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, width, height)
      ctx.globalAlpha = (a - 0.5) * 2
      drawNext()
    }
  }
  ctx.restore()
}

function drawOverlay(ctx: CanvasRenderingContext2D, width: number, height: number, overlay: OverlayId) {
  if (overlay === 'none') return
  if (overlay === 'bars') {
    const bar = Math.round(height * 0.11)
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, width, bar)
    ctx.fillRect(0, height - bar, width, bar)
    return
  }
  if (overlay === 'vignette') {
    const g = ctx.createRadialGradient(width / 2, height / 2, width * 0.18, width / 2, height / 2, width * 0.78)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(1, 'rgba(0,0,0,0.62)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, width, height)
    return
  }
  const g = ctx.createLinearGradient(0, 0, 0, height)
  if (overlay === 'light') {
    g.addColorStop(0, 'rgba(0,0,0,0.08)')
    g.addColorStop(0.55, 'rgba(0,0,0,0.02)')
    g.addColorStop(1, 'rgba(0,0,0,0.42)')
  } else {
    g.addColorStop(0, 'rgba(0,0,0,0.18)')
    g.addColorStop(0.45, 'rgba(0,0,0,0.05)')
    g.addColorStop(1, 'rgba(0,0,0,0.72)')
  }
  ctx.fillStyle = g
  ctx.fillRect(0, 0, width, height)
}

function drawClipVisual(ctx: CanvasRenderingContext2D, width: number, height: number, state: VideoState, clip: Clip | undefined, local: number, duration: number, index: number) {
  const effect = effectOf(clip, state)
  const move = motion(effect, duration ? local / duration : 0)
  ctx.save()
  ctx.globalAlpha = move.alpha
  if (clip) cover(ctx, clip.element, width, height, move.scale, move.panX, move.panY)
  else placeholder(ctx, width, height, state.colors[index % 2], index)
  ctx.restore()
}

export function sourceTime(clip: Clip, local: number) {
  if (clip.kind !== 'video') return 0
  const window = Math.max(MIN_CLIP, clip.trimEnd - clip.trimStart)
  const shown = clipDuration(clip)
  const into = shown > window ? local % window : Math.min(local, window - 0.04)
  return Math.min(clip.sourceDuration - 0.04, Math.max(0, clip.trimStart + Math.max(0, into)))
}

export function drawVideoFrame(ctx: CanvasRenderingContext2D, width: number, height: number, state: VideoState, time: number) {
  const { spans, total } = buildTimeline(state)
  const t = ((time % total) + total) % total
  const active = spans.filter((span, i) => t >= span.start && (i === spans.length - 1 ? t <= span.end : t < span.end))
  const hits = active.length ? active : [spans[spans.length - 1]]
  const outgoing = hits[0]
  const incoming = hits.find((span) => span.index === outgoing.index + 1)

  ctx.fillStyle = state.colors[0]
  ctx.fillRect(0, 0, width, height)
  drawClipVisual(ctx, width, height, state, state.clips[outgoing.index], t - outgoing.start, outgoing.duration, outgoing.index)

  if (incoming) {
    const length = outgoing.end - incoming.start
    const amount = length > 0 ? (t - incoming.start) / length : 0
    mixTransition(ctx, width, height, transitionOf(state.clips[outgoing.index], state), amount, () => {
      drawClipVisual(ctx, width, height, state, state.clips[incoming.index], t - incoming.start, incoming.duration, incoming.index)
    })
  }

  drawOverlay(ctx, width, height, state.overlay)
  drawTitles(ctx, width, height, state)
}

function drawTitles(ctx: CanvasRenderingContext2D, width: number, height: number, state: VideoState) {
  const pad = Math.round(width * 0.07)
  const bar = state.overlay === 'bars' ? Math.round(height * 0.11) : 0
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.fillStyle = state.colors[1]

  if (state.badge) {
    ctx.font = `700 ${Math.round(width * 0.032)}px system-ui, sans-serif`
    const label = state.badge.toUpperCase()
    const tw = ctx.measureText(label).width
    const bh = Math.round(width * 0.055)
    const bw = tw + 28
    const bx = pad
    const by = pad * 1.15 + (state.textPlace === 'top' ? bar : 0)
    ctx.beginPath()
    if (typeof ctx.roundRect === 'function') ctx.roundRect(bx, by, bw, bh, 999)
    else ctx.rect(bx, by, bw, bh)
    ctx.fill()
    ctx.fillStyle = state.colors[0]
    ctx.fillText(label, pad + 14, by + Math.round(width * 0.01))
  }

  ctx.fillStyle = state.colors[2]
  ctx.font = `800 ${Math.round(width * 0.078)}px system-ui, sans-serif`
  const lines = wrap(ctx, state.headline, width - pad * 2)
  const lineH = Math.round(width * 0.09)
  const subH = state.subtitle ? Math.round(width * 0.1) : 0
  const block = lines.length * lineH + subH
  let y = height - pad - Math.round(width * 0.11) - block - bar
  if (state.textPlace === 'center') y = Math.round((height - block) / 2)
  if (state.textPlace === 'top') y = pad * 1.2 + Math.round(width * 0.08) + bar
  for (const line of lines) {
    ctx.fillText(line, pad, y)
    y += lineH
  }
  if (state.subtitle) {
    ctx.font = `600 ${Math.round(width * 0.038)}px system-ui, sans-serif`
    ctx.globalAlpha = 0.92
    for (const line of wrap(ctx, state.subtitle, width - pad * 2)) {
      ctx.fillText(line, pad, y)
      y += Math.round(width * 0.048)
    }
    ctx.globalAlpha = 1
  }
}

export function audioGain(time: number, total: number, track: Soundtrack) {
  let gain = track.volume
  if (track.fadeIn > 0 && time < track.fadeIn) gain *= Math.max(0, time / track.fadeIn)
  if (track.fadeOut > 0 && time > total - track.fadeOut) gain *= Math.max(0, (total - time) / track.fadeOut)
  return Math.min(1, Math.max(0, gain))
}

export type Mixer = {
  resume: () => Promise<void>
  setGain: (el: HTMLMediaElement, value: number) => void
  addMic: (stream: MediaStream) => void
  capture: () => MediaStream
  close: () => void
}

export function createMixer(): Mixer {
  let ctx: AudioContext | null = null
  let dest: MediaStreamAudioDestinationNode | null = null
  let mic: MediaStreamAudioSourceNode | null = null
  const gains = new WeakMap<HTMLMediaElement, GainNode>()

  const ensure = () => {
    if (!ctx) {
      ctx = new AudioContext()
      dest = ctx.createMediaStreamDestination()
    }
    return ctx
  }

  return {
    async resume() {
      const ac = ensure()
      if (ac.state === 'suspended') await ac.resume()
    },
    setGain(el, value) {
      const ac = ensure()
      let gain = gains.get(el)
      if (!gain) {
        const src = ac.createMediaElementSource(el)
        gain = ac.createGain()
        src.connect(gain)
        gain.connect(dest!)
        gain.connect(ac.destination)
        gains.set(el, gain)
      }
      gain.gain.value = Math.min(1, Math.max(0, value))
    },
    addMic(stream) {
      if (!stream.getAudioTracks().length) return
      const ac = ensure()
      try { mic?.disconnect() } catch { /* déjà coupé */ }
      mic = ac.createMediaStreamSource(stream)
      mic.connect(dest!)
    },
    capture() {
      ensure()
      return dest!.stream
    },
    close() {
      try { mic?.disconnect() } catch { /* déjà coupé */ }
      mic = null
      void ctx?.close()
      ctx = null
      dest = null
    },
  }
}

/** MP4 d’abord (Instagram, WhatsApp, téléphone), WebM seulement si le navigateur ne sait pas enregistrer en MP4. */
export function pickRecorderMimes(audio = false) {
  const list = audio
    ? [
        'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
        'video/mp4;codecs=avc1.4D401F,mp4a.40.2',
        'video/mp4;codecs=avc1,mp4a.40.2',
        'video/mp4',
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
      ]
    : [
        'video/mp4;codecs=avc1.42E01E',
        'video/mp4;codecs=avc1.4D401F',
        'video/mp4;codecs=avc1',
        'video/mp4',
        'video/webm;codecs=vp9',
        'video/webm;codecs=vp8',
        'video/webm',
      ]
  return list.filter((item) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(item))
}

export function pickRecorderMime(audio = false) {
  return pickRecorderMimes(audio)[0] ?? ''
}

export function openRecorder(stream: MediaStream, audio = false) {
  const options = { videoBitsPerSecond: 5_000_000 }
  for (const mime of pickRecorderMimes(audio)) {
    try {
      return { recorder: new MediaRecorder(stream, { ...options, mimeType: mime }), mime }
    } catch {
      // Type annoncé comme supporté, mais l’enregistrement est refusé : on essaie le suivant.
    }
  }
  const recorder = new MediaRecorder(stream, options)
  return { recorder, mime: recorder.mimeType || pickRecorderMime(audio) }
}

export function extensionFor(mime: string) {
  const type = mime.split(';')[0].trim().toLowerCase()
  return type.includes('mp4') || type.includes('mpeg') || type.includes('quicktime') ? 'mp4' : 'webm'
}

export function newId() {
  return `c${Math.random().toString(36).slice(2, 10)}`
}
