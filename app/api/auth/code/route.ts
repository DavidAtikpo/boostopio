import { cleanEmail, createCode } from '@/lib/auth'
import { fail, guard, take } from '@/lib/guard'
import { mailReady, sendMail } from '@/lib/mail'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const email = cleanEmail(body?.email)
  if (!email) return fail('invalid', 400)
  if (!process.env.DATABASE_URL || !mailReady()) return fail('config', 503)

  const blocked = guard(request, 'code', 10, 300)
  if (blocked) return blocked
  // Par adresse aussi : personne ne doit pouvoir inonder la boîte d'un autre.
  if (!take(`code:${email}`, 5, 3_600_000)) return fail('limit', 429)

  try {
    const code = await createCode(email)
    const english = body.lang === 'en'
    await sendMail({
      to: email,
      subject: english ? `${code} is your Boostopio code` : `${code} est votre code Boostopio`,
      text: english
        ? `Your sign-in code: ${code}\n\nIt is valid for 10 minutes and works once. If you did not request it, ignore this email.`
        : `Votre code de connexion : ${code}\n\nIl est valable 10 minutes et ne sert qu'une fois. Si vous ne l'avez pas demandé, ignorez cet e-mail.`,
    })
    return Response.json({ ok: true })
  } catch (error) {
    console.error('auth/code', (error as { code?: string }).code ?? 'unknown')
    return fail('failed', 502)
  }
}
