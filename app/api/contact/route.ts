import { saveMessage } from '@/lib/admin'
import { fail, guard } from '@/lib/guard'
import { mailReady, sendMail } from '@/lib/mail'

const line = (value: unknown, max: number) => (typeof value === 'string' ? value.replace(/[\r\n]+/g, ' ').trim().slice(0, max) : '')

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const name = line(body?.name, 100)
  const email = line(body?.email, 200)
  const message = typeof body?.message === 'string' ? body.message.trim().slice(0, 5000) : ''
  if (!name || !message || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email)) return fail('invalid', 400)
  // Champ invisible : seul un robot le remplit.
  if (body.website) return Response.json({ ok: true })

  const blocked = guard(request, 'contact', 5, 100)
  if (blocked) return blocked

  try {
    await saveMessage(name, email, message)
    const to = process.env.CONTACT_EMAIL
    if (mailReady() && to) {
      try {
        await sendMail({ to, replyTo: { name, address: email }, subject: `Boostopio · message de ${name}`, text: `${message}\n\n${name}\n${email}` })
      } catch (error) {
        console.error('contact-mail', (error as { code?: string }).code ?? 'unknown')
      }
    }
    return Response.json({ ok: true })
  } catch (error) {
    console.error('contact', (error as { code?: string }).code ?? 'unknown')
    return fail('failed', 502)
  }
}
