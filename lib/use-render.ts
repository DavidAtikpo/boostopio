import { useEffect, useState } from 'react'
import { render } from './image'

type Options = Parameters<typeof render>[1]

/** Recalcule l'image après chaque réglage. `ready` est faux tant que `output` date des réglages précédents. */
export function useRender(image: HTMLImageElement | undefined, options: Options, onError: () => void) {
  const [result, setResult] = useState<{ blob: Blob; image: HTMLImageElement; key: string } | null>(null)
  const key = JSON.stringify(options)

  useEffect(() => {
    if (!image) return
    let active = true
    const timer = setTimeout(() => {
      render(image, JSON.parse(key) as Options).then((blob) => active && setResult({ blob, image, key }), () => active && onError())
    }, 150)
    return () => {
      active = false
      clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [image, key])

  const output = result && result.image === image ? result.blob : null
  return { output, ready: Boolean(output) && result?.key === key }
}
