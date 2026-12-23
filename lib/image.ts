import type { ErrorKey } from './i18n'

export const accepted = 'image/png,image/jpeg,image/webp'

export function checkImage(file: File): ErrorKey | null {
  if (!accepted.split(',').includes(file.type)) return 'imageType'
  if (file.size > 50 * 1024 * 1024) return 'imageSize'
  return null
}

export function formatBytes(bytes: number, lang: 'fr' | 'en') {
  const [unit, value, digits] = bytes < 1024 ? [0, bytes, 0] : bytes < 1024 ** 2 ? [1, bytes / 1024, 0] : [2, bytes / 1024 ** 2, 2]
  const units = lang === 'fr' ? ['o', 'Ko', 'Mo'] : ['B', 'KB', 'MB']
  return `${value.toLocaleString(lang, { maximumFractionDigits: digits })} ${units[unit]}`
}

export function loadImage(file: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('unreadable'))
    }
    image.src = url
  })
}

export function toBlob(canvas: HTMLCanvasElement, type = 'image/png', quality?: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('export'))), type, quality)
  })
}

export async function render(
  image: HTMLImageElement,
  options: { width: number; height: number; type: string; quality?: number; fit?: 'cover' | 'contain'; background?: string },
) {
  const { width, height, type, quality, fit = 'cover', background } = options
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('canvas')
  // Le JPG n'a pas de transparence : sans fond, elle deviendrait noire.
  if (background || type === 'image/jpeg') {
    context.fillStyle = background ?? '#ffffff'
    context.fillRect(0, 0, width, height)
  }
  context.imageSmoothingQuality = 'high'
  const scale = Math[fit === 'cover' ? 'max' : 'min'](width / image.naturalWidth, height / image.naturalHeight)
  const w = image.naturalWidth * scale
  const h = image.naturalHeight * scale
  context.drawImage(image, (width - w) / 2, (height - h) / 2, w, h)
  return toBlob(canvas, type, quality)
}

/** Extension d'après le type réel : certains navigateurs rendent un PNG quand ils ne savent pas écrire le WEBP. */
export const extension = (blob: Blob) => ({ 'image/png': 'png', 'image/webp': 'webp' })[blob.type] ?? 'jpg'

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
