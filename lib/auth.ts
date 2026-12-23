import 'server-only'
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { query } from './db'

const COOKIE = 'tcc_session'
const DAYS = 60
const MAX_ATTEMPTS = 5

export type User = { id: string; email: string; proUntil?: Date | null }

const hash = (value: string) => createHash('sha256').update(value).digest('hex')

export function cleanEmail(value: unknown) {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : ''
  return email.length <= 200 && /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email) ? email : null
}

/** Un seul code valable par adresse : le nouveau remplace l'ancien. */
export async function createCode(email: string) {
  const code = String(randomInt(1_000_000)).padStart(6, '0')
  await query(
    `INSERT INTO login_codes (email, code_hash, expires_at) VALUES ($1, $2, now() + interval '10 minutes')
     ON CONFLICT (email) DO UPDATE SET code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0`,
    [email, hash(`${email}:${code}`)],
  )
  return code
}

/** Vérifie le code, crée le compte au premier passage et ouvre la session. */
export async function signIn(email: string, code: string): Promise<boolean> {
  // L'essai est compté avant la comparaison, pour que des requêtes simultanées ne dépassent pas la limite.
  const [row] = await query<{ code_hash: string }>(
    'UPDATE login_codes SET attempts = attempts + 1 WHERE email = $1 AND expires_at > now() AND attempts < $2 RETURNING code_hash',
    [email, MAX_ATTEMPTS],
  )
  const given = hash(`${email}:${code}`)
  if (!row || !timingSafeEqual(Buffer.from(row.code_hash), Buffer.from(given))) return false
  const used = await query('DELETE FROM login_codes WHERE email = $1 AND code_hash = $2 RETURNING email', [email, given])
  if (!used.length) return false

  const [user] = await query<User>('INSERT INTO users (email) VALUES ($1) ON CONFLICT (email) DO UPDATE SET email = excluded.email RETURNING id, email', [email])
  const token = randomBytes(32).toString('base64url')
  await query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))', [hash(token), user.id, DAYS])
  await query('DELETE FROM sessions WHERE expires_at < now()')
  await query('DELETE FROM login_codes WHERE expires_at < now()')
  ;(await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: DAYS * 86_400 })
  return true
}

export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value
  if (!token) return null
  const [user] = await query<User>('SELECT u.id, u.email, u.pro_until AS "proUntil" FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now()', [hash(token)])
  return user ?? null
}

export const isPro = (user: User | null) => Boolean(user?.proUntil && user.proUntil.getTime() > Date.now())

export async function signOut() {
  const jar = await cookies()
  const token = jar.get(COOKIE)?.value
  jar.delete(COOKIE)
  if (token) await query('DELETE FROM sessions WHERE token_hash = $1', [hash(token)])
}
