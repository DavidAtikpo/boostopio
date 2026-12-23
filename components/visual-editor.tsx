'use client'

import { type KeyboardEvent, type PointerEvent, type Ref, useRef, useState } from 'react'
import VisualCanvas from '@/components/visual-canvas'
import type { Box, Move, Slot, VisualState } from '@/lib/canvas'

export const still: Move = { x: 0, y: 0, s: 1 }
export const scaleRange = (slot: Slot) => (slot === 'photo' ? { min: 1, max: 3 } : { min: 0.4, max: 2.5 })

type Drag = { slot: Slot; mode: 'move' | 'size'; startX: number; startY: number; from: Move; box: Box; rect: DOMRect }
type Props = {
  state: VisualState
  width: number
  height: number
  label: string
  names: Record<Slot, string>
  selected: Slot | null
  onSelect: (slot: Slot | null) => void
  onMove: (slot: Slot, move: Move) => void
  onEdit: (slot: Slot) => void
  ref?: Ref<HTMLCanvasElement>
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** Visuel dont chaque élément se déplace à la souris, au doigt ou au clavier. */
export default function VisualEditor({ state, width, height, label, names, selected, onSelect, onMove, onEdit, ref }: Props) {
  const [boxes, setBoxes] = useState<Box[]>([])
  const [guides, setGuides] = useState({ x: false, y: false })
  const frame = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)

  /** Garde le centre de l'élément dans le visuel, et l'aligne sur le milieu quand il en est proche. */
  function place(slot: Slot, box: Box, from: Move, dx: number, dy: number, snap: boolean): Move {
    if (slot === 'photo') return { ...from, x: from.x + dx, y: from.y + dy }
    const center = { x: box.x + box.w / 2, y: box.y + box.h / 2 }
    const next = { x: clamp(center.x + dx, 0, 1), y: clamp(center.y + dy, 0, 1) }
    const near = { x: snap && Math.abs(next.x - 0.5) < 0.012, y: snap && Math.abs(next.y - 0.5) < 0.012 }
    if (snap) setGuides(near)
    return { ...from, x: from.x + (near.x ? 0.5 : next.x) - center.x, y: from.y + (near.y ? 0.5 : next.y) - center.y }
  }

  function start(event: PointerEvent, box: Box, mode: Drag['mode']) {
    if (event.button) return
    event.stopPropagation()
    // Au doigt, le premier appui sélectionne : sinon on ne pourrait plus faire défiler la page.
    const ready = event.pointerType === 'mouse' || selected === box.slot
    onSelect(box.slot)
    if (!ready) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { slot: box.slot, mode, startX: event.clientX, startY: event.clientY, from: { ...(state.moves[box.slot] ?? still), ...box.pan }, box, rect: frame.current!.getBoundingClientRect() }
  }

  function move(event: PointerEvent) {
    const now = drag.current
    if (!now) return
    const { rect, box, from, slot } = now
    if (now.mode === 'move') {
      onMove(slot, place(slot, box, from, (event.clientX - now.startX) / rect.width, (event.clientY - now.startY) / rect.height, true))
      return
    }
    const cx = rect.left + (box.x + box.w / 2) * rect.width
    const cy = rect.top + (box.y + box.h / 2) * rect.height
    const before = Math.max(8, Math.hypot(now.startX - cx, now.startY - cy))
    const { min, max } = scaleRange(slot)
    onMove(slot, { ...from, s: clamp((from.s * Math.hypot(event.clientX - cx, event.clientY - cy)) / before, min, max) })
  }

  function stop() {
    drag.current = null
    setGuides({ x: false, y: false })
  }

  function keys(event: KeyboardEvent, box: Box) {
    const step = event.shiftKey ? 0.05 : 0.01
    const from = { ...(state.moves[box.slot] ?? still), ...box.pan }
    const { min, max } = scaleRange(box.slot)
    const by: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
    if (by[event.key]) onMove(box.slot, place(box.slot, box, from, ...by[event.key], false))
    else if (event.key === '+' || event.key === '-') onMove(box.slot, { ...from, s: clamp(from.s + (event.key === '+' ? 0.05 : -0.05), min, max) })
    else if (event.key === 'Escape') onSelect(null)
    else return
    event.preventDefault()
  }

  return (
    <div ref={frame} className="editor" style={{ '--ratio': width / height } as React.CSSProperties} onPointerDown={() => onSelect(null)} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop}>
      <VisualCanvas ref={ref} state={state} width={width} height={height} label={label} onLayout={setBoxes} />
      {boxes.map((box) => (
        <div
          key={box.slot}
          role="button"
          tabIndex={0}
          className={`spot${box.slot === 'photo' ? ' back' : ''}`}
          aria-label={names[box.slot]}
          aria-pressed={selected === box.slot}
          style={{ left: `${box.x * 100}%`, top: `${box.y * 100}%`, width: `${box.w * 100}%`, height: `${box.h * 100}%` }}
          onPointerDown={(event) => start(event, box, 'move')}
          onFocus={(event) => { if (event.currentTarget.matches(':focus-visible')) onSelect(box.slot) }}
          onDoubleClick={() => onEdit(box.slot)}
          onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); onEdit(box.slot) } else keys(event, box) }}
        >
          {selected === box.slot && box.slot !== 'photo' && <i onPointerDown={(event) => start(event, box, 'size')} />}
        </div>
      ))}
      {guides.x && <span className="guide-x" />}
      {guides.y && <span className="guide-y" />}
    </div>
  )
}
