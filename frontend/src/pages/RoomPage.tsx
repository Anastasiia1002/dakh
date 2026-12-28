import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { AmenityIcon } from '../components/AmenityIcon'
import { CatalogState } from '../components/CatalogState'
import { Photo } from '../components/Photo'
import { RoomCard } from '../components/RoomCard'
import { site } from '../data/catalog'
import { setPageSeo } from '../components/DocumentHead'
import { seoForDetail } from '../lib/seo'
import { PAGE_SHELL } from '../lib/layout'
import { siteBtnGhost, siteLink } from '../lib/siteChrome'
import { amenityGroups, cardAmenities, detailPreviewAmenities, showAmenityGroupHeading } from '../lib/catalog/amenities'
import {
  capacityLabel,
  galleryImages,
  kindLabel,
  publicDescription,
  publicTitle,
  stayPolicyLine,
  titleIncludesCapacity,
} from '../lib/catalog/display'
import {
  apiHotelSlug,
  categoryBase,
  categoryLabel,
  toApiAccommodationSlug,
  toPublicAccommodationSlug,
  type AccommodationCategory,
} from '../lib/catalog/categories'
import { catalogRedirect } from '../lib/catalog/routes'
import { accommodationsForAvailability, LISTING_CHECKING_COPY } from '../lib/catalog/listingAvailability'
import { useAccommodation, useAccommodationList } from '../lib/catalog/useAccommodations'
import { useListingAvailability } from '../lib/catalog/useListingAvailability'
import { stayUrlFromSearch } from '../lib/publicBooking/stayUrl'
import type { PublicAccommodation, PublicAmenity } from '../lib/publicBooking/types'

const PhotoGallery = lazy(async () => ({ default: (await import('../components/PhotoGallery')).PhotoGallery }))

const ActiveRoomBooking =
  import.meta.env?.VITE_BOOKING_ENABLED === 'true'
    ? lazy(() => import('../components/booking/RoomBooking').then((module) => ({ default: module.RoomBooking })))
    : null

function DeferredGallery({
  images,
  lightboxImages,
  title,
}: {
  images: PublicAccommodation['images']
  lightboxImages: PublicAccommodation['images']
  title: string
}) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const idle = window.requestIdleCallback?.bind(window)
    if (idle) {
      const id = idle(() => setReady(true), { timeout: 1800 })
      return () => window.cancelIdleCallback?.(id)
    }
    const timer = window.setTimeout(() => setReady(true), 1)
    return () => window.clearTimeout(timer)
  }, [])
  if (!ready) return <GalleryReserve />
  return (
    <Suspense fallback={<GalleryReserve />}>
      <PhotoGallery images={images} lightboxImages={lightboxImages} title={title} />
    </Suspense>
  )
}

function GalleryReserve() {
  return (
    <div className="mx-auto mt-6 max-w-6xl px-4 sm:mt-8 sm:px-6" aria-hidden="true">
      <div className="h-10" />
      <div className="mt-4 bg-beige" style={{ aspectRatio: '3 / 2' }} />
      <div className="mt-3 h-16" />
    </div>
  )
}

export function RoomPage({ category }: { category: AccommodationCategory }) {
  const { slug = '' } = useParams()
  const location = useLocation()
  const redirect = catalogRedirect(location.pathname)
  if (redirect) return <Navigate to={redirect} replace />

  const decoded = decodeURIComponent(slug)
  const apiSlug = toApiAccommodationSlug(category, decoded)
  if (!apiSlug) return <Navigate to={categoryBase(category)} replace />

  return <AccommodationDetail category={category} apiSlug={apiSlug} />
}

