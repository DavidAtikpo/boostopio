'use client'

import { createContext, type ReactNode, useContext, useEffect, useState } from 'react'
import { api, errorKey, readHistory, type Saved, writeHistory } from '@/lib/client'
import type { ErrorKey } from '@/lib/i18n'
import { isActive, type Provider } from '@/lib/plans'

type Account = {
  /** undefined : pas encore vérifié. null : visiteur sans compte. */
  email: string | null | undefined
  /** Fin de l'offre Pro, ou null. */
  proUntil: string | null
  pro: boolean
  /** Moyens de paiement configurés sur le serveur. */
  providers: Provider[]
  admin: boolean
  refresh: () => Promise<void>
  history: Saved[]
  syncError: ErrorKey | null
  save: (item: Saved) => void
  erase: (what: { id: number } | { tool: string }) => Promise<void>
  signedIn: (email: string) => Promise<void>
  signOut: () => Promise<void>
  removeAccount: () => Promise<void>
}

const AccountContext = createContext<Account | null>(null)

export function useAccount() {
  const account = useContext(AccountContext)
  if (!account) throw new Error('AccountProvider manquant')
  return account
}

const byDate = (items: Saved[]) => items.toSorted((a, b) => b.id - a.id)
const replace = (items: Saved[], item: Saved) => byDate([item, ...items.filter((other) => other.id !== item.id)])

export default function AccountProvider({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState<string | null | undefined>(undefined)
  const [proUntil, setProUntil] = useState<string | null>(null)
  const [providers, setProviders] = useState<Provider[]>([])
  const [admin, setAdmin] = useState(false)
  const [history, setHistory] = useState<Saved[]>([])
  const [syncError, setSyncError] = useState<ErrorKey | null>(null)

  // Le navigateur sert de file d'attente : un texte n'en sort qu'une fois enregistré dans le compte.
  async function push() {
    const pending = readHistory()
    if (!pending.length) return
    await api('/api/history', { items: pending })
    const sent = new Set(pending.map((item) => JSON.stringify(item)))
    writeHistory(readHistory().filter((item) => !sent.has(JSON.stringify(item))))
  }

  function failed(error: unknown) {
    const key = errorKey(error)
    setSyncError(key)
    if (key === 'auth') {
      setEmail(null)
      setAdmin(false)
      setHistory(readHistory())
    }
  }

  async function sync() {
    try {
      await push()
      const { items } = await api<{ items: Saved[] }>('/api/history', undefined, 'GET')
      setHistory(readHistory().reduce(replace, items))
      setSyncError(null)
    } catch (error) {
      failed(error)
    }
  }

  async function load() {
    const account = await api<{ email: string | null; proUntil: string | null; providers: Provider[]; admin?: boolean }>('/api/account', undefined, 'GET')
    setEmail(account.email)
    setProUntil(account.proUntil)
    setProviders(account.providers)
    setAdmin(Boolean(account.admin))
    return account
  }

  useEffect(() => {
    setHistory(readHistory())
    load().then(
      (account) => { if (account.email) void sync() },
      () => setEmail(null),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function save(item: Saved) {
    writeHistory(replace(readHistory(), item))
    setHistory((items) => replace(items, item))
    if (email) push().then(() => setSyncError(null), failed)
  }

  async function erase(what: { id: number } | { tool: string }) {
    const keep = (item: Saved) => ('id' in what ? item.id !== what.id : item.tool !== what.tool)
    if (email) await api('/api/history', what, 'DELETE')
    writeHistory(readHistory().filter(keep))
    setHistory((items) => items.filter(keep))
  }

  async function signedIn(address: string) {
    setEmail(address)
    await load().catch(() => {})
    await sync()
  }

  function forget() {
    writeHistory([])
    setHistory([])
    setSyncError(null)
    setEmail(null)
    setProUntil(null)
    setAdmin(false)
  }

  async function refresh() {
    await load()
  }

  async function signOut() {
    await push()
    await api('/api/auth/logout', {})
    forget()
  }

  async function removeAccount() {
    await api('/api/account', undefined, 'DELETE')
    forget()
  }

  return <AccountContext value={{ email, proUntil, pro: isActive(proUntil), providers, admin, refresh, history, syncError, save, erase, signedIn, signOut, removeAccount }}>{children}</AccountContext>
}
