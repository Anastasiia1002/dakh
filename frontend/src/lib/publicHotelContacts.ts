import { site } from '../data/catalog'
import { resolveHotelSlug, resolvePublicApiBaseUrl } from './publicBooking/config'
import { cachedPublicGet } from './publicBooking/publicGetCache'

export type PublicHotelContacts = {
  hotelSlug: string
  name: string
  phone: string | null
  phoneSecondary: string | null
  email: string | null
  address: string | null
  city: string | null
  country: string | null
  checkInTime: string | null
  checkOutTime: string | null
  receptionHours: string | null
  instagramUrl: string | null
  facebookUrl: string | null
  telegramUrl: string | null
  viberUrl: string | null
  whatsappUrl: string | null
}

export type ResolvedHotelContacts = {
  source: 'api' | 'fallback'
  name: string
  phones: string[]
  phoneHrefs: string[]
  email: string | null
  address: string | null
  city: string | null
  country: string | null
  checkIn: string | null
  checkOut: string | null
  receptionHours: string | null
  instagramUrl: string | null
  facebookUrl: string | null
  telegramUrl: string | null
  viberUrl: string | null
  whatsappUrl: string | null
}

/**
 * Approved published fallback used only when the public contact API is unavailable
 * or the new backend contract is not deployed yet. CRM remains the source of truth
 * once GET /hotels/:slug succeeds.
 */
export const APPROVED_CONTACT_FALLBACK: ResolvedHotelContacts = {
  source: 'fallback',
  name: site.hotel,
  phones: [...site.phones],
  phoneHrefs: [...site.phoneHrefs],
  email: site.email,
  address: site.address,
  city: site.city,
  country: site.region,
  checkIn: site.checkIn,
  checkOut: site.checkOut,
  receptionHours: null,
  instagramUrl: site.instagram,
  facebookUrl: null,
  telegramUrl: site.telegramHref,
  viberUrl: site.viberHref,
  whatsappUrl: site.whatsappHref,
}

export const PUBLIC_CONTACT_CACHE_TTL_MS = 60_000

let inflight: Promise<ResolvedHotelContacts> | null = null
let cached: { expiresAt: number; value: ResolvedHotelContacts } | null = null

export function telHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, '')
  if (digits.startsWith('+')) return `tel:${digits}`
  if (digits.startsWith('380')) return `tel:+${digits}`
  if (digits.startsWith('0')) return `tel:+38${digits}`
  return `tel:${digits}`
}

export function resolveHotelContacts(payload: PublicHotelContacts | null): ResolvedHotelContacts {
  if (!payload) return APPROVED_CONTACT_FALLBACK
  const phones = [payload.phone, payload.phoneSecondary].filter((value): value is string => Boolean(value?.trim()))
  return {
    source: 'api',
    name: payload.name?.trim() || site.hotel,
    phones,
    phoneHrefs: phones.map(telHref),
    email: payload.email,
    address: payload.address,
    city: payload.city,
    country: payload.country,
    checkIn: payload.checkInTime,
    checkOut: payload.checkOutTime,
    receptionHours: payload.receptionHours,
    instagramUrl: payload.instagramUrl,
    facebookUrl: payload.facebookUrl,
    telegramUrl: payload.telegramUrl,
    viberUrl: payload.viberUrl,
    whatsappUrl: payload.whatsappUrl,
  }
}

export async function loadPublicHotelContacts(
  fetchImpl: typeof fetch = fetch,
): Promise<ResolvedHotelContacts> {
  if (cached && cached.expiresAt > Date.now()) return cached.value
  if (inflight) return inflight
  inflight = fetchPublicHotelContacts(fetchImpl)
    .then((value) => {
      cached = { value, expiresAt: Date.now() + PUBLIC_CONTACT_CACHE_TTL_MS }
      return value
    })
    .finally(() => {
      inflight = null
    })
  return inflight
}

export function clearPublicHotelContactsCache() {
  cached = null
  inflight = null
}

async function fetchPublicHotelContacts(fetchImpl: typeof fetch): Promise<ResolvedHotelContacts> {
  const base = resolvePublicApiBaseUrl()
  if (!base) return APPROVED_CONTACT_FALLBACK
  const slug = resolveHotelSlug()
  const path = `/hotels/${encodeURIComponent(slug)}`
  try {
    const payload = await cachedPublicGet(
      `${base}|${path}`,
      async () => {
        const response = await fetchImpl(`${base.replace(/\/+$/, '')}${path}`)
        if (!response.ok) throw new Error('PUBLIC_HOTEL_CONTACTS_UNAVAILABLE')
        return (await response.json()) as PublicHotelContacts
      },
      undefined,
      PUBLIC_CONTACT_CACHE_TTL_MS,
    )
    return resolveHotelContacts(payload)
  } catch {
    return cached?.value ?? APPROVED_CONTACT_FALLBACK
  }
}