function AccommodationDetail({ category, apiSlug }: { category: AccommodationCategory; apiSlug: string }) {
  const [params] = useSearchParams()
  const stay = stayUrlFromSearch(params)
  const detail = useAccommodation(category, apiSlug)
  const related = useAccommodationList(category)
  const availability = useListingAvailability(category, stay)
  const room = detail.item
  const images = room ? galleryImages(room) : []
  const others = related.items.filter((item) => item.slug !== apiSlug)
  const suggested =
    availability.phase === 'ready' ? accommodationsForAvailability(others, availability.ids) : others
  const listPath = categoryBase(category)
  const listLabel = categoryLabel(category)
  const title = room ? publicTitle(room.name, room.maxGuests) : ''

  const opening = images[0]
  const publicSlug = toPublicAccommodationSlug(category, apiSlug)
  const highlights = room ? cardAmenities(room.amenities, 3) : []

  useEffect(() => {
    if (!room) return
    const path = `${categoryBase(category)}/${toPublicAccommodationSlug(category, room.slug)}`
    setPageSeo(
      seoForDetail(path, {
        name: room.name,
        maxGuests: room.maxGuests,
        description: room.description,
        image: room.cover?.url,
      }),
    )
    return () => setPageSeo(null)
  }, [category, room])

  return (
    <article>
      {detail.status === 'ready' && room && opening ? (
        <section className="photo-grain relative min-h-[42svh] md:min-h-[56vh]">
          <Photo
            src={opening.url}
            alt={opening.alt || title}
            tone={false}
            priority
            sizes="100vw"
            coverKey={publicSlug}
            className="absolute inset-0 h-full w-full"
          />
          <div className="absolute inset-0 bg-wood/40" />
          <div className={`relative flex min-h-[42svh] flex-col justify-end pb-16 pt-28 md:min-h-[56vh] md:pb-20 ${PAGE_SHELL}`}>
            <nav aria-label="Шлях" className="text-sm font-medium text-linen/80">
              <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <li>
                  <Link to="/" className="underline decoration-linen/30 underline-offset-4 hover:text-linen">
                    Головна
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <Link to={listPath} className="underline decoration-linen/30 underline-offset-4 hover:text-linen">
                    {listLabel}
                  </Link>
                </li>
              </ol>
            </nav>
            <p className="kicker mt-5 text-linen/80">{kindLabel(room.kind)}</p>
            <h1 className="mt-3 max-w-3xl font-display text-4xl leading-[1.08] text-balance text-linen sm:text-5xl md:text-7xl">
              {title}
            </h1>
            {titleIncludesCapacity(room.name, room.maxGuests) ? null : (
              <p className="mt-3 text-sm text-linen/90">{capacityLabel(room.maxGuests)}</p>
            )}
            {highlights.length > 0 ? (
              <ul className="mt-4 flex max-w-xl flex-wrap gap-x-5 gap-y-1 text-sm text-linen/85">
                {highlights.map((item) => (
                  <li key={item.key}>{item.label}</li>
                ))}
              </ul>
            ) : null}
          </div>
        </section>
      ) : detail.status === 'ready' && room ? (
        <header className={`pt-28 ${PAGE_SHELL}`}>
          <h1 className="max-w-4xl font-display text-5xl leading-[1.08] text-balance">{title}</h1>
        </header>
      ) : (
        <div className="min-h-[42svh] bg-wood md:min-h-[56vh]" aria-hidden="true" />
      )}

      {detail.status === 'loading' || (detail.status === 'ready' && room && images.length > 0) ? (
        detail.status === 'ready' && room && images.length > 0 ? (
          <DeferredGallery key={room.id} images={images} lightboxImages={images} title={title} />
        ) : (
          <GalleryReserve />
        )
      ) : null}

      <section className={`mt-8 grid items-start gap-10 pb-28 lg:mt-14 lg:grid-cols-[minmax(0,1.86fr)_minmax(18rem,1fr)] lg:gap-14 lg:pb-24 ${PAGE_SHELL}`}>
        {detail.status === 'ready' && room ? (
          <>
            <div className="min-w-0">
              <AccommodationFacts room={room} />
              <div className="mt-10">
                <AccommodationStory room={room} />
              </div>
            </div>
            <div id="booking-panel" className="min-w-0 scroll-mt-28 lg:sticky lg:top-28 lg:self-start">
              {ActiveRoomBooking ? (
                <Suspense fallback={<p className="rounded-[1.6rem] border border-wood/10 bg-[#fbf8f1] px-6 py-8 text-base text-wood/80 shadow-[0_24px_50px_rgba(91,56,43,0.08)]">Завантажуємо дати…</p>}>
                  <ActiveRoomBooking
                    category={category}
                    apiSlug={room.slug}
                    publicSlug={toPublicAccommodationSlug(category, room.slug)}
                    displayName={title}
                    hotelSlug={apiHotelSlug(category) ?? ''}
                    maxGuests={room.maxGuests}
                  />
                </Suspense>
              ) : null}
            </div>
          </>
        ) : (
          <CatalogState
            status={detail.status === 'ready' ? 'empty' : detail.status}
            error={detail.error}
            onRetry={detail.retry}
            emptyCopy="Це помешкання не знайдено."
          />
        )}
      </section>

      {availability.phase === 'loading' ? (
        <section className={`mt-16 lg:mt-24 ${PAGE_SHELL}`}>
          <p role="status" aria-busy="true" className="text-sm text-wood/75">
            {LISTING_CHECKING_COPY}
          </p>
        </section>
      ) : null}
      {availability.phase === 'error' ? (
        <section className={`mt-16 lg:mt-24 ${PAGE_SHELL}`} role="alert">
          <p className="text-sm leading-relaxed text-wood/75">{availability.message}</p>
          <button type="button" onClick={availability.retry} className={`mt-6 ${siteBtnGhost}`}>
            Спробувати ще раз
          </button>
        </section>
      ) : null}
      {availability.phase !== 'loading' && availability.phase !== 'error' && availability.phase !== 'empty' && suggested.length > 0 ? (
        <section className={`mt-16 lg:mt-24 ${PAGE_SHELL}`}>
          <h2 className="font-display text-4xl">Спробуйте також</h2>
          <div className="mt-8 grid gap-10 md:grid-cols-2">
            {suggested.map((item) => (
              <RoomCard key={item.id} accommodation={item} stay={stay} />
            ))}
          </div>
        </section>
      ) : null}

      <div className={`py-12 ${PAGE_SHELL}`}>
        <Link
          to={listPath}
          className={`inline-flex ${siteLink}`}
        >
          {category === 'rooms' ? 'Усі номери' : 'Усі будиночки'}
        </Link>
      </div>
    </article>
  )
}

