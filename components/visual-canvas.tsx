'use client'

import { type Ref, useEffect, useImperativeHandle, useRef } from 'react'
import { type Box, drawVisual, loadFonts, type VisualState } from '@/lib/canvas'

type Props = { state: VisualState; width: number; height: number; label: string; onLayout?: (boxes: Box[]) => void; ref?: Ref<HTMLCanvasElement> }

/** Dessine un visuel, puis le redessine quand la police du modèle est chargée. */
export default function VisualCanvas({ state, width, height, label, onLayout, ref }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useImperativeHandle(ref, () => canvas.current!)

  useEffect(() => {
    let active = true
    const draw = () => {
      if (!active || !canvas.current) return
      if (canvas.current.width !== width) canvas.current.width = width
      if (canvas.current.height !== height) canvas.current.height = height
      const boxes = drawVisual(canvas.current, state)
      onLayout?.(boxes)
    }
    draw()
    void loadFonts(state.font).then(draw, () => {})
    return () => {
      active = false
    }
  }, [state, width, height, onLayout])

  return <canvas ref={canvas} role="img" aria-label={label} style={{ aspectRatio: `${width} / ${height}` }} />
}
