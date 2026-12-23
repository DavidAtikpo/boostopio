'use client'

import { useState } from 'react'
import { ImageUp } from 'lucide-react'
import { copy, type Lang } from '@/lib/i18n'
import { accepted } from '@/lib/image'

export default function DropZone({ lang, title, onFile, compact }: { lang: Lang; title: string; onFile: (file: File) => void; compact?: boolean }) {
  const t = copy[lang].compress
  const [over, setOver] = useState(false)
  return (
    <div
      className={`drop${over ? ' over' : ''}${compact ? ' compact' : ''}`}
      onDragOver={(event) => { event.preventDefault(); setOver(true) }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault()
        setOver(false)
        const file = event.dataTransfer.files[0]
        if (file) onFile(file)
      }}
    >
      {!compact && <ImageUp size={32} aria-hidden />}
      {!compact && <strong>{title}</strong>}
      <label className={compact ? 'btn ghost small' : 'btn'}>
        {compact ? t.change : t.choose}
        <input type="file" accept={accepted} onChange={(event) => { const file = event.target.files?.[0]; if (file) onFile(file); event.target.value = '' }} />
      </label>
      {!compact && <small>{t.hint}</small>}
    </div>
  )
}