export function AccommodationHeading({ room }: { room: PublicAccommodation }) {
  return (
    <h1 className="max-w-4xl break-words font-display text-[2.5rem] leading-[1.08] text-balance sm:text-5xl lg:text-6xl">
      {publicTitle(room.name, room.maxGuests)}
    </h1>
  )
}

export function AccommodationFacts({ room }: { room: PublicAccommodation }) {
  return (
    <dl className="flex flex-wrap gap-x-10 gap-y-4 border-y border-wood/10 py-5">
      <div>
        <dt className="text-sm font-medium text-wood/80">Тип</dt>
        <dd className="mt-1 text-base font-medium">{kindLabel(room.kind)}</dd>
      </div>
      <div>
        <dt className="text-sm font-medium text-wood/80">Місткість</dt>
        <dd className="mt-1 text-base font-medium">{capacityLabel(room.maxGuests)}</dd>
      </div>
    </dl>
  )
}

const AMENITY_PREVIEW = 8

export function AmenitiesSection({ amenities }: { amenities: readonly PublicAmenity[] | undefined }) {
  const [expanded, setExpanded] = useState(false)
  const items = amenityGroups(amenities).flatMap((group) => group.items)
  if (items.length === 0) return null
  const preview = detailPreviewAmenities(items, AMENITY_PREVIEW)
  const canToggle = items.length > preview.length
  const collapsed = canToggle && !expanded
  const shown = collapsed ? preview : items
  const groups = collapsed ? [{ category: 'PREVIEW', label: '', items: shown }] : amenityGroups(shown)
  return (
    <section aria-labelledby="amenities-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="amenities-heading" className="font-display text-4xl leading-tight">
          Зручності
        </h2>
        {canToggle ? (
          <button
            type="button"
            className={`min-h-11 ${siteLink} focus-visible:outline-none`}
            aria-expanded={expanded}
            aria-controls="amenities-list"
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? 'Згорнути' : 'Показати всі зручності'}
          </button>
        ) : null}
      </div>
      <ul id="amenities-list" className="mt-6 grid grid-cols-2 gap-x-5 gap-y-3 lg:grid-cols-3">
        {groups.flatMap((group) => {
          const heading = Boolean(group.label) && showAmenityGroupHeading(group.items.length)
          return [
            heading ? (
              <li key={`${group.category}-heading`} className="col-span-2 list-none pt-1 lg:col-span-3">
                <h3 className="text-sm font-medium text-wood/80">{group.label}</h3>
              </li>
            ) : null,
            ...group.items.map((item) => (
              <li key={item.key} className="flex min-h-11 min-w-0 items-center gap-2.5 text-sm leading-snug text-wood/85">
                <AmenityIcon iconKey={item.iconKey} className="size-5 shrink-0 text-wood/80" />
                <span className="min-w-0 break-words">{item.label}</span>
              </li>
            )),
          ]
        })}
      </ul>
    </section>
  )
}

export function AccommodationStory({ room }: { room: PublicAccommodation }) {
  const paragraphs = publicDescription(room.description).split(/\n\n/).filter(Boolean)
  const policy = stayPolicyLine(room.description) ?? `Заїзд з ${site.checkIn}. Виїзд до ${site.checkOut}.`
  const hasAmenities = (room.amenities?.length ?? 0) > 0
  return (
    <div>
      {paragraphs.length > 0 ? (
        <section className="max-w-[40rem]">
          <h2 className="font-display text-4xl leading-tight">Про помешкання</h2>
          <div className="mt-6 space-y-5 text-base leading-8 text-wood/85">
            {paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>
      ) : null}
      {hasAmenities ? (
        <div className={paragraphs.length > 0 ? 'mt-12' : undefined}>
          <AmenitiesSection amenities={room.amenities} />
        </div>
      ) : null}
      <section className={`max-w-[40rem] ${paragraphs.length > 0 || hasAmenities ? 'mt-12' : ''}`}>
        <h2 className="font-display text-4xl leading-tight">Заїзд і виїзд</h2>
        <p className="mt-6 text-base leading-8 text-wood/85">{policy}</p>
      </section>
    </div>
  )
}

/** Heading and story together. Detail pages place the gallery between them. */
export function AccommodationCopy({ room }: { room: PublicAccommodation }) {
  return (
    <>
      <AccommodationHeading room={room} />
      <div className="mt-6">
        <AccommodationFacts room={room} />
      </div>
      <div className="mt-10">
        <AccommodationStory room={room} />
      </div>
    </>
  )
}
