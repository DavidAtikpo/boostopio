'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { CreditCard, LayoutDashboard, Mail, type LucideIcon, Users } from 'lucide-react'
import { useAccount } from '@/components/account-provider'
import Problem from '@/components/problem'
import { api, errorKey } from '@/lib/client'
import { copy, type ErrorKey, type Lang } from '@/lib/i18n'
import { money, plans } from '@/lib/plans'

type AdminUser = { id: string; email: string; createdAt: string; proUntil: string | null; texts: number }
type AdminPayment = { provider: string; ref: string; email: string; plan: 'month' | 'year'; amount: number; status: string; createdAt: string; paidAt: string | null }
type AdminMessage = { id: number; name: string; email: string; body: string; createdAt: string; read: boolean }

type Tab = 'overview' | 'users' | 'payments' | 'messages'
type Overview = {
  users: number
  pro: number
  week: number
  paid: number
  revenue: number
  pending: number
  texts: number
  messages: number
  unread: number
  services: Record<string, string>
}

const tabs: { id: Tab; Icon: LucideIcon }[] = [
  { id: 'overview', Icon: LayoutDashboard },
  { id: 'users', Icon: Users },
  { id: 'payments', Icon: CreditCard },
  { id: 'messages', Icon: Mail },
]

const isTab = (value: string | null): value is Tab => tabs.some((item) => item.id === value)

