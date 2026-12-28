export const LOCAL_PHOTO_WIDTHS = [800, 1280, 1920] as const

const LOCAL_JPEG = /^(.*\/images\/)([^/?#]+)\.(jpe?g)$/i

export function localWebpSrcSet(src: string) {
  const match = src.match(LOCAL_JPEG)
  if (!match) return undefined
  const [, dir, stem] = match
  return LOCAL_PHOTO_WIDTHS.map((width) => `${dir}${stem}-${width}.webp ${width}w`).join(', ')
}

export function localWebpHref(src: string, width: (typeof LOCAL_PHOTO_WIDTHS)[number] = 800) {
  const match = src.match(LOCAL_JPEG)
  if (!match) return undefined
  const [, dir, stem] = match
  return `${dir}${stem}-${width}.webp`
}

function webpPreload(stem: string, base: string) {
  const root = base.endsWith('/') ? base : `${base}/`
  const dir = `${root}images/`
  return {
    href: `${dir}${stem}-800.webp`,
    imagesrcset: LOCAL_PHOTO_WIDTHS.map((width) => `${dir}${stem}-${width}.webp ${width}w`).join(', '),
    imagesizes: '100vw',
  }
}

export function heroPreload(base: string) {
  return webpPreload('dakh-hero-houses', base)
}

export function listingHeroStem(category: 'rooms' | 'houses') {
  return category === 'houses' ? 'dakh-dining' : 'dakh-lounge'
}

export function listingHeroPreload(category: 'rooms' | 'houses', base: string) {
  return webpPreload(listingHeroStem(category), base)
}

function withBase(base: string) {
  return base.endsWith('/') ? base : `${base}/`
}

/** Production cover variants written by the public HTML build. */
export function catalogCoverHref(
  publicSlug: string,
  base: string,
  width: (typeof LOCAL_PHOTO_WIDTHS)[number] = 800,
) {
  return `${withBase(base)}images/covers/${publicSlug}-${width}.webp`
}

export function catalogCoverSrcSet(publicSlug: string, base: string) {
  const root = withBase(base)
  return LOCAL_PHOTO_WIDTHS.map((width) => `${root}images/covers/${publicSlug}-${width}.webp ${width}w`).join(', ')
}

export function catalogCoverPreload(publicSlug: string, base: string) {
  return {
    href: catalogCoverHref(publicSlug, base, 800),
    imagesrcset: catalogCoverSrcSet(publicSlug, base),
    imagesizes: '100vw',
  }
}

export const CATALOG_GALLERY_WIDTHS = [192, 800, 1280] as const

/** Stable file stem from a catalog photo URL. Empty when the URL cannot be named safely. */
export function catalogGalleryStem(url: string) {
  try {
    const name = new URL(url).pathname.split('/').pop() ?? ''
    const stem = name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '')
    return stem || undefined
  } catch {
    return undefined
  }
}

export function catalogGalleryHref(
  url: string,
  base: string,
  width: (typeof CATALOG_GALLERY_WIDTHS)[number] = 800,
) {
  const stem = catalogGalleryStem(url)
  if (!stem) return undefined
  return `${withBase(base)}images/gallery/${stem}-${width}.webp`
}

export function catalogGallerySrcSet(url: string, base: string) {
  const stem = catalogGalleryStem(url)
  if (!stem) return undefined
  const root = withBase(base)
  return CATALOG_GALLERY_WIDTHS.map((width) => `${root}images/gallery/${stem}-${width}.webp ${width}w`).join(', ')
}
