'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { Camera, Crown, Circle, Plus, Square, Trash2 } from 'lucide-react'
import Problem from '@/components/problem'
import { useAccount } from '@/components/account-provider'
import { copy, type ErrorKey, type Lang } from '@/lib/i18n'
import { downloadBlob } from '@/lib/image'
import { drawLiveFrame, hitSlot, type LiveMedia, type LiveState } from '@/lib/live-engine'
import { clampRect, liveLayouts, MAX_SLOTS, nextSlotRect, type LiveLayout, type Rect } from '@/lib/live-layouts'
import {
  bindCameraHalt,
  cameraEpoch,
  cutCameras,
  onCamerasCut,
  rememberStream,
  stopStream,
} from '@/lib/camera-session'
import { createMixer, extensionFor, newId, openRecorder, type Mixer } from '@/lib/video-engine'
import type { VideoFormat } from '@/lib/video-templates'

const accept = 'image/png,image/jpeg,image/webp,video/mp4,video/webm,video/quicktime'
const palettes: [string, string, string][] = [
  ['#001034', '#FF7300', '#FFFFFF'],
  ['#111111', '#FF7300', '#FFFFFF'],
  ['#0B1226', '#D9B26F', '#F7F2E8'],
  ['#24124D', '#FF5C8A', '#FFFFFF'],
]

type SlotBox = { id: string; rect: Rect; mediaId: string | null }

function checkFile(file: File): ErrorKey | null {
  if (!accept.split(',').includes(file.type) && !file.type.startsWith('image/') && !file.type.startsWith('video/')) return 'videoType'
  if (file.size > 80 * 1024 * 1024) return 'videoSize'
  return null
}

function loadItem(file: File) {
  const url = URL.createObjectURL(file)
  const id = newId()
  if (file.type.startsWith('video/')) {
    return new Promise<LiveMedia>((resolve, reject) => {
      const element = document.createElement('video')
      element.muted = true
      element.loop = true
      element.playsInline = true
      element.preload = 'auto'
      element.onloadeddata = () => resolve({ id, kind: 'video', element, url, name: file.name })
      element.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('unreadable'))
      }
      element.src = url
    })
  }
  return new Promise<LiveMedia>((resolve, reject) => {
    const element = new Image()
    element.onload = () => resolve({ id, kind: 'image', element, url, name: file.name })
    element.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('unreadable'))
    }
    element.src = url
  })
}

function cameraError(error: unknown): ErrorKey {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') return 'camera'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'cameraBusy'
  return 'cameraBusy'
}

function boxesFrom(layout: LiveLayout, prev: SlotBox[] = [], from?: LiveLayout): SlotBox[] {
  if (layout.advanced && from?.advanced && prev.length) return prev
  return layout.slots.map((rect, index) => ({
    id: prev[index]?.id ?? newId(),
    rect,
    mediaId: prev[index]?.mediaId ?? null,
  }))
}

function isVideo(item: LiveMedia | null | undefined): item is Extract<LiveMedia, { kind: 'video' }> {
  return item?.kind === 'video'
}

function streamLive(media: MediaStream | null) {
  return Boolean(media?.getVideoTracks().some((track) => track.readyState === 'live'))
}


