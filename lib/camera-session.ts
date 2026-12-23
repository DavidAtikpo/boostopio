/** Tous les flux getUserMedia du Direct. Un seul registre : sinon un appel en vol survit au démontage. */
const feeds = new Set<MediaStream>()
const watchers = new Set<() => void>()
let epoch = 0
let bound = false

export function cameraEpoch() {
  return epoch
}

export function rememberStream(feed: MediaStream) {
  feeds.add(feed)
}

export function stopStream(feed: MediaStream | null | undefined) {
  if (!feed) return
  for (const track of feed.getTracks()) {
    try { track.enabled = false } catch { /* déjà coupé */ }
    try { track.stop() } catch { /* déjà coupé */ }
  }
  feeds.delete(feed)
}

export function onCamerasCut(fn: () => void) {
  watchers.add(fn)
  return () => watchers.delete(fn)
}

export function cutCameras() {
  epoch += 1
  for (const feed of [...feeds]) stopStream(feed)
  feeds.clear()
  if (typeof document !== 'undefined') {
    for (const node of document.querySelectorAll('video.cam-feed')) {
      const video = node as HTMLVideoElement
      if (video.srcObject instanceof MediaStream) stopStream(video.srcObject)
      try { video.pause() } catch { /* déjà à l’arrêt */ }
      video.srcObject = null
      try { video.load() } catch { /* ignore */ }
    }
  }
  watchers.forEach((fn) => fn())
}

export function bindCameraHalt() {
  if (bound || typeof window === 'undefined') return
  bound = true
  const halt = () => cutCameras()
  window.addEventListener('pagehide', halt)
  window.addEventListener('beforeunload', halt)
  window.addEventListener('freeze', halt)
  document.addEventListener('freeze', halt)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') cutCameras()
  })
}