function when(value: string | null, lang: Lang) {
  if (!value) return '—'
  return new Date(value).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function Admin({ lang }: { lang: Lang }) {
  const t = copy[lang]
  const a = t.admin
  const { email, admin } = useAccount()
  const router = useRouter()
  const requested = useSearchParams().get('tab')
  const tab: Tab = isTab(requested) ? requested : 'overview'
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [overview, setOverview] = useState<Overview | null>(null)
  const [users, setUsers] = useState<AdminUser[]>([])
  const [payments, setPayments] = useState<AdminPayment[]>([])
  const [messages, setMessages] = useState<AdminMessage[]>([])
  const [total, setTotal] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ErrorKey | null>(null)

  async function load(next = tab, nextPage = page, q = search) {
    setBusy(true)
    setError(null)
    try {
      if (next === 'overview') setOverview(await api<Overview>('/api/admin?tab=overview', undefined, 'GET'))
      if (next === 'users') {
        const data = await api<{ users: AdminUser[]; total: number }>(`/api/admin?tab=users&q=${encodeURIComponent(q)}&page=${nextPage}`, undefined, 'GET')
        setUsers(data.users)
        setTotal(data.total)
      }
      if (next === 'payments') {
        const data = await api<{ payments: AdminPayment[]; total: number }>(`/api/admin?tab=payments&page=${nextPage}`, undefined, 'GET')
        setPayments(data.payments)
        setTotal(data.total)
      }
      if (next === 'messages') {
        const data = await api<{ messages: AdminMessage[]; total: number }>(`/api/admin?tab=messages&page=${nextPage}`, undefined, 'GET')
        setMessages(data.messages)
        setTotal(data.total)
      }
    } catch (failure) {
      setError(errorKey(failure))
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (!email || !admin) return
    setPage(0)
    void load(tab, 0, '')
    if (tab !== 'overview') {
      void api<Overview>('/api/admin?tab=overview', undefined, 'GET').then(setOverview).catch(() => {})
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [email, admin, tab])

  function switchTab(next: Tab) {
    router.replace(next === 'overview' ? '/admin' : `/admin?tab=${next}`, { scroll: false })
  }

  async function act(body: object) {
    setBusy(true)
    setError(null)
    try {
      await api('/api/admin', body)
      setOverview(await api<Overview>('/api/admin?tab=overview', undefined, 'GET'))
      await load()
    } catch (failure) {
      setError(errorKey(failure))
      setBusy(false)
    }
  }

  if (email === undefined) return <main className="wrap loading" aria-busy="true" />
  if (!email) {
    return (
      <main className="wrap narrow admin-page">
        <header className="page-head">
          <h1>{a.title}</h1>
          <p>{a.needAuth}</p>
        </header>
        <p><Link className="btn" href="/account?next=admin">{t.nav.signIn}</Link></p>
      </main>
    )
  }
  if (!admin) {
    return (
      <main className="wrap narrow admin-page">
        <header className="page-head">
          <h1>{a.forbidden}</h1>
          <p>{a.forbiddenText}</p>
        </header>
      </main>
    )
  }

  const stats = overview ? [
    [a.stats.users, overview.users],
    [a.stats.pro, overview.pro],
    [a.stats.week, overview.week],
    [a.stats.paid, overview.paid],
    [a.stats.revenue, money(overview.revenue, lang)],
    [a.stats.pending, overview.pending],
    [a.stats.texts, overview.texts],
    [a.stats.unread, overview.unread],
  ] : []

  return (
    <div className="admin-work">
      <aside className="admin-side" aria-label={a.title}>
        <section>
          <h2>{a.menu}</h2>
          {tabs.map(({ id, Icon }) => (
            <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => switchTab(id)}>
              <span className="tool-icon"><Icon size={16} aria-hidden /></span>
              {a.tabs[id]}
              {id === 'messages' && overview && overview.unread > 0 && <span className="count-pill">{overview.unread}</span>}
            </button>
          ))}
        </section>
        <div className="side-foot">
          <Link href="/">{a.home}</Link>
          <Link href="/account">{t.nav.account}</Link>
        </div>
      </aside>
      <main className="wrap admin-page">
        <header className="page-head">
          <h1>{a.tabs[tab]}</h1>
          {tab === 'overview' && <p>{a.lead}</p>}
        </header>

        <Problem lang={lang} error={error} />

        {tab === 'overview' && overview && (
          <>
            <div className="admin-grid">
              {stats.map(([label, value]) => (
                <div key={String(label)} className="stat">
                  <strong>{value}</strong>
                  <span>{label}</span>
                </div>
              ))}
            </div>
            <section className="panel">
              <h2>{a.services}</h2>
              <ul className="service-list">
                {Object.entries(overview.services).map(([name, state]) => (
                  <li key={name}><b>{a.service[name as keyof typeof a.service]}</b> {state === 'ok' ? a.ok : a.off}</li>
                ))}
              </ul>
            </section>
          </>
        )}

        {tab === 'users' && (
          <section className="panel">
            <form className="admin-search" onSubmit={(event) => { event.preventDefault(); setPage(0); void load('users', 0, search) }}>
              <label>{a.search}
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="email@" />
              </label>
              <button className="btn" disabled={busy}>{a.look}</button>
            </form>
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>{a.cols.email}</th>
                    <th>{a.cols.since}</th>
                    <th>{a.cols.pro}</th>
                    <th>{a.cols.texts}</th>
                    <th>{a.cols.actions}</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td>{user.email}</td>
                      <td>{when(user.createdAt, lang)}</td>
                      <td>{when(user.proUntil, lang)}</td>
                      <td>{user.texts}</td>
                      <td className="admin-actions">
                        <button type="button" className="text-link" disabled={busy} onClick={() => void act({ action: 'grant', userId: user.id, days: plans.month.days })}>{a.grantMonth}</button>
                        <button type="button" className="text-link" disabled={busy} onClick={() => void act({ action: 'grant', userId: user.id, days: plans.year.days })}>{a.grantYear}</button>
                        <button type="button" className="text-link" disabled={busy} onClick={() => void act({ action: 'revoke', userId: user.id })}>{a.revoke}</button>
                        <button type="button" className="text-link" disabled={busy} onClick={() => {
                          if (window.confirm(a.confirmUser)) void act({ action: 'deleteUser', userId: user.id })
                        }}>{a.remove}</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!users.length && <p className="count">{a.empty}</p>}
            <Pager page={page} total={total} onPage={(next) => { setPage(next); void load('users', next, search) }} label={a.page} />
          </section>
        )}

        {tab === 'payments' && (
          <section className="panel">
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>{a.cols.email}</th>
                    <th>{a.cols.provider}</th>
                    <th>{a.cols.plan}</th>
                    <th>{a.cols.amount}</th>
                    <th>{a.cols.status}</th>
                    <th>{a.cols.date}</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((item) => (
                    <tr key={`${item.provider}-${item.ref}`}>
                      <td>{item.email}</td>
                      <td>{item.provider}</td>
                      <td>{item.plan === 'year' ? t.pro.year : t.pro.month}</td>
                      <td>{money(item.amount, lang)}</td>
                      <td>{a.status[item.status as keyof typeof a.status] ?? item.status}</td>
                      <td>{when(item.paidAt ?? item.createdAt, lang)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!payments.length && <p className="count">{a.empty}</p>}
            <Pager page={page} total={total} onPage={(next) => { setPage(next); void load('payments', next) }} label={a.page} />
          </section>
        )}

        {tab === 'messages' && (
          <section className="panel">
            {messages.map((item) => (
              <article key={item.id} className={item.read ? 'admin-msg' : 'admin-msg unread'}>
                <header>
                  <strong>{item.name}</strong>
                  <span>{item.email}</span>
                  <time>{when(item.createdAt, lang)}</time>
                </header>
                <p>{item.body}</p>
                <div className="admin-actions">
                  {!item.read && <button type="button" className="text-link" disabled={busy} onClick={() => void act({ action: 'readMessage', id: item.id })}>{a.markRead}</button>}
                  <button type="button" className="text-link" disabled={busy} onClick={() => {
                    if (window.confirm(a.confirmMessage)) void act({ action: 'deleteMessage', id: item.id })
                  }}>{a.remove}</button>
                </div>
              </article>
            ))}
            {!messages.length && <p className="count">{a.empty}</p>}
            <Pager page={page} total={total} onPage={(next) => { setPage(next); void load('messages', next) }} label={a.page} />
          </section>
        )}
      </main>
    </div>
  )
}

function Pager({ page, total, onPage, label }: { page: number; total: number; onPage: (page: number) => void; label: string }) {
  const last = Math.max(0, Math.ceil(total / 30) - 1)
  if (last <= 0) return null
  return (
    <p className="pager">
      <button type="button" className="text-link" disabled={page <= 0} onClick={() => onPage(page - 1)}>←</button>
      {label} {page + 1} / {last + 1}
      <button type="button" className="text-link" disabled={page >= last} onClick={() => onPage(page + 1)}>→</button>
    </p>
  )
}