export default function LiveStudio({ lang, format }: { lang: Lang; format: VideoFormat }) {
  const t = copy[lang]
  const v = t.video
  const live = v.live
  const { pro } = useAccount()
  const [layout, setLayout] = useState<LiveLayout>(liveLayouts[1])
  const [boxes, setBoxes] = useState<SlotBox[]>(() => boxesFrom(liveLayouts[1]))
  const [picked, setPicked] = useState(0)
  const [items, setItems] = useState<LiveMedia[]>([])
  const [colors, setColors] = useState<[string, string, string]>(palettes[0])
  const [badge, setBadge] = useState(live.badge)
  const [headline, setHeadline] = useState(live.headline)
  const [mirror, setMirror] = useState(true)
  const [radius, setRadius] = useState(28)
  const [dim, setDim] = useState(0)
  const [ready, setReady] = useState(false)
  const [recording, setRecording] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [error, setError] = useState<ErrorKey | null>(null)
  const [volume, setVolume] = useState(1)
  const canvas = useRef<HTMLCanvasElement>(null)
  const camera = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const mixer = useRef<Mixer | null>(null)
  const trap = useRef<HTMLDivElement>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const started = useRef(0)
  const recTimer = useRef(0)
  const camOn = useRef(true)

  const locked = Boolean(layout.pro) && !pro
  const advanced = Boolean(layout.advanced)
  const selected = boxes[picked] ?? boxes[0]
  const byId = useMemo(() => new Map(items.map((item) => [item.id, item])), [items])
  const shown = useMemo(() => new Set(boxes.map((item) => item.mediaId).filter(Boolean) as string[]), [boxes])
  const state: LiveState = useMemo(
    () => ({
      layout,
      camera: camera.current,
      slots: boxes.map((item, index) => ({
        rect: item.rect,
        media: item.mediaId ? byId.get(item.mediaId) ?? null : null,
        active: index === picked && boxes.length > 1,
      })),
      colors,
      badge,
      headline,
      mirror,
      radius,
      dim,
    }),
    [layout, boxes, byId, picked, colors, badge, headline, mirror, radius, dim, ready],
  )

  async function askStream() {
    const video = { facingMode: 'user' as const, width: { ideal: 1280 }, height: { ideal: 720 } }
    try {
      return await navigator.mediaDevices.getUserMedia({ video, audio: true })
    } catch {
      try {
        return await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      } catch {
        return await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      }
    }
  }

  async function attachCamera(mediaStream: MediaStream, gen: number) {
    if (gen !== cameraEpoch() || !camOn.current) return false
    if (!camera.current) await new Promise((resolve) => requestAnimationFrame(() => resolve(null)))
    if (gen !== cameraEpoch() || !camOn.current) return false
    const node = camera.current
    if (!node) return false
    node.muted = true
    node.defaultMuted = true
    node.playsInline = true
    node.autoplay = true
    if (node.srcObject !== mediaStream) node.srcObject = mediaStream
    if (node.readyState < 2 || !node.videoWidth) {
      await Promise.race([
        new Promise<void>((resolve) => {
          node.onloadedmetadata = () => resolve()
        }),
        new Promise<void>((resolve) => window.setTimeout(resolve, 1500)),
      ])
    }
    if (gen !== cameraEpoch() || !camOn.current) return false
    try {
      await node.play()
    } catch {
      /* muted autoplay can still be blocked until a click; the button retries */
    }
    return gen === cameraEpoch() && camOn.current && (node.videoWidth > 0 || node.readyState >= 2)
  }

  function clearCameraNode() {
    stream.current = null
    const node = camera.current
    if (!node) return
    try { node.pause() } catch { /* déjà à l’arrêt */ }
    if (node.srcObject instanceof MediaStream) stopStream(node.srcObject)
    node.srcObject = null
    node.removeAttribute('src')
    try { node.load() } catch { /* ignore */ }
  }

  async function openCamera() {
    camOn.current = true
    const gen = cameraEpoch()
    try {
      if (streamLive(stream.current)) {
        await attachCamera(stream.current!, gen)
        if (gen !== cameraEpoch() || !camOn.current) return
        setReady(true)
        setError(null)
        return
      }
      stopStream(stream.current)
      stream.current = null
      const mediaStream = await askStream()
      rememberStream(mediaStream)
      if (gen !== cameraEpoch() || !camOn.current) {
        stopStream(mediaStream)
        return
      }
      stream.current = mediaStream
      await attachCamera(mediaStream, gen)
      if (gen !== cameraEpoch() || !camOn.current) {
        stopStream(mediaStream)
        if (stream.current === mediaStream) stream.current = null
        return
      }
      setReady(true)
      setError(null)
    } catch (failure) {
      if (gen !== cameraEpoch() || !camOn.current) return
      setReady(false)
      setError(cameraError(failure))
    }
  }

  useEffect(() => {
    bindCameraHalt()
    camOn.current = true
    const off = onCamerasCut(() => {
      camOn.current = false
      window.clearInterval(recTimer.current)
      const rec = recorder.current
      if (rec && rec.state !== 'inactive') rec.stop()
      clearCameraNode()
      setReady(false)
    })
    void openCamera()
    return () => {
      off()
      camOn.current = false
      cutCameras()
      clearCameraNode()
    }
  }, [])

  function ensureMixer() {
    if (!mixer.current) mixer.current = createMixer()
    return mixer.current
  }

  function parkVideo(el: HTMLVideoElement) {
    const host = trap.current
    if (host && el.parentElement !== host) host.appendChild(el)
  }

  function hear(el: HTMLVideoElement, gain: number) {
    parkVideo(el)
    el.muted = false
    el.volume = mixer.current ? 1 : gain
    mixer.current?.setGain(el, gain)
    if (el.paused) void el.play()
  }

  function hush(el: HTMLVideoElement) {
    mixer.current?.setGain(el, 0)
    el.muted = true
    el.volume = 0
    if (!el.paused) el.pause()
  }

  function dropVideo(el: HTMLVideoElement) {
    hush(el)
    el.removeAttribute('src')
    el.load()
    el.remove()
  }

  useEffect(() => () => {
    items.forEach((item) => {
      if (isVideo(item)) dropVideo(item.element)
      URL.revokeObjectURL(item.url)
    })
    mixer.current?.close()
    mixer.current = null
  }, [])

  useEffect(() => {
    const node = canvas.current
    const ctx = node?.getContext('2d')
    if (!node || !ctx) return
    let frame = 0
    const tick = () => {
      try {
        const cam = camera.current
        if (camOn.current && cam && stream.current && streamLive(stream.current)) {
          if (cam.srcObject !== stream.current) cam.srcObject = stream.current
          if (cam.paused) void cam.play()
        }
        items.forEach((item) => {
          if (!isVideo(item)) return
          if (shown.has(item.id)) hear(item.element, volume)
          else hush(item.element)
        })
        drawLiveFrame(ctx, node.width, node.height, { ...state, camera: camera.current })
      } catch {
        /* un frame perdu ne doit pas arrêter la caméra */
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [state, items, shown, volume])

  function choose(next: LiveLayout) {
    const nextBoxes = boxesFrom(next, boxes, layout)
    setLayout(next)
    setBoxes(nextBoxes)
    setPicked((index) => Math.min(index, Math.max(0, nextBoxes.length - 1)))
  }

  function addSlot() {
    if (!advanced || boxes.length >= MAX_SLOTS) return
    const rect = nextSlotRect(boxes.map((item) => item.rect))
    setBoxes((now) => [...now, { id: newId(), rect, mediaId: null }])
    setPicked(boxes.length)
  }

  function removeSlot() {
    if (!advanced || !boxes.length) return
    const next = boxes.filter((_, index) => index !== picked)
    setBoxes(next)
    setPicked((index) => Math.min(index, Math.max(0, next.length - 1)))
  }

  function patchRect(patch: Partial<Rect>) {
    if (!selected) return
    setBoxes((now) => now.map((item, index) => (index === picked ? { ...item, rect: clampRect({ ...item.rect, ...patch }) } : item)))
  }

  function assign(id: string) {
    if (!boxes.length) return
    const on = selected?.mediaId !== id
    const media = byId.get(id)
    if (isVideo(media) && on) hear(media.element, volume)
    setBoxes((now) => now.map((item, index) => (index === picked ? { ...item, mediaId: item.mediaId === id ? null : id } : item)))
  }

  async function addFiles(list: FileList | File[]) {
    setError(null)
    const next: LiveMedia[] = []
    for (const file of [...list].slice(0, 8 - items.length)) {
      const problem = checkFile(file)
      if (problem) {
        setError(problem)
        continue
      }
      try {
        next.push(await loadItem(file))
      } catch {
        setError('imageRead')
      }
    }
    if (!next.length) return
    const empty = boxes.filter((slot) => !slot.mediaId).length
    const willShow = new Set([
      ...boxes.flatMap((slot) => (slot.mediaId ? [slot.mediaId] : [])),
      ...next.slice(0, empty).map((item) => item.id),
    ])
    for (const item of next) {
      if (!isVideo(item)) continue
      parkVideo(item.element)
      if (willShow.has(item.id)) hear(item.element, volume)
    }
    setItems((now) => [...now, ...next].slice(0, 8))
    setBoxes((now) => {
      const filled = now.map((item) => ({ ...item }))
      let i = 0
      for (const box of filled) {
        if (box.mediaId) continue
        const media = next[i]
        if (!media) break
        box.mediaId = media.id
        i += 1
      }
      return filled
    })
  }

  function removeItem(index: number) {
    setItems((now) => {
      const item = now[index]
      if (item) {
        if (isVideo(item)) dropVideo(item.element)
        URL.revokeObjectURL(item.url)
        setBoxes((slots) => slots.map((slot) => (slot.mediaId === item.id ? { ...slot, mediaId: null } : slot)))
      }
      return now.filter((_, i) => i !== index)
    })
  }

  function pickOnCanvas(event: { clientX: number; clientY: number }) {
    const node = canvas.current
    if (!node || !boxes.length) return
    const frame = node.getBoundingClientRect()
    const x = (event.clientX - frame.left) * (node.width / frame.width)
    const y = (event.clientY - frame.top) * (node.height / frame.height)
    const hit = hitSlot(boxes, node.width, node.height, x, y)
    if (hit >= 0) setPicked(hit)
    items.forEach((item) => {
      if (isVideo(item) && shown.has(item.id)) hear(item.element, volume)
    })
  }

  function stopRecorder() {
    window.clearInterval(recTimer.current)
    const rec = recorder.current
    if (rec && rec.state !== 'inactive') rec.stop()
  }

  async function toggleRecord() {
    if (recording) {
      stopRecorder()
      return
    }
    if (locked) return setError('pro')
    const node = canvas.current
    const cam = stream.current
    if (!node || !cam) return setError('record')
    setError(null)
    const mix = ensureMixer()
    await mix.resume()
    items.forEach((item) => {
      if (isVideo(item) && shown.has(item.id)) hear(item.element, volume)
    })
    mix.addMic(cam)
    const visual = node.captureStream(30)
    const mixed = new MediaStream([...visual.getVideoTracks(), ...mix.capture().getAudioTracks()])
    let rec: MediaRecorder
    let mime: string
    try {
      ;({ recorder: rec, mime } = openRecorder(mixed, true))
    } catch {
      visual.getVideoTracks().forEach((track) => track.stop())
      return setError('record')
    }
    chunks.current = []
    rec.ondataavailable = (event) => { if (event.data.size) chunks.current.push(event.data) }
    rec.onstop = () => {
      visual.getVideoTracks().forEach((track) => track.stop())
      setRecording(false)
      recorder.current = null
      const blob = new Blob(chunks.current, { type: mime.split(';')[0] || mime })
      if (blob.size) downloadBlob(blob, `boostopio-direct.${extensionFor(blob.type || mime)}`)
    }
    rec.onerror = () => {
      visual.getVideoTracks().forEach((track) => track.stop())
      setRecording(false)
      setError('record')
    }
    recorder.current = rec
    started.current = performance.now()
    setElapsed(0)
    rec.start()
    setRecording(true)
    recTimer.current = window.setInterval(() => {
      const seconds = (performance.now() - started.current) / 1000
      setElapsed(seconds)
      if (seconds >= 300) stopRecorder()
    }, 200)
  }

  useEffect(() => () => stopRecorder(), [])

  const clock = `${Math.floor(elapsed / 60)}:${String(Math.floor(elapsed % 60)).padStart(2, '0')}`

  return (
    <div className="workspace studio">
      <form className="panel" onSubmit={(event) => event.preventDefault()}>
        <p>{live.tip}</p>
        <button type="button" className="btn ghost wide" onClick={() => void openCamera()}>
          <Camera size={16} />{ready ? live.on : live.enable}
        </button>

        <div
          className="drop compact"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault()
            void addFiles(event.dataTransfer.files)
          }}
        >
          <strong>{live.slot}</strong>
          <label className="btn">
            <Plus size={16} aria-hidden />{live.add}
            <input type="file" accept={accept} multiple onChange={(event) => { if (event.target.files) void addFiles(event.target.files); event.target.value = '' }} />
          </label>
          <small>{live.hint}</small>
        </div>

        {items.length > 0 && (
          <div className="slides">
            {items.map((item, index) => (
              <div key={item.id} className="slide">
                <button type="button" aria-pressed={selected?.mediaId === item.id} onClick={() => assign(item.id)}>
                  {item.kind === 'image' ? <img src={item.url} alt="" /> : <video src={item.url} muted playsInline />}
                </button>
                {shown.has(item.id) && <span className="mark">{live.onScreen}</span>}
                <button type="button" className="icon-btn" aria-label={t.visual.remove} onClick={() => removeItem(index)}><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
        )}

        {boxes.length > 0 && (
          <div className="slot-picks" role="tablist" aria-label={live.slot}>
            {boxes.map((item, index) => (
              <button key={item.id} type="button" aria-pressed={index === picked} onClick={() => setPicked(index)}>
                {live.slotLabel} {index + 1}
              </button>
            ))}
          </div>
        )}
        {boxes.length > 1 && <p className="count">{live.assign}</p>}

        {advanced && (
          <div className="actions">
            <button type="button" className="btn ghost" disabled={boxes.length >= MAX_SLOTS} onClick={addSlot}>{live.addSlot}</button>
            {boxes.length > 0 && <button type="button" className="text-link" onClick={removeSlot}>{live.removeSlot}</button>}
          </div>
        )}

        <label>{v.badge}<input value={badge} maxLength={24} onChange={(event) => setBadge(event.target.value)} /></label>
        <label>{v.headline}<input value={headline} maxLength={80} onChange={(event) => setHeadline(event.target.value)} /></label>
        <label className="check"><input type="checkbox" checked={mirror} onChange={(event) => setMirror(event.target.checked)} />{live.mirror}</label>
        <label>{live.mediaVolume} ({Math.round(volume * 100)} %)
          <input type="range" min={0} max={1} step={0.05} value={volume} onChange={(event) => {
            const next = Number(event.target.value)
            setVolume(next)
            items.forEach((item) => {
              if (isVideo(item) && shown.has(item.id)) hear(item.element, next)
            })
          }} />
        </label>

        {advanced && selected && (
          <fieldset>
            <legend>{live.advanced}</legend>
            <label>{live.width} ({Math.round(selected.rect.w * 100)} %)
              <input type="range" min={0.12} max={0.88} step={0.01} value={selected.rect.w} onChange={(event) => patchRect({ w: Number(event.target.value) })} />
            </label>
            <label>{live.height} ({Math.round(selected.rect.h * 100)} %)
              <input type="range" min={0.12} max={0.88} step={0.01} value={selected.rect.h} onChange={(event) => patchRect({ h: Number(event.target.value) })} />
            </label>
            <label>{live.posX} ({Math.round(selected.rect.x * 100)} %)
              <input type="range" min={0.01} max={0.86} step={0.01} value={selected.rect.x} onChange={(event) => patchRect({ x: Number(event.target.value) })} />
            </label>
            <label>{live.posY} ({Math.round(selected.rect.y * 100)} %)
              <input type="range" min={0.01} max={0.86} step={0.01} value={selected.rect.y} onChange={(event) => patchRect({ y: Number(event.target.value) })} />
            </label>
            <label>{live.radius} ({radius} px)
              <input type="range" min={0} max={80} step={2} value={radius} onChange={(event) => setRadius(Number(event.target.value))} />
            </label>
            <label>{live.dim} ({Math.round(dim * 100)} %)
              <input type="range" min={0} max={0.6} step={0.05} value={dim} onChange={(event) => setDim(Number(event.target.value))} />
            </label>
          </fieldset>
        )}

        <fieldset>
          <legend>{t.visual.palette}</legend>
          <div className="palettes">
            {palettes.map((item, index) => (
              <button key={index} type="button" aria-pressed={item.join() === colors.join()} onClick={() => setColors(item)}>
                {item.map((tone) => <i key={tone} style={{ background: tone }} />)}
              </button>
            ))}
          </div>
        </fieldset>
        <Problem lang={lang} error={error} />
      </form>

      <section className="stage video-stage">
        <div ref={trap} className="trap" aria-hidden />
        <video ref={camera} className="cam-feed" autoPlay muted playsInline />
        <canvas
          ref={canvas}
          width={format.width}
          height={format.height}
          style={{ aspectRatio: `${format.width} / ${format.height}` }}
          aria-label={live.title}
          onClick={pickOnCanvas}
        />
        <div className="studio-dock">
          <div className="actions">
            {locked ? (
              <Link className="btn" href="/pro"><Crown size={18} aria-hidden />{t.visual.unlock}</Link>
            ) : (
              <button type="button" className={recording ? 'btn ghost' : 'btn'} onClick={() => void toggleRecord()}>
                {recording ? <Square size={18} /> : <Circle size={18} />}
                {recording ? live.stop : live.record}
              </button>
            )}
            {recording && <p className="rec" aria-live="polite">{clock}</p>}
          </div>
          {locked && <p className="locked">{live.locked}</p>}
        </div>
      </section>

      <aside className="panel models-rail" aria-label={live.plans}>
        <fieldset>
          <legend>{live.plans}</legend>
          <div className="live-plans">
            {liveLayouts.map((item) => {
              const preview = item.advanced ? boxes : item.slots.map((rect) => ({ rect }))
              return (
                <button key={item.id} type="button" className="live-plan" aria-pressed={item.id === layout.id} onClick={() => choose(item)}>
                  <span className="sketch" aria-hidden>
                    <i className="cam" style={{ left: `${item.camera.x * 100}%`, top: `${item.camera.y * 100}%`, width: `${item.camera.w * 100}%`, height: `${item.camera.h * 100}%` }} />
                    {preview.map((slot, index) => (
                      <i key={index} className="slot" style={{ left: `${slot.rect.x * 100}%`, top: `${slot.rect.y * 100}%`, width: `${slot.rect.w * 100}%`, height: `${slot.rect.h * 100}%` }} />
                    ))}
                  </span>
                  <span>{item[lang]}{(item.advanced || item.pro) && <b className="pro-tag">{item.advanced ? live.advancedTag : 'Pro'}</b>}</span>
                </button>
              )
            })}
          </div>
        </fieldset>
      </aside>
    </div>
  )
}
