import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Développement seulement : sans cela, la page ouverte par 127.0.0.1 s'affiche mais reste inactive.
  allowedDevOrigins: ['127.0.0.1'],
}

export default nextConfig
