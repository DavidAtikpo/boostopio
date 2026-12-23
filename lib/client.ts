import type { ErrorKey } from './i18n'

export type Variant = { label: string; text: string; file?: 'csv' }
export type Saved = { id: number; tool: string; network: string; topic: string; variants: Variant[] }

export class ApiFailure extends Error {
  constructor(public key: ErrorKey) {
    super(key)
  }
}

/** Appelle une route du site ; toute erreur devient une clé de message traduisible. */
export async function api<T>(path: string, body?: FormData | object, method = 'POST'): Promise<T> {
  const isForm = body instanceof FormData
  const response = await fetch(path, {
    method,
    headers: isForm || !body ? undefined : { 'content-type': 'application/json' },
    body: isForm || !body ? body : JSON.stringify(body),
  }).catch(() => {
    throw new ApiFailure('network')
  })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) throw new ApiFailure(data?.error ?? 'failed')
  return data as T
}

export const errorKey = (error: unknown): ErrorKey => (error instanceof ApiFailure ? error.key : 'failed')

const KEY = 'tcc-history'

export function readHistory(): Saved[] {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

export function writeHistory(items: Saved[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items.slice(0, 30)))
  } catch {
    // Stockage plein ou bloqué : l'historique est un confort, la génération reste affichée.
  }
}
