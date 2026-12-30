import { site } from '../data/catalog'
import { APPROVED_CONTACT_FALLBACK, type ResolvedHotelContacts } from './publicHotelContacts'
import { publicSummary, publicTitle } from './catalog/display'
import { PUBLIC_OFFER_NOTICE } from './publicOffer'

export type PublicSeoRoute = {
  path: string
  title: string
  description: string
  index: boolean
  image?: string
}

/** Published guest site. Canonical URLs and the sitemap point here. */
export const GITHUB_PAGES_ORIGIN = 'https://anastasiia1002.github.io'
export const GITHUB_PAGES_BASE = '/dakh/'
export const DEFAULT_SHARE_IMAGE = `${GITHUB_PAGES_ORIGIN}${GITHUB_PAGES_BASE}images/dakh-facade-night-1280.webp`

export const DEFAULT_SEO: PublicSeoRoute = {
  path: '/',
  title: 'DAKH — простір для відпочинку і ресторан у Мигові',
  description: 'Простір для відпочинку і ресторан DAKH у Мигові. Буковина на смак, дотик і спокій.',
  index: true,
}

export const NOT_FOUND_SEO: PublicSeoRoute = {
  path: '/404',
  title: 'Сторінку не знайдено — DAKH',
  description: 'Цієї сторінки немає на сайті DAKH. Поверніться на головну або відкрийте номери, будиночки чи ресторан.',
  index: false,
}

export const PUBLIC_SEO_ROUTES: PublicSeoRoute[] = [
  DEFAULT_SEO,
  {
    path: '/rooms',
    title: 'Номери — DAKH Мигове',
    description: 'Номери простору для відпочинку DAKH у Мигові. Оберіть дати, щоб перевірити доступність і вартість.',
    index: true,
  },
  {
    path: '/houses',
    title: 'Будиночки — DAKH Мигове',
    description: 'Окремі будиночки DAKH у Мигові. Оберіть дати, щоб перевірити доступність і вартість.',
    index: true,
  },
  {
    path: '/menu',
    title: 'Ресторан — DAKH Мигове',
    description: 'Ресторан DAKH у Мигові. Карпатська кухня й посилання на чинне меню.',
    index: true,
  },
  {
    path: '/pro-nas',
    title: 'Про нас — DAKH Мигове',
    description: 'DAKH — простір для відпочинку і ресторан у Мигові, де сучасний спокій зустрічається з духом Карпат.',
    index: true,
  },
  {
    path: '/kontakty',
    title: 'Контакти — DAKH Мигове',
    description: `${site.address}, ${site.city}. Телефон ${site.phones[0]}.`,
    index: true,
  },
  {
    path: '/oferta',
    title: 'Договір публічної оферти — DAKH',
    description: PUBLIC_OFFER_NOTICE,
    index: true,
  },
  {
    path: '/bronuvannya',
    title: 'Бронювання — DAKH Мигове',
    description: 'Оберіть дати й кількість гостей. Суму бронювання підтверджує сервер.',
    index: true,
  },
]

export const NOINDEX_PATH_PREFIXES = ['/bronuvannya/pidtverdzhennya', '/moie-bronyuvannya', '/my-booking', '/review']

const KNOWN_EXACT_PATHS = new Set([
  ...PUBLIC_SEO_ROUTES.map((route) => route.path),
  '/hotel',
  '/gotel',
  '/sunny-park',
  '/restoran',
  '/prozhivannya',
  '/spa',
  '/my-booking',
  '/moie-bronyuvannya',
  '/bronuvannya/pidtverdzhennya',
  '/review',
])

/** Strip trailing slashes so `/rooms/` matches the listing, not a room detail. */
export function normalizePublicPath(pathname: string) {
  if (!pathname) return '/'
  const withSlash = pathname.startsWith('/') ? pathname : `/${pathname}`
  if (withSlash === '/') return '/'
  return withSlash.replace(/\/+$/, '') || '/'
}

export function isKnownPublicPath(pathname: string) {
  const path = normalizePublicPath(pathname)
  if (KNOWN_EXACT_PATHS.has(path)) return true
  if (path.startsWith('/rooms/') || path.startsWith('/houses/')) return true
  if (path.startsWith('/hotel/') || path.startsWith('/gotel/') || path.startsWith('/sunny-park/')) return true
  if (path.startsWith('/prozhivannya/')) return true
  if (path.startsWith('/bronuvannya/pidtverdzhennya/')) return true
  if (path.startsWith('/review/')) return true
  return false
}

