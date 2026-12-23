import 'server-only'
import nodemailer, { type SendMailOptions } from 'nodemailer'

export const mailReady = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)

export async function sendMail(message: Pick<SendMailOptions, 'to' | 'replyTo' | 'subject' | 'text'>) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM, SMTP_FROM_EMAIL } = process.env
  const port = Number(SMTP_PORT) || 587
  await nodemailer
    .createTransport({ host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS }, connectionTimeout: 15_000 })
    .sendMail({ from: { name: SMTP_FROM || 'Boostopio', address: SMTP_FROM_EMAIL || SMTP_USER! }, ...message })
}
