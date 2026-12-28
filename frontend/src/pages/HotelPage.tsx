import { CatalogState } from '../components/CatalogState'
import { Photo } from '../components/Photo'
import { RoomCard } from '../components/RoomCard'
import { StayBar } from '../components/StayBar'
import { images } from '../data/catalog'
import { accommodationsForAvailability, LISTING_CHECKING_COPY, LISTING_EMPTY_COPY } from '../lib/catalog/listingAvailability'
import { type AccommodationCategory } from '../lib/catalog/categories'
import { useAccommodationList } from '../lib/catalog/useAccommodations'
import { useListingAvailability, type ListingAvailabilityState } from '../lib/catalog/useListingAvailability'
import { PAGE_SHELL } from '../lib/layout'
import { siteBtnGhost } from '../lib/siteChrome'
import { stayUrlFromSearch, type StayUrlState } from '../lib/publicBooking/stayUrl'
import type { PublicAccommodation } from '../lib/publicBooking/types'
import { useSearchParams } from 'react-router-dom'

const copy = {
  rooms: {
    kicker: 'Простір для відпочинку',
    title: 'Номери',
    lead: 'Сон у будинку, де внизу пахне кухнею. Оберіть дати, щоб перевірити доступність і вартість.',
    empty: 'Зараз немає опублікованих номерів.',
    photo: images.pottery,
    alt: 'Зал DAKH із видом на гори',
    crop: 'object-[center_35%]',
    columns: 'md:grid-cols-2 xl:grid-cols-3',
    photoShape: 'aspect-[4/5]',
  },
  houses: {
    kicker: 'Окремий поріг',
    title: 'Будиночки',
    lead: 'Приватний простір у дворі DAKH. Оберіть дати, щоб перевірити доступність і вартість.',
    empty: 'Зараз немає опублікованих будиночків.',
    photo: images.diningRoom,
    alt: 'Зал DAKH зі столами й видом у двір',
    crop: 'object-[center_62%]',
    columns: 'md:grid-cols-2',
    photoShape: 'aspect-[3/2]',
  },
}

export function HotelPage({ category }: { category: AccommodationCategory }) {
  const catalog = useAccommodationList(category)
  const [params] = useSearchParams()
  const stay = stayUrlFromSearch(params)
  const availability = useListingAvailability(category, stay)
  const text = copy[category]

  return (
    <article>
      <section className="photo-grain relative min-h-[32svh] md:min-h-[52vh]">
        <Photo
          src={text.photo}
          alt={text.alt}
          tone={false}
          priority
          sizes="100vw"
          className={`absolute inset-0 h-full w-full ${text.crop}`}
        />
        <div className="absolute inset-0 bg-wood/35" />
        <div
          className={`relative flex min-h-[32svh] min-w-0 flex-col justify-end pb-16 pt-28 md:min-h-[52vh] md:pb-20 ${PAGE_SHELL}`}
        >
          <p className="kicker text-linen/80">{text.kicker}</p>
          <h1 className="mt-3 max-w-xl break-words font-display text-5xl leading-[1.05] text-linen md:text-7xl">
            {text.title}
          </h1>
          <p className="mt-4 max-w-xl break-words text-sm leading-relaxed text-linen/90">{text.lead}</p>
        </div>
      </section>

      <div className={`relative z-10 -mt-10 pb-8 md:-mt-12 ${PAGE_SHELL}`}>
        <StayBar />
      </div>

      <section className={`pb-24 pt-10 ${PAGE_SHELL}`}>
        {catalog.status === 'ready' ? (
          <ListingResults
            items={catalog.items}
            stay={stay}
            availability={availability}
            columns={text.columns}
            photoClassName={text.photoShape}
          />
        ) : (
          <CatalogState
            status={catalog.status}
            error={catalog.error}
            onRetry={catalog.retry}
            emptyCopy={text.empty}
            columns={category === 'rooms' ? 3 : 2}
          />
        )}
      </section>
    </article>
  )
}

function ListingResults({
  items,
  stay,
  availability,
  columns,
  photoClassName,
}: {
  items: readonly PublicAccommodation[]
  stay: StayUrlState
  availability: ListingAvailabilityState
  columns: string
  photoClassName: string
}) {
  if (availability.phase === 'need-dates') {
    return (
      <>
        <p role="status" className="text-sm text-wood/75">
          {availability.notice}
        </p>
        <ListingGrid items={items} stay={stay} columns={columns} photoClassName={photoClassName} className="mt-8" />
      </>
    )
  }
  if (availability.phase === 'loading') {
    return (
      <p role="status" aria-busy="true" className="text-sm text-wood/75">
        {LISTING_CHECKING_COPY}
      </p>
    )
  }
  if (availability.phase === 'error') {
    return (
      <div role="alert" className="max-w-xl">
        <p className="text-sm leading-relaxed text-wood/75">{availability.message}</p>
        <button type="button" onClick={availability.retry} className={`mt-6 ${siteBtnGhost}`}>
          Спробувати ще раз
        </button>
      </div>
    )
  }
  const visible =
    availability.phase === 'ready' ? accommodationsForAvailability(items, availability.ids) : items
  if (availability.phase === 'empty' || (availability.phase === 'ready' && visible.length === 0)) {
    return <p className="text-sm text-wood/80">{LISTING_EMPTY_COPY}</p>
  }
  return <ListingGrid items={visible} stay={stay} columns={columns} photoClassName={photoClassName} />
}

function ListingGrid({
  items,
  stay,
  columns,
  photoClassName,
  className = '',
}: {
  items: readonly PublicAccommodation[]
  stay: StayUrlState
  columns: string
  photoClassName: string
  className?: string
}) {
  return (
    <div className={`grid gap-12 ${columns} ${className}`}>
      {items.map((item) => (
        <RoomCard
          key={item.id}
          accommodation={item}
          stay={stay}
          photoClassName={photoClassName}
          headingLevel={2}
        />
      ))}
    </div>
  )
}