export function seoForPath(pathname: string): PublicSeoRoute {
  const path = normalizePublicPath(pathname)
  if (path === '/review' || path.startsWith('/review/')) {
    return {
      path,
      title: 'Відгук — DAKH',
      description: 'Особисте запрошення залишити відгук. Не для пошуку.',
      index: false,
    }
  }
  if (path === '/moie-bronyuvannya' || path === '/my-booking') {
    return {
      path,
      title: 'Моє бронювання — DAKH',
      description: 'Перегляд бронювання за кодом доступу. Не для пошуку.',
      index: false,
    }
  }
  if (NOINDEX_PATH_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) {
    return {
      path,
      title: 'Підтвердження бронювання — DAKH',
      description: 'Сторінка підтвердження бронювання. Не для пошуку.',
      index: false,
    }
  }
  const exact = PUBLIC_SEO_ROUTES.find((route) => route.path === path)
  if (exact) return exact
  if (path.startsWith('/rooms/')) {
    return {
      path,
      title: 'Номер — DAKH Мигове',
      description: 'Деталі номера DAKH: місткість, фото й бронювання за датами.',
      index: true,
    }
  }
  if (path.startsWith('/houses/')) {
    return {
      path,
      title: 'Будиночок — DAKH Мигове',
      description: 'Деталі будиночка DAKH: місткість, фото й бронювання за датами.',
      index: true,
    }
  }
  if (!isKnownPublicPath(path)) {
    return { ...NOT_FOUND_SEO, path }
  }
  return { ...DEFAULT_SEO, path }
}

export function seoForDetail(
  pathname: string,
  detail: { name: string; maxGuests: number; description: string; image?: string },
): PublicSeoRoute {
  const fallback = seoForPath(pathname)
  const summary = publicSummary(detail.description).replace(/\s+/g, ' ').trim()
  const image = detail.image?.startsWith('https://') ? detail.image : undefined
  return {
    ...fallback,
    title: `${publicTitle(detail.name, detail.maxGuests)} — DAKH Мигове`,
    description: summary.slice(0, 180) || fallback.description,
    image,
  }
}

/** HTTPS origin only. An empty or invalid value means “use the published site”. */
export function resolvePublicOrigin(raw?: string | null) {
  const trimmed = raw?.trim() ?? ''
  if (!trimmed) return ''
  try {
    const url = new URL(trimmed.includes('://') ? trimmed : `https://${trimmed}`)
    if (url.protocol !== 'https:') return ''
    return `${url.protocol}//${url.host}`
  } catch {
    return ''
  }
}

export function publicSiteOrigin(raw = import.meta.env?.VITE_PUBLIC_SITE_ORIGIN) {
  return resolvePublicOrigin(raw) || GITHUB_PAGES_ORIGIN
}

/** Indexing stays off until the owner sets VITE_ALLOW_INDEXING=true for the approved domain. */
export function indexingAllowed(raw = import.meta.env?.VITE_ALLOW_INDEXING) {
  return raw === 'true'
}

export function robotsContent(index: boolean, allowIndexing = indexingAllowed()) {
  return index && allowIndexing ? 'index,follow' : 'noindex,nofollow'
}

/** GitHub Pages keeps `/dakh/`. Any other HTTPS origin uses the deployment base. */
export function canonicalBase(origin = publicSiteOrigin(), deploymentBase = import.meta.env?.BASE_URL ?? '/') {
  if (origin === GITHUB_PAGES_ORIGIN) return GITHUB_PAGES_BASE
  return deploymentBase.endsWith('/') ? deploymentBase : `${deploymentBase}/`
}

export function shareImageUrl(origin = publicSiteOrigin(), base = canonicalBase(origin)) {
  const root = origin.replace(/\/$/, '')
  const prefix = base.endsWith('/') ? base : `${base}/`
  return `${root}${prefix}images/dakh-facade-night-1280.webp`
}

/** Invitation and confirmation tokens stay out of canonical and social URLs. */
export function sharePath(pathname: string) {
  const path = normalizePublicPath(pathname)
  if (path === '/review' || path.startsWith('/review/')) return '/review'
  if (path === '/bronuvannya/pidtverdzhennya' || path.startsWith('/bronuvannya/pidtverdzhennya/')) {
    return '/bronuvannya/pidtverdzhennya'
  }
  return path
}

export function canonicalUrl(
  pathname: string,
  origin = publicSiteOrigin(),
  base = canonicalBase(origin),
) {
  if (!origin) return ''
  const path = normalizePublicPath(pathname)
  const root = origin.replace(/\/$/, '')
  const prefix = base.endsWith('/') ? base.slice(0, -1) : base
  if (path === '/') return `${root}${prefix || ''}/`
  return `${root}${prefix}${path}`
}

