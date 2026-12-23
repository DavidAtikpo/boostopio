'use client'

import { useState } from 'react'
import { Download } from 'lucide-react'
import DropZone from '@/components/drop-zone'
import { copy, type ErrorKey, type Lang } from '@/lib/i18n'
import { checkImage, downloadBlob, extension, formatBytes, loadImage } from '@/lib/image'
import { networkMeta, networks } from '@/lib/networks'
import { findTool } from '@/lib/tools'
import { useObjectUrl } from '@/lib/use-object-url'
import { useRender } from '@/lib/use-render'

const clamp = (value: number) => Math.min(6000, Math.max(16, Math.round(value) || 16))

export default function Resizer({ lang }: { lang: Lang }) {
  const t = copy[lang]
  const r = t.resize
  const meta = findTool('resize')
  const [source, setSource] = useState<{ file: File; image: HTMLImageElement } | null>(null)
  const [preset, setPreset] = useState('Instagram-0')
  const [custom, setCustom] = useState({ width: 1080, height: 1080 })
  const [fit, setFit] = useState<'cover' | 'contain'>('cover')
  const [background, setBackground] = useState('#ffffff')
  const [type, setType] = useState('image/jpeg')
  const [error, setError] = useState<ErrorKey | null>(null)

  const [name, index] = preset.split('-')
  const chosen = preset === 'custom' ? custom : networkMeta[name as (typeof networks)[number]].sizes[Number(index)]
  const width = clamp(chosen.width)
  const height = clamp(chosen.height)
  const { output, ready } = useRender(
    source?.image,
    { width, height, type, quality: 0.92, fit, background: fit === 'contain' ? background : undefined },
    () => setError('imageRead'),
  )
  const url = useObjectUrl(output)

  async function take(file: File) {
    const problem = checkImage(file)
    setError(problem)
    if (!problem) await loadImage(file).then((image) => setSource({ file, image }), () => setError('imageRead'))
  }

  const small = source && Math[fit === 'cover' ? 'max' : 'min'](width / source.image.naturalWidth, height / source.image.naturalHeight) > 1.05

  return (
    <main className="wrap app-page">
      <header className="page-head">
        <h1>{meta[lang]}</h1>
      </header>
      <div className="workspace">
        <section className="panel">
          <DropZone lang={lang} title={r.drop} onFile={take} compact={Boolean(source)} />
          <label>{r.preset}
            <select value={preset} onChange={(event) => setPreset(event.target.value)}>
              {networks.map((network) => (
                <optgroup key={network} label={network}>
                  {networkMeta[network].sizes.map((size, i) => <option key={size.en} value={`${network}-${i}`}>{size[lang]} · {size.width} × {size.height}</option>)}
                </optgroup>
              ))}
              <option value="custom">{r.custom}</option>
            </select>
          </label>
          {preset === 'custom' && (
            <div className="pair">
              <label>{r.width}<input type="number" min={16} max={6000} value={custom.width || ''} onChange={(event) => setCustom({ ...custom, width: Number(event.target.value) })} /></label>
              <label>{r.height}<input type="number" min={16} max={6000} value={custom.height || ''} onChange={(event) => setCustom({ ...custom, height: Number(event.target.value) })} /></label>
            </div>
          )}
          <label>{r.fit}
            <select value={fit} onChange={(event) => setFit(event.target.value as 'cover' | 'contain')}>
              <option value="cover">{r.cover}</option>
              <option value="contain">{r.contain}</option>
            </select>
          </label>
          {fit === 'contain' && <label>{r.bg}<input type="color" value={background} onChange={(event) => setBackground(event.target.value)} /></label>}
          <label>{r.output}
            <select value={type} onChange={(event) => setType(event.target.value)}>
              <option value="image/jpeg">JPG</option>
              <option value="image/png">PNG</option>
              <option value="image/webp">WEBP</option>
            </select>
          </label>
          <button type="button" className="btn wide" disabled={!ready} onClick={() => output && downloadBlob(output, `tcc-${width}x${height}.${extension(output)}`)}>
            <Download size={18} aria-hidden />{t.form.download}
          </button>
          <div role="status">
            {small && <p className="count">{r.upscale}</p>}
            {error && <p className="error">{t.errors[error]}</p>}
          </div>
        </section>
        <section className="panel stage">
          {url && output ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={r.preset} />
              <p className="count">{width} × {height} px · {ready ? formatBytes(output.size, lang) : '…'}</p>
            </>
          ) : (
            <p className="empty">{source ? '…' : r.empty}</p>
          )}
        </section>
      </div>
    </main>
  )
}
