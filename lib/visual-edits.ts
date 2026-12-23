import { type Colors, type FontId, type Moves, textSlots, type TextSlot, type Texts, type VisualState } from './canvas'
import type { Lang } from './i18n'
import type { Template } from './templates'
import type { VisualToolId } from './tools'

/** Ce que l'utilisateur a changé. Une valeur absente suit le modèle. */
export type Edits = { template: string; texts: Record<string, string>; colors: Colors | null; font: FontId | null; overlay: number | null; moves: Moves }
export type Model = { id: number; kind: VisualToolId; edits: Edits }

export const blank = (template: string): Edits => ({ template, texts: {}, colors: null, font: null, overlay: null, moves: {} })

/**
 * Titre, étiquette et contact suivent l'utilisateur d'un modèle à l'autre. Un prix ne doit pas
 * devenir une date, ni une liste un sous-titre : ces textes restent liés à leur usage.
 */
export function textKey(template: Template, slot: TextSlot) {
  if (slot === 'highlight') return `highlight-${template.id}`
  if (slot === 'subtitle') return `subtitle-${template.shape ?? 'plain'}`
  return slot
}

export const slotsOf = (template: Template) => textSlots.filter((slot) => template.fr.texts[slot] !== undefined)

/** Découpe un texte long (légende, script…) pour le titre et le sous-titre du visuel. */
export function textsFromCopy(raw: string, template: Template) {
  const body = raw.replace(/(^|\s)#[\p{L}\p{N}_]+/gu, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
  const parts = body.split('\n').map((line) => line.trim()).filter(Boolean)
  const headline = (parts[0] ?? '').slice(0, 220)
  const rest = parts.slice(1).join(template.shape ? '\n' : ' ').slice(0, 400)
  const texts: Record<string, string> = {}
  if (headline) texts[textKey(template, 'headline')] = headline
  if (rest && template.fr.texts.subtitle !== undefined && template.shape !== 'name' && template.shape !== 'table') {
    texts[textKey(template, 'subtitle')] = rest
  }
  return texts
}

export function resolve(template: Template, edits: Edits, lang: Lang, image: HTMLImageElement | null, logo: HTMLImageElement | null): VisualState {
  const texts: Texts = {}
  for (const slot of slotsOf(template)) texts[slot] = edits.texts[textKey(template, slot)] ?? template[lang].texts[slot]
  return {
    layout: template.layout, texts, image, logo,
    colors: edits.colors ?? template.colors,
    font: edits.font ?? template.font,
    overlay: edits.overlay ?? template.overlay ?? 0.4,
    sample: template.sample ?? 'scene',
    moves: edits.template === template.id ? edits.moves : {},
  }
}

const KEY = 'tcc-models'

export function readModels(): Model[] {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(value) ? value.filter((item) => item?.edits?.template && item.edits.texts && item.edits.moves) : []
  } catch {
    return []
  }
}

/** Rend faux si le navigateur refuse d'enregistrer. */
export function writeModels(models: Model[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(models))
    return true
  } catch {
    return false
  }
}