export function sitemapLocations(paths: readonly string[], origin = publicSiteOrigin(), base = canonicalBase(origin)) {
  const locations = paths
    .filter((path) => seoForPath(path).index)
    .map((path) => canonicalUrl(path, origin, base))
    .filter(Boolean)
  return [...new Set(locations)]
}

function postalAddress(contacts: ResolvedHotelContacts = APPROVED_CONTACT_FALLBACK) {
  return {
    '@type': 'PostalAddress',
    streetAddress: contacts.address ?? site.address,
    addressLocality: contacts.city ?? site.city,
    addressRegion: contacts.country ?? site.region,
    addressCountry: 'UA',
  }
}

function geoPoint() {
  return {
    '@type': 'GeoCoordinates',
    latitude: site.map.lat,
    longitude: site.map.lng,
  }
}

export function hotelJsonLd(
  pageUrl = canonicalUrl('/'),
  image = shareImageUrl(),
  contacts: ResolvedHotelContacts = APPROVED_CONTACT_FALLBACK,
) {
  const sameAs = [contacts.instagramUrl, contacts.facebookUrl, contacts.telegramUrl].filter(
    (href): href is string => Boolean(href),
  )
  return {
    '@context': 'https://schema.org',
    '@type': 'Hotel',
    name: contacts.name || site.hotel,
    description: DEFAULT_SEO.description,
    url: pageUrl,
    image,
    address: postalAddress(contacts),
    telephone: contacts.phones[0] ?? site.phones[0],
    email: contacts.email ?? site.email,
    checkinTime: contacts.checkIn ?? site.checkIn,
    checkoutTime: contacts.checkOut ?? site.checkOut,
    geo: geoPoint(),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  }
}

export function restaurantJsonLd(
  pageUrl = canonicalUrl('/menu'),
  image = shareImageUrl(),
  contacts: ResolvedHotelContacts = APPROVED_CONTACT_FALLBACK,
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: site.restaurant,
    description: PUBLIC_SEO_ROUTES.find((route) => route.path === '/menu')?.description,
    url: pageUrl,
    image,
    address: postalAddress(contacts),
    telephone: contacts.phones[0] ?? site.phones[0],
    servesCuisine: 'Ukrainian',
    geo: geoPoint(),
  }
}

export function breadcrumbJsonLd(
  items: readonly { name: string; path: string }[],
  origin = publicSiteOrigin(),
  base = canonicalBase(origin),
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: canonicalUrl(item.path, origin, base),
    })),
  }
}

export function accommodationJsonLd(
  detail: {
    path: string
    name: string
    description: string
    maxGuests: number
    image?: string
  },
  origin = publicSiteOrigin(),
  base = canonicalBase(origin),
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Accommodation',
    name: publicTitle(detail.name, detail.maxGuests),
    description: publicSummary(detail.description).replace(/\s+/g, ' ').trim() || undefined,
    url: canonicalUrl(detail.path, origin, base),
    image: detail.image,
    occupancy: {
      '@type': 'QuantitativeValue',
      maxValue: detail.maxGuests,
    },
  }
}

export function structuredDataForPath(
  pathname: string,
  detail?: { name: string; maxGuests: number; description: string; image?: string },
  origin = publicSiteOrigin(),
  base = canonicalBase(origin),
  contacts: ResolvedHotelContacts = APPROVED_CONTACT_FALLBACK,
) {
  const path = sharePath(pathname)
  const image = shareImageUrl(origin, base)
  if (path === '/menu') return restaurantJsonLd(canonicalUrl('/menu', origin, base), image, contacts)
  if (detail && (path.startsWith('/rooms/') || path.startsWith('/houses/'))) {
    return accommodationJsonLd({ path, ...detail, image: detail.image || image }, origin, base)
  }
  return hotelJsonLd(canonicalUrl('/', origin, base), image, contacts)
}

export function robotsTxt(origin = publicSiteOrigin(), base = canonicalBase(origin), allowIndexing = indexingAllowed()) {
  const sitemap = `${origin.replace(/\/$/, '')}${base}sitemap.xml`
  const disallow = [
    '/bronuvannya/pidtverdzhennya',
    '/dakh/bronuvannya/pidtverdzhennya',
    '/moie-bronyuvannya',
    '/dakh/moie-bronyuvannya',
    '/my-booking',
    '/dakh/my-booking',
    '/review',
    '/dakh/review',
  ]
  const lines = ['User-agent: *', allowIndexing ? 'Allow: /' : 'Allow: /']
  for (const path of disallow) lines.push(`Disallow: ${path}`)
  lines.push('', `Sitemap: ${sitemap}`, '')
  return lines.join('\n')
}
