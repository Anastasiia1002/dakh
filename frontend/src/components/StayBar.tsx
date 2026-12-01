import { useSearchParams } from 'react-router-dom'
import { mergeStayIntoSearch, stayUrlFromSearch } from '../lib/publicBooking/stayUrl'
import { BookingCalendar } from './BookingCalendar'

/** Listing search uses the shared calendar. Availability rules stay on checkout and room detail. */
export function StayBar() {
  const [params, setParams] = useSearchParams()
  const stay = stayUrlFromSearch(params)

  return (
    <div id="stay-dates">
      <BookingCalendar
        variant="fields"
        checkIn={stay.from}
        checkOut={stay.to}
        adults={stay.adults}
        kids={stay.children}
        onChange={(next) => {
          const merged = {
            from: next.checkIn ?? stay.from,
            to: next.checkOut ?? stay.to,
            adults: next.adults ?? stay.adults,
            children: next.children ?? stay.children,
          }
          setParams(mergeStayIntoSearch(params, merged), { replace: true })
        }}
      />
    </div>
  )
}
