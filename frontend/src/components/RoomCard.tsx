import { Link } from 'react-router-dom'
import { AmenityIcon } from './AmenityIcon'
import { cardAmenities } from '../lib/catalog/amenities'
import { capacityLabel, cardTitle, kindLabel, publicSummary } from '../lib/catalog/display'
import { categoryForKind, toPublicAccommodationSlug } from '../lib/catalog/categories'
import { accommodationHref } from '../lib/catalog/routes'
import { stayUrlHasRange, withStayUrl, type StayUrlState } from '../lib/publicBooking/stayUrl'
import type { PublicAccommodation } from '../lib/publicBooking/types'
import { siteLink } from '../lib/siteChrome'
import { Photo } from './Photo'

const bookingEnabled = import.meta.env?.VITE_BOOKING_ENABLED === 'true'

export function RoomCard({
  accommodation,
  priority = false,
  stay,
  photoClassName = 'aspect-[4/3]',
  headingLevel = 3,
}: {
  accommodation: PublicAccommodation
  priority?: boolean
  stay?: StayUrlState
  photoClassName?: string
  headingLevel?: 2 | 3
}) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  const to = stay ? withStayUrl(accommodationHref(accommodation), stay) : accommodationHref(accommodation)
  const summary = publicSummary(accommodation.description)
  const title = cardTitle(accommodation.name, accommodation.maxGuests)
  const amenities = cardAmenities(accommodation.amenities)
  const detailLabel = accommodation.kind === 'COTTAGE' ? 'Переглянути будиночок' : 'Переглянути номер'

  return (
    <article className="group">
      <Link to={to} className="block overflow-hidden rounded-[1.6rem]">
        {accommodation.cover ? (
          <Photo
            src={accommodation.cover.url}
            alt={accommodation.cover.alt || title}
            priority={priority}
            coverKey={toPublicAccommodationSlug(categoryForKind(accommodation.kind), accommodation.slug)}
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
            className={`${photoClassName} w-full transition duration-700 group-hover:scale-[1.02]`}
          />
        ) : (
          <div className={`${photoClassName} w-full bg-linen`} aria-hidden="true" />
        )}
      </Link>
      <p className="kicker mt-5 text-clay">{kindLabel(accommodation.kind)}</p>
      <Heading className="font-display text-[1.85rem] leading-[1.12]">
        <Link to={to} className="block text-balance">
          {title}
        </Link>
      </Heading>
      <p className="mt-2 text-sm font-medium">{capacityLabel(accommodation.maxGuests)}</p>
      {summary ? <p className="mt-2 line-clamp-3 text-sm text-wood/75">{summary}</p> : null}
      {amenities.length > 0 ? (
        <ul className="mt-3 flex max-w-full flex-wrap gap-x-3 gap-y-1">
          {amenities.map((amenity) => (
            <li key={amenity.key} className="inline-flex min-w-0 items-center gap-1.5 text-xs text-wood/75">
              <AmenityIcon iconKey={amenity.iconKey} className="size-3.5 shrink-0" />
              <span className="break-words">{amenity.label}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
        <Link to={to} className={siteLink}>
          {detailLabel}
        </Link>
        {bookingEnabled && stay && stayUrlHasRange(stay) ? (
          <Link to={to} className={siteLink}>
            Перевірити наявність
          </Link>
        ) : null}
      </div>
    </article>
  )
}
