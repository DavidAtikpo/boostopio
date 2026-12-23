import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'

export const alt = 'Boostopio · Vos publications, prêtes à partager'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function OpenGraphImage() {
  const logo = await readFile(join(process.cwd(), 'public/logo.png'))
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          background: '#001034',
          color: '#fff',
          padding: 80,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
          <img src={`data:image/png;base64,${logo.toString('base64')}`} width={88} height={88} />
          <div style={{ display: 'flex', fontSize: 32, fontWeight: 800, color: '#ff7300' }}>Boostopio</div>
        </div>
        <div style={{ display: 'flex', fontSize: 58, fontWeight: 800, lineHeight: 1.12, marginTop: 28, maxWidth: 980 }}>
          Vos publications, prêtes à partager.
        </div>
        <div style={{ display: 'flex', fontSize: 26, color: '#d3daea', marginTop: 28, maxWidth: 900 }}>
          Légendes, visuels et images pour Instagram, TikTok, YouTube, Facebook, LinkedIn et X.
        </div>
      </div>
    ),
    size,
  )
}
