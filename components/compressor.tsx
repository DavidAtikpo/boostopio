'use client'

import { useState } from 'react'
import { Download } from 'lucide-react'
import DropZone from '@/components/drop-zone'
import { copy, type ErrorKey, type Lang } from '@/lib/i18n'
import { checkImage, downloadBlob, extension, formatBytes, loadImage } from '@/lib/image'
import { useObjectUrl } from '@/lib/use-object-url'
import { useRender } from '@/lib/use-render'

export default function Compressor({ lang }: { lang: Lang }) {
  const t = copy[lang]
  const c = t.compress
  const [source, setSource] = useState<{ file: File; image: HTMLImageElement } | null>(null)
  const [quality, setQuality] = useState(0.7)
  const [type, setType] = useState('image/jpeg')
  const [error, setError] = useState<ErrorKey | null>(null)
  const { output, ready } = useRender(
    source?.image,
    { width: source?.image.naturalWidth ?? 1, height: source?.image.naturalHeight ?? 1, type, quality },
    () => setError('imageRead'),
  )
  const before = useObjectUrl(source?.file)
  const after = useObjectUrl(output)

  async function take(file: File) {
    const problem = checkImage(file)
    setError(problem)
    if (problem) return
    try {
      const image = await loadImage(file)
      setSource({ file, image })
    } catch {
      setError('imageRead')
    }
  }

  const gain = source && output && ready ? Math.round((1 - output.size / source.file.size) * 100) : null

  return (
    <main className="wrap app-page">
      <header className="page-head">
        <h1>{c.title}</h1>
      </header>
      {!source ? (
        <DropZone lang={lang} title={c.drop} onFile={take} />
      ) : (
        <div className="workspace wide-left">
          <section className="panel stage" aria-label={c.compare}>
            <div className="pair">
              <figure>
                <figcaption>{c.before} · {formatBytes(source.file.size, lang)}</figcaption>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {before && <img src={before} alt={c.before} />}
              </figure>
              <figure>
                <figcaption>{c.after} · {output && ready ? formatBytes(output.size, lang) : '…'}</figcaption>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {after ? <img src={after} alt={c.after} /> : <div className="empty" aria-busy="true">{c.empty}</div>}
              </figure>
            </div>
            {gain !== null && gain > 0 && <p className="count">{c.sameLook}</p>}
          </section>
          <section className="panel">
            <DropZone lang={lang} title={c.drop} onFile={take} compact />
            <label>{c.format}
              <select value={type} onChange={(event) => setType(event.target.value)}>
                <option value="image/jpeg">JPG</option>
                <option value="image/webp">WEBP</option>
                <option value="image/png">PNG</option>
              </select>
            </label>
            <label>{c.quality} : {Math.round(quality * 100)} %
              <input type="range" min={0.1} max={0.95} step={0.05} value={quality} disabled={type === 'image/png'} onChange={(event) => setQuality(Number(event.target.value))} />
              <small>{type === 'image/png' ? c.pngHint : c.qualityHint}</small>
            </label>
            <dl className="stats">
              <div><dt>{c.original}</dt><dd>{formatBytes(source.file.size, lang)}</dd></div>
              <div><dt>{c.final}</dt><dd>{output && ready ? formatBytes(output.size, lang) : '…'}</dd></div>
              <div><dt>{c.gain}</dt><dd>{gain === null ? '…' : `${Math.max(0, gain)} %`}</dd></div>
            </dl>
            {gain !== null && gain <= 0 && <p className="error">{c.bigger}</p>}
            <button type="button" className="btn wide" disabled={!ready} onClick={() => output && downloadBlob(output, `${source.file.name.replace(/\.\w+$/, '')}-tcc.${extension(output)}`)}>
              <Download size={18} aria-hidden />{c.download}
            </button>
          </section>
        </div>
      )}
      <div role="status">{error && <p className="error">{t.errors[error]}</p>}</div>
    </main>
  )
}
