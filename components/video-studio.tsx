'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowDown, ArrowUp, Crown, Download, Music, Pause, Play, Plus, Scissors, Trash2 } from 'lucide-react'
import LiveStudio from '@/components/live-studio'
import { cutCameras } from '@/lib/camera-session'
import Problem from '@/components/problem'
import Related from '@/components/related'
import { useAccount } from '@/components/account-provider'
import { copy, type ErrorKey, type Lang } from '@/lib/i18n'
import { downloadBlob } from '@/lib/image'
import { findTool } from '@/lib/tools'
import {
  audioGain,
  buildTimeline,
  clipDuration,
  compositionLength,
  createMixer,
  drawVideoFrame,
  extensionFor,
  MIN_CLIP,
  newId,
  openRecorder,
  sourceTime,
  spanAt,
  type Clip,
  type Mixer,
  type Soundtrack,
  type VideoState,
} from '@/lib/video-engine'
import {
  effectIds,
  overlayIds,
  textPlaces,
  transitionIds,
  videoFormats,
  videoTemplates,
  type EffectId,
  type OverlayId,
  type TextPlace,
  type TransitionId,
  type VideoFormat,
  type VideoTemplate,
} from '@/lib/video-templates'

const accept = 'image/png,image/jpeg,image/webp,video/mp4,video/webm,video/quicktime'
const palettes: [string, string, string][] = [
  ['#001034', '#FF7300', '#FFFFFF'],
  ['#111111', '#FF7300', '#FFFFFF'],
  ['#24124D', '#FF5C8A', '#FFFFFF'],
  ['#0F5C4D', '#FFD166', '#FFFFFF'],
  ['#B3122B', '#FFD23F', '#FFFFFF'],
  ['#0B1226', '#D9B26F', '#F7F2E8'],
]

function isAudioFile(file: File) {
  return file.type.startsWith('audio/') || /\.(mp3|wav|m4a|aac|ogg|oga|weba)$/i.test(file.name)
}

function checkFile(file: File): ErrorKey | null {
  if (!accept.split(',').includes(file.type) && !file.type.startsWith('image/') && !file.type.startsWith('video/')) return 'videoType'
  if (file.size > 80 * 1024 * 1024) return 'videoSize'
  return null
}

function checkAudio(file: File): ErrorKey | null {
  if (!isAudioFile(file)) return 'audioType'
  if (file.size > 40 * 1024 * 1024) return 'audioSize'
  return null
}

function loadClip(file: File, beat: number) {
  const url = URL.createObjectURL(file)
  const id = newId()
  if (file.type.startsWith('video/')) {
    return new Promise<Clip>((resolve, reject) => {
      const element = document.createElement('video')
      element.muted = true
      element.playsInline = true
      element.preload = 'auto'
      element.onloadedmetadata = () => {
        const sourceDuration = Number.isFinite(element.duration) && element.duration > 0 ? element.duration : beat
        const trimEnd = Math.min(sourceDuration, Math.max(MIN_CLIP, Math.min(8, sourceDuration)))
        resolve({
          id, kind: 'video', element, url, name: file.name,
          duration: trimEnd, trimStart: 0, trimEnd, sourceDuration,
          effect: 'inherit', transition: 'inherit',
        })
      }
      element.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('unreadable'))
      }
      element.src = url
    })
  }
  return new Promise<Clip>((resolve, reject) => {
    const element = new Image()
    element.onload = () => resolve({
      id, kind: 'image', element, url, name: file.name,
      duration: beat, effect: 'inherit', transition: 'inherit',
    })
    element.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('unreadable'))
    }
    element.src = url
  })
}

function loadAudio(file: File) {
  const url = URL.createObjectURL(file)
  return new Promise<Soundtrack>((resolve, reject) => {
    const element = document.createElement('audio')
    element.preload = 'auto'
    element.onloadedmetadata = () => resolve({
      element, url, name: file.name, volume: 0.8, fadeIn: 0.4, fadeOut: 0.8, loop: true,
    })
    element.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('unreadable'))
    }
    element.src = url
  })
}

function cloneVideo(clip: Extract<Clip, { kind: 'video' }>): Extract<Clip, { kind: 'video' }> {
  const element = document.createElement('video')
  element.muted = true
  element.playsInline = true
  element.preload = 'auto'
  element.src = clip.url
  return { ...clip, id: newId(), element }
}

