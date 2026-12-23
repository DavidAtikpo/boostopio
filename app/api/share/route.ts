import { createHash } from 'node:crypto'
import { currentUser, isPro } from '@/lib/auth'
import { fail, guard } from '@/lib/guard'

const MAX = 8 * 1024 * 1024
const PNG = [0x89, 0x50, 0x4e, 0x47]

export async function POST(request: Request) {
  if (Number(request.headers.get('content-length')) > MAX + 4096) return fail('invalid', 413)
  const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env
  if (!cloud || !key || !secret) return fail('config', 503)

  if (!isPro(await currentUser().catch(() => null))) return fail('pro', 403)

  const blocked = guard(request, 'share', 10, 200)
  if (blocked) return blocked

  const file = (await request.formData().catch(() => null))?.get('file')
  if (!(file instanceof File) || file.size > MAX) return fail('invalid', 400)
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer())
  if (!PNG.every((byte, index) => head[index] === byte)) return fail('invalid', 400)

  const folder = 'tcc-creator'
  const timestamp = String(Math.floor(Date.now() / 1000))
  const form = new FormData()
  form.set('file', file, 'visual.png')
  form.set('folder', folder)
  form.set('timestamp', timestamp)
  form.set('api_key', key)
  form.set('signature', createHash('sha1').update(`folder=${folder}&timestamp=${timestamp}${secret}`).digest('hex'))

  try {
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: 'POST', body: form, signal: AbortSignal.timeout(30_000) })
    if (!response.ok) throw new Error(`status ${response.status}`)
    const { secure_url: url } = await response.json()
    return Response.json({ url })
  } catch (error) {
    console.error('share', error instanceof Error ? error.message : 'unknown')
    return fail('failed', 502)
  }
}
