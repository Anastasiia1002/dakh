import { useEffect, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'
import { heroPreload, listingHeroPreload } from '../lib/localPhoto'
import {
  breadcrumbJsonLd,
  canonicalBase,
  canonicalUrl,
  normalizePublicPath,
  publicSiteOrigin,
  robotsContent,
  seoForPath,
  shareImageUrl,
  sharePath,
  structuredDataForPath,
  type PublicSeoRoute,
} from '../lib/seo'
import { usePublicHotelContacts } from '../lib/usePublicHotelContacts'

function upsertMeta(selector: string, attributes: Record<string, string>) {
  let node = document.head.querySelector(selector) as HTMLMetaElement | HTMLLinkElement | null
  if (!node) {
    const tag = selector.startsWith('link') || attributes.rel ? 'link' : 'meta'
    node = document.createElement(tag) as HTMLMetaElement | HTMLLinkElement
    document.head.appendChild(node)
  }
  for (const [key, value] of Object.entries(attributes)) {
    node.setAttribute(key, value)
  }
}

let pageSeo: PublicSeoRoute | null = null
const pageSeoListeners = new Set<() => void>()

export function setPageSeo(seo: PublicSeoRoute | null) {
  pageSeo = seo
  pageSeoListeners.forEach((listener) => listener())
}

function usePageSeo() {
  return useSyncExternalStore(
    (listener) => {
      pageSeoListeners.add(listener)
      return () => pageSeoListeners.delete(listener)
    },
    () => pageSeo,
    () => pageSeo,
  )
}

function breadcrumbsFor(pathname: string, title: string) {
  const path = sharePath(pathname)
  if (path === '/' || path === '/404') return null
  const items = [{ name: 'Головна', path: '/' }]
  if (path.startsWith('/rooms/')) items.push({ name: 'Номери', path: '/rooms' })
  if (path.startsWith('/houses/')) items.push({ name: 'Будиночки', path: '/houses' })
  items.push({ name: title.replace(/ — DAKH.*$/, ''), path })
  return breadcrumbJsonLd(items)
}

export function DocumentHead() {
  const { pathname } = useLocation()
  const contacts = usePublicHotelContacts()
  const override = usePageSeo()
  const routeSeo = seoForPath(pathname)
  const seo =
    override && normalizePublicPath(override.path) === normalizePublicPath(pathname) ? override : routeSeo
  const origin = publicSiteOrigin()
  const canonical = canonicalUrl(sharePath(pathname), origin, canonicalBase(origin))
  const image = seo.image || shareImageUrl(origin, canonicalBase(origin))
  const robots = robotsContent(seo.index)

  useEffect(() => {
    document.title = seo.title
    upsertMeta('meta[name="description"]', { name: 'description', content: seo.description })
    upsertMeta('meta[name="robots"]', { name: 'robots', content: robots })
    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: seo.title })
    upsertMeta('meta[property="og:description"]', { property: 'og:description', content: seo.description })
    upsertMeta('meta[property="og:type"]', { property: 'og:type', content: 'website' })
    upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: 'DAKH' })
    upsertMeta('meta[property="og:locale"]', { property: 'og:locale', content: 'uk_UA' })
    upsertMeta('meta[property="og:image"]', { property: 'og:image', content: image })
    upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' })
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: seo.title })
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: seo.description })
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: image })
    if (canonical) {
      upsertMeta('link[rel="canonical"]', { rel: 'canonical', href: canonical })
      upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonical })
    }
    let json = document.getElementById('dakh-hotel-jsonld')
    if (!json) {
      json = document.createElement('script')
      json.id = 'dakh-hotel-jsonld'
      json.setAttribute('type', 'application/ld+json')
      document.head.appendChild(json)
    }
    json.textContent = JSON.stringify(structuredDataForPath(pathname, undefined, origin, canonicalBase(origin), contacts))
    const crumbs = breadcrumbsFor(pathname, seo.title)
    let crumbNode = document.getElementById('dakh-breadcrumb-jsonld')
    if (crumbs) {
      if (!crumbNode) {
        crumbNode = document.createElement('script')
        crumbNode.id = 'dakh-breadcrumb-jsonld'
        crumbNode.setAttribute('type', 'application/ld+json')
        document.head.appendChild(crumbNode)
      }
      crumbNode.textContent = JSON.stringify(crumbs)
    } else if (crumbNode) {
      crumbNode.remove()
    }
    const existing = document.getElementById('dakh-hero-preload')
    const listing = seo.path === '/rooms' ? 'rooms' : seo.path === '/houses' ? 'houses' : null
    const preload =
      seo.path === '/'
        ? heroPreload(import.meta.env.BASE_URL ?? '/')
        : listing
          ? listingHeroPreload(listing, import.meta.env.BASE_URL ?? '/')
          : null
    if (preload) {
      upsertMeta('link#dakh-hero-preload', {
        id: 'dakh-hero-preload',
        rel: 'preload',
        as: 'image',
        type: 'image/webp',
        href: preload.href,
        imagesrcset: preload.imagesrcset,
        imagesizes: preload.imagesizes,
        fetchpriority: 'high',
      })
    } else if (existing) {
      existing.remove()
    }
  }, [canonical, contacts, image, pathname, robots, seo.description, seo.index, seo.path, seo.title])

  return null
}