function TemplateThumb({ template, lang, width, height }: { template: VideoTemplate; lang: Lang; width: number; height: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    drawVideoFrame(ctx, width, height, {
      template,
      clips: [],
      effect: template.effect,
      transition: template.transition,
      transDuration: template.transDuration,
      overlay: template.overlay,
      textPlace: template.textPlace,
      colors: template.colors,
      badge: template[lang].badge,
      headline: template[lang].name,
      subtitle: template[lang].subtitle,
    }, template.beat * 0.4)
  }, [template, lang, width, height])
  return <canvas ref={ref} width={width} height={height} />
}

export default function VideoStudio({ lang }: { lang: Lang }) {
  const t = copy[lang]
  const v = t.video
  const meta = findTool('video')
  const { pro } = useAccount()
  const [format, setFormat] = useState<VideoFormat>(videoFormats[0])
  const [template, setTemplate] = useState<VideoTemplate>(videoTemplates[0])
  const [clips, setClips] = useState<Clip[]>([])
  const [beat, setBeat] = useState(videoTemplates[0].beat)
  const [effect, setEffect] = useState<EffectId>(videoTemplates[0].effect)
  const [transition, setTransition] = useState<TransitionId>(videoTemplates[0].transition)
  const [transDuration, setTransDuration] = useState(videoTemplates[0].transDuration)
  const [overlay, setOverlay] = useState<OverlayId>(videoTemplates[0].overlay)
  const [textPlace, setTextPlace] = useState<TextPlace>(videoTemplates[0].textPlace)
  const [colors, setColors] = useState<[string, string, string] | null>(null)
  const [badge, setBadge] = useState(videoTemplates[0][lang].badge)
  const [headline, setHeadline] = useState(videoTemplates[0][lang].headline)
  const [subtitle, setSubtitle] = useState(videoTemplates[0][lang].subtitle)
  const [audio, setAudio] = useState<Soundtrack | null>(null)
  const [playing, setPlaying] = useState(false)
  const [busy, setBusy] = useState(false)
  const [time, setTime] = useState(0)
  const [error, setError] = useState<ErrorKey | null>(null)
  const [missing, setMissing] = useState(false)
  const [mode, setMode] = useState<'edit' | 'live'>('edit')
  const canvas = useRef<HTMLCanvasElement>(null)
  const clock = useRef({ origin: 0, offset: 0 })
  const lastUi = useRef(0)
  const recording = useRef(false)
  const playingRef = useRef(false)
  const mixer = useRef<Mixer | null>(null)

  const palette = colors ?? template.colors
  const locked = Boolean(template.pro) && !pro
  const state: VideoState = useMemo(
    () => ({ template, clips, effect, transition, transDuration, overlay, textPlace, colors: palette, badge, headline, subtitle }),
    [template, clips, effect, transition, transDuration, overlay, textPlace, palette, badge, headline, subtitle],
  )
  const { spans, total } = useMemo(() => buildTimeline(state), [state])

  useEffect(() => () => {
    const urls = new Set(clips.map((clip) => clip.url))
    urls.forEach((url) => URL.revokeObjectURL(url))
    if (audio) URL.revokeObjectURL(audio.url)
    mixer.current?.close()
    cutCameras()
  }, [])

  useEffect(() => {
    if (mode !== 'live') cutCameras()
  }, [mode])

  useEffect(() => {
    if (mode !== 'edit') return
    const node = canvas.current
    const ctx = node?.getContext('2d')
    if (!node || !ctx) return
    let frame = 0
    const tick = (now: number) => {
      let tNow = clock.current.offset
      if (playingRef.current) tNow = (now - clock.current.origin) / 1000
      if (playingRef.current && tNow >= total) {
        tNow = total
        clock.current.offset = total
        if (!recording.current) {
          playingRef.current = false
          setPlaying(false)
          setTime(total)
        }
      } else if (playingRef.current && now - lastUi.current > 80) {
        lastUi.current = now
        setTime(tNow)
      }
      clips.forEach((clip, i) => {
        if (clip.kind !== 'video') return
        const video = clip.element
        const hit = spans.find((span) => span.index === i && tNow >= span.start && tNow <= span.end)
        if (hit && playingRef.current) {
          const want = sourceTime(clip, tNow - hit.start)
          if (Math.abs(video.currentTime - want) > 0.3) video.currentTime = want
          if (video.paused) void video.play()
        } else if (!video.paused) video.pause()
      })
      if (audio) {
        const live = playingRef.current
        mixer.current?.setGain(audio.element, live ? audioGain(tNow, total, audio) : 0)
        const srcDur = Number.isFinite(audio.element.duration) ? audio.element.duration : 0
        if (live && srcDur > 0) {
          const want = audio.loop ? tNow % srcDur : Math.min(tNow, Math.max(0, srcDur - 0.05))
          if (Math.abs(audio.element.currentTime - want) > 0.35) audio.element.currentTime = want
          if (audio.element.paused) void audio.element.play()
        } else if (!audio.element.paused) audio.element.pause()
      }
      drawVideoFrame(ctx, node.width, node.height, state, tNow)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [state, total, spans, clips, audio, mode])

  function ensureMixer() {
    if (!mixer.current) mixer.current = createMixer()
    return mixer.current
  }

  async function play() {
    clock.current.origin = performance.now() - Math.min(time, Math.max(0, total - 0.05)) * 1000
    playingRef.current = true
    setPlaying(true)
    if (audio) await ensureMixer().resume()
  }

  function pause() {
    const tNow = playingRef.current ? (performance.now() - clock.current.origin) / 1000 : clock.current.offset
    clock.current.offset = Math.min(total, Math.max(0, tNow))
    setTime(clock.current.offset)
    playingRef.current = false
    setPlaying(false)
    clips.forEach((clip) => { if (clip.kind === 'video') clip.element.pause() })
    audio?.element.pause()
  }

  function seek(value: number) {
    clock.current.offset = value
    clock.current.origin = performance.now() - value * 1000
    setTime(value)
  }

  function choose(next: VideoTemplate) {
    setTemplate(next)
    setBeat(next.beat)
    setEffect(next.effect)
    setTransition(next.transition)
    setTransDuration(next.transDuration)
    setOverlay(next.overlay)
    setTextPlace(next.textPlace)
    setColors(null)
    setBadge(next[lang].badge)
    setHeadline(next[lang].headline)
    setSubtitle(next[lang].subtitle)
    seek(0)
  }

  function patch(index: number, change: Partial<Clip>) {
    setClips((now) => now.map((clip, i) => (i === index ? { ...clip, ...change } as Clip : clip)))
  }

  async function addFiles(list: FileList | File[]) {
    setError(null)
    const incoming = [...list]
    const sounds = incoming.filter(isAudioFile)
    const media = incoming.filter((file) => !isAudioFile(file))
    if (sounds[0]) await addAudio(sounds[0])
    const next: Clip[] = []
    for (const file of media.slice(0, 8 - clips.length)) {
      const problem = checkFile(file)
      if (problem) {
        setError(problem)
        continue
      }
      try {
        next.push(await loadClip(file, beat))
      } catch {
        setError('imageRead')
      }
    }
    if (next.length) {
      setMissing(false)
      setClips((now) => [...now, ...next].slice(0, 8))
    }
  }

  async function addAudio(file: File) {
    const problem = checkAudio(file)
    if (problem) return setError(problem)
    try {
      const track = await loadAudio(file)
      audio?.element.pause()
      if (audio) URL.revokeObjectURL(audio.url)
      setAudio(track)
      ensureMixer()
      await ensureMixer().resume()
    } catch {
      setError('imageRead')
    }
  }

  function removeAudio() {
    audio?.element.pause()
    if (audio) URL.revokeObjectURL(audio.url)
    setAudio(null)
  }

  function removeClip(index: number) {
    setClips((now) => {
      const clip = now[index]
      const rest = now.filter((_, i) => i !== index)
      if (clip && !rest.some((item) => item.url === clip.url)) URL.revokeObjectURL(clip.url)
      return rest
    })
  }

  function moveClip(index: number, dir: -1 | 1) {
    setClips((now) => {
      const dest = index + dir
      if (dest < 0 || dest >= now.length) return now
      const copyList = [...now]
      ;[copyList[index], copyList[dest]] = [copyList[dest], copyList[index]]
      return copyList
    })
  }

  function splitAtPlayhead() {
    const { span, local } = spanAt(spans, time)
    const clip = clips[span.index]
    if (!clip || clips.length >= 8) return
    if (local < 0.2 || local > clipDuration(clip) - 0.2) return
    if (clip.kind === 'image') {
      const left: Clip = { ...clip, id: newId(), duration: local }
      const right: Clip = { ...clip, id: newId(), duration: clipDuration(clip) - local }
      setClips((now) => {
        const next = [...now]
        next.splice(span.index, 1, left, right)
        return next.slice(0, 8)
      })
      return
    }
    const at = sourceTime(clip, local)
    if (at <= clip.trimStart + 0.2 || at >= clip.trimEnd - 0.2) return
    const left: Clip = { ...clip, id: newId(), trimEnd: at, duration: at - clip.trimStart }
    const right = cloneVideo({ ...clip, trimStart: at, duration: clip.trimEnd - at })
    setClips((now) => {
      const next = [...now]
      next.splice(span.index, 1, left, right)
      return next.slice(0, 8)
    })
  }

  async function exportVideo() {
    if (locked) return setError('pro')
    if (!clips.length) {
      setMissing(true)
      return
    }
    setMissing(false)
    if (!canvas.current) return setError('record')
    setBusy(true)
    setError(null)
    recording.current = true
    seek(0)
    await play()
    const visual = canvas.current.captureStream(30)
    const tracks = [...visual.getVideoTracks()]
    if (audio) {
      await ensureMixer().resume()
      const sound = ensureMixer().capture().getAudioTracks()
      tracks.push(...sound)
    }
    const stream = new MediaStream(tracks)
    let recorder: MediaRecorder
    let mime: string
    try {
      ;({ recorder, mime } = openRecorder(stream, Boolean(audio)))
    } catch {
      visual.getVideoTracks().forEach((track) => track.stop())
      recording.current = false
      pause()
      setBusy(false)
      return setError('record')
    }
    const chunks: Blob[] = []
    recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data) }
    try {
      await new Promise<void>((resolve, reject) => {
        recorder.onerror = () => reject(new Error('record'))
        recorder.onstop = () => resolve()
        recorder.start()
        window.setTimeout(() => {
          if (recorder.state !== 'inactive') recorder.stop()
        }, compositionLength(state) * 1000 + 280)
      })
      recording.current = false
      pause()
      const blob = new Blob(chunks, { type: mime.split(';')[0] || mime })
      downloadBlob(blob, `boostopio-video.${extensionFor(blob.type || mime)}`)
    } catch {
      recording.current = false
      pause()
      setError('record')
    } finally {
      visual.getVideoTracks().forEach((track) => track.stop())
      setBusy(false)
    }
  }

  const thumbW = format.id === 'wide' ? 160 : 90
  const thumbH = format.id === 'wide' ? 90 : format.id === 'square' ? 90 : 160
  const canSplit = clips.length > 0 && clips.length < 8

  return (
    <main className="wrap app-page">
      <header className="page-head">
        <h1>{meta[lang]}</h1>
        <p>{lang === 'fr' ? meta.frText : meta.enText}</p>
        <label className="format-pick">{v.format}
          <select value={format.id} onChange={(event) => setFormat(videoFormats.find((item) => item.id === event.target.value) ?? videoFormats[0])}>
            {videoFormats.map((item) => (
              <option key={item.id} value={item.id}>{item[lang]} · {item.width} × {item.height}</option>
            ))}
          </select>
        </label>
        <div className="chips" role="tablist" aria-label={v.modes}>
          <button type="button" className="chip" aria-pressed={mode === 'edit'} onClick={() => setMode('edit')}>{v.modeEdit}</button>
          <button type="button" className="chip" aria-pressed={mode === 'live'} onClick={() => { if (playing) pause(); setMode('live') }}>{v.modeLive}</button>
        </div>
      </header>

      {mode === 'live' ? <LiveStudio lang={lang} format={format} /> : <div className="workspace studio">
        <form className="panel" onSubmit={(event) => event.preventDefault()}>
          <p>{v.tip}</p>
          <div
            className="drop compact"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              void addFiles(event.dataTransfer.files)
            }}
          >
            <strong>{v.drop}</strong>
            <label className="btn">
              <Plus size={16} aria-hidden />{v.add}
              <input type="file" accept={accept} multiple onChange={(event) => { if (event.target.files) void addFiles(event.target.files); event.target.value = '' }} />
            </label>
            <small>{v.hint}</small>
          </div>

          {clips.length > 0 && (
            <div className="clips">
              <strong>{v.clips}</strong>
              {clips.map((clip, index) => (
                <article key={clip.id} className="clip-card">
                  <div className="clip-row">
                    {clip.kind === 'image' ? <img src={clip.url} alt="" /> : <video src={clip.url} muted playsInline />}
                    <span>{clip.name}</span>
                    <button type="button" className="icon-btn" aria-label={v.up} disabled={index === 0} onClick={() => moveClip(index, -1)}><ArrowUp size={16} /></button>
                    <button type="button" className="icon-btn" aria-label={v.down} disabled={index === clips.length - 1} onClick={() => moveClip(index, 1)}><ArrowDown size={16} /></button>
                    <button type="button" className="icon-btn" aria-label={t.visual.remove} onClick={() => removeClip(index)}><Trash2 size={16} /></button>
                  </div>
                  {clip.kind === 'image' ? (
                    <label>{v.duration} ({clipDuration(clip).toFixed(1)} {v.seconds})
                      <input type="range" min={MIN_CLIP} max={12} step={0.1} value={clip.duration} onChange={(event) => patch(index, { duration: Number(event.target.value) })} />
                    </label>
                  ) : (
                    <>
                      <label>{v.trimStart} ({clip.trimStart.toFixed(1)} {v.seconds})
                        <input type="range" min={0} max={Math.max(MIN_CLIP, clip.trimEnd - MIN_CLIP)} step={0.05} value={clip.trimStart} onChange={(event) => {
                          const trimStart = Number(event.target.value)
                          patch(index, { trimStart, duration: clip.trimEnd - trimStart })
                        }} />
                      </label>
                      <label>{v.trimEnd} ({clip.trimEnd.toFixed(1)} {v.seconds})
                        <input type="range" min={Math.min(clip.sourceDuration, clip.trimStart + MIN_CLIP)} max={clip.sourceDuration} step={0.05} value={clip.trimEnd} onChange={(event) => {
                          const trimEnd = Number(event.target.value)
                          patch(index, { trimEnd, duration: trimEnd - clip.trimStart })
                        }} />
                      </label>
                    </>
                  )}
                  <div className="pair">
                    <label>{v.effect}
                      <select value={clip.effect} onChange={(event) => patch(index, { effect: event.target.value as Clip['effect'] })}>
                        <option value="inherit">{v.inherit}</option>
                        {effectIds.map((id) => <option key={id} value={id}>{v.effects[id]}</option>)}
                      </select>
                    </label>
                    <label>{v.transition}
                      <select value={clip.transition} onChange={(event) => patch(index, { transition: event.target.value as Clip['transition'] })}>
                        <option value="inherit">{v.inherit}</option>
                        {transitionIds.map((id) => <option key={id} value={id}>{v.transitions[id]}</option>)}
                      </select>
                    </label>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div
            className="drop compact"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              const file = [...event.dataTransfer.files].find(isAudioFile)
              if (file) void addAudio(file)
              else setError('audioType')
            }}
          >
            <strong>{v.audio}</strong>
            {audio ? (
              <div className="audio-row">
                <Music size={16} aria-hidden />
                <span>{audio.name}</span>
                <button type="button" className="text-link" onClick={removeAudio}>{v.removeAudio}</button>
              </div>
            ) : (
              <label className="btn ghost">
                <Music size={16} aria-hidden />{v.audioAdd}
                <input type="file" accept="audio/mpeg,audio/mp3,audio/wav,audio/x-wav,audio/mp4,audio/aac,audio/ogg,audio/webm" onChange={(event) => { const file = event.target.files?.[0]; if (file) void addAudio(file); event.target.value = '' }} />
              </label>
            )}
            <small>{v.audioHint}</small>
          </div>
          {audio && (
            <>
              <label>{v.audioVolume} ({Math.round(audio.volume * 100)} %)
                <input type="range" min={0} max={1} step={0.05} value={audio.volume} onChange={(event) => setAudio({ ...audio, volume: Number(event.target.value) })} />
              </label>
              <div className="pair">
                <label>{v.fadeIn} ({audio.fadeIn.toFixed(1)} {v.seconds})
                  <input type="range" min={0} max={4} step={0.1} value={audio.fadeIn} onChange={(event) => setAudio({ ...audio, fadeIn: Number(event.target.value) })} />
                </label>
                <label>{v.fadeOut} ({audio.fadeOut.toFixed(1)} {v.seconds})
                  <input type="range" min={0} max={4} step={0.1} value={audio.fadeOut} onChange={(event) => setAudio({ ...audio, fadeOut: Number(event.target.value) })} />
                </label>
              </div>
              <label className="check"><input type="checkbox" checked={audio.loop} onChange={(event) => setAudio({ ...audio, loop: event.target.checked })} />{v.loop}</label>
            </>
          )}

          <fieldset>
            <legend>{v.defaults}</legend>
            <div className="pair">
              <label>{v.effect}
                <select value={effect} onChange={(event) => setEffect(event.target.value as EffectId)}>
                  {effectIds.map((id) => <option key={id} value={id}>{v.effects[id]}</option>)}
                </select>
              </label>
              <label>{v.transition}
                <select value={transition} onChange={(event) => setTransition(event.target.value as TransitionId)}>
                  {transitionIds.map((id) => <option key={id} value={id}>{v.transitions[id]}</option>)}
                </select>
              </label>
            </div>
            <label>{v.transLen} ({transDuration.toFixed(1)} {v.seconds})
              <input type="range" min={0} max={1.5} step={0.05} value={transDuration} onChange={(event) => setTransDuration(Number(event.target.value))} />
            </label>
            <div className="pair">
              <label>{v.overlay}
                <select value={overlay} onChange={(event) => setOverlay(event.target.value as OverlayId)}>
                  {overlayIds.map((id) => <option key={id} value={id}>{v.overlays[id]}</option>)}
                </select>
              </label>
              <label>{v.textPlace}
                <select value={textPlace} onChange={(event) => setTextPlace(event.target.value as TextPlace)}>
                  {textPlaces.map((id) => <option key={id} value={id}>{v.places[id]}</option>)}
                </select>
              </label>
            </div>
            <label>{v.defaultDuration} ({beat.toFixed(1)} {v.seconds})
              <input type="range" min={0.8} max={8} step={0.1} value={beat} onChange={(event) => setBeat(Number(event.target.value))} />
            </label>
          </fieldset>

          <label>{v.badge}<input value={badge} maxLength={24} onChange={(event) => setBadge(event.target.value)} /></label>
          <label>{v.headline}<input value={headline} maxLength={80} onChange={(event) => setHeadline(event.target.value)} /></label>
          <label>{v.subtitle}<textarea rows={2} value={subtitle} maxLength={160} onChange={(event) => setSubtitle(event.target.value)} /></label>
          <fieldset>
            <legend>{t.visual.palette}</legend>
            <div className="palettes">
              {[template.colors, ...palettes].map((item, index) => (
                <button key={index} type="button" aria-pressed={index ? item.join() === colors?.join() : !colors} onClick={() => setColors(index ? item : null)}>
                  {item.map((tone) => <i key={tone} style={{ background: tone }} />)}
                </button>
              ))}
            </div>
          </fieldset>
          <Problem lang={lang} error={error} />
          {missing && <p className="error">{v.needClips}</p>}
        </form>

        <section className="stage video-stage">
          <canvas ref={canvas} width={format.width} height={format.height} style={{ aspectRatio: `${format.width} / ${format.height}` }} aria-label={meta[lang]} />
          <input className="time-bar" type="range" min={0} max={total} step={0.05} value={Math.min(time, total)} onChange={(event) => seek(Number(event.target.value))} />
          <div className="studio-dock">
            <div className="actions">
              <button type="button" className="btn ghost" onClick={() => (playing ? pause() : void play())}>
                {playing ? <Pause size={18} /> : <Play size={18} />}
                {playing ? v.pause : v.play}
              </button>
              <button type="button" className="btn ghost" disabled={!canSplit} title={v.splitHint} onClick={splitAtPlayhead}>
                <Scissors size={18} />
                {v.split}
              </button>
              {locked ? (
                <Link className="btn" href="/pro"><Crown size={18} aria-hidden />{t.visual.unlock}</Link>
              ) : (
                <button type="button" className="btn" disabled={busy} onClick={() => void exportVideo()}>
                  <Download size={18} />
                  {busy ? v.exporting : v.export}
                </button>
              )}
            </div>
            {locked && <p className="locked">{v.locked}</p>}
          </div>
        </section>

        <aside className="panel models-rail" aria-label={v.models}>
          <fieldset>
            <legend>{v.models}</legend>
            <div className={format.id === 'wide' ? 'gallery large' : 'gallery'}>
              {videoTemplates.map((item) => (
                <button key={item.id} type="button" aria-pressed={item.id === template.id} onClick={() => choose(item)}>
                  <TemplateThumb template={item} lang={lang} width={thumbW} height={thumbH} />
                  <span>{item[lang].name}{item.pro && <b className="pro-tag">Pro</b>}</span>
                </button>
              ))}
            </div>
          </fieldset>
        </aside>
      </div>}
      <Related lang={lang} current="video" />
    </main>
  )
}
