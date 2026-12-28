import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { loadEnv, type Plugin } from 'vite'
import { defineConfig } from 'vite'
import { accommodationHotelMapError } from './src/lib/catalog/hotelMap.ts'
import {
  productionApiBaseUrlError,
  resolvePublicApiBaseUrlFromValues,
  stagingApiBaseUrlError,
} from './src/lib/publicBooking/productionApiUrl.ts'
import { resolveSiteBase } from './src/lib/siteBase.ts'

function redirectToBase(base: string): Plugin {
  return {
    name: 'redirect-to-base',
    configureServer(server) {
      if (base === '/') return
      server.middlewares.use((req, res, next) => {
        if (req.url === '/') {
          res.statusCode = 302
          res.setHeader('Location', base)
          res.end()
          return
        }
        next()
      })
    },
  }
}

function requireProductionApiUrl(): Plugin {
  return {
    name: 'require-production-api-url',
    apply: 'build',
    configResolved(config) {
      const fileEnv = loadEnv(config.mode, config.root, 'VITE_')
      const resolved = resolvePublicApiBaseUrlFromValues({
        VITE_PUBLIC_API_BASE_URL: process.env.VITE_PUBLIC_API_BASE_URL ?? fileEnv.VITE_PUBLIC_API_BASE_URL,
        VITE_API_BASE_URL: process.env.VITE_API_BASE_URL ?? fileEnv.VITE_API_BASE_URL,
      })
      const error = config.mode === 'staging' ? stagingApiBaseUrlError(resolved) : productionApiBaseUrlError(resolved)
      if (error) throw new Error(error)
      const mapError = accommodationHotelMapError({
        VITE_ACCOMMODATION_HOTEL_MAP:
          process.env.VITE_ACCOMMODATION_HOTEL_MAP ?? fileEnv.VITE_ACCOMMODATION_HOTEL_MAP,
        VITE_PUBLIC_HOTEL_SLUG: process.env.VITE_PUBLIC_HOTEL_SLUG ?? fileEnv.VITE_PUBLIC_HOTEL_SLUG,
      })
      if (mapError) throw new Error(mapError)
    },
  }
}

export default defineConfig(() => {
  if (!process.env.VITE_PUBLIC_SITE_ORIGIN && process.env.VERCEL === '1') {
    const host = (process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || '').replace(/^https?:\/\//, '')
    if (host) process.env.VITE_PUBLIC_SITE_ORIGIN = `https://${host}`
  }
  const base = resolveSiteBase({
    DAKH_SITE_BASE: process.env.DAKH_SITE_BASE,
    VERCEL: process.env.VERCEL,
  })
  return {
    base,
    plugins: [react(), tailwindcss(), redirectToBase(base), requireProductionApiUrl()],
    server: {
      host: true,
      port: 5173,
    },
    preview: {
      host: true,
      port: 4173,
    },
  }
})
