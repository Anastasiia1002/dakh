import { useEffect, useState } from 'react'
import { PAGE_SHELL } from '../lib/layout'
import { loadPublished, loadSummary } from '../lib/reviews/client'
import type { PublishedReview, ReviewSummary } from '../lib/reviews/contract'

type Loaded = {
  summary: ReviewSummary
  hotel: PublishedReview[]
  restaurant: PublishedReview[]
}

export function PublishedReviews() {
  const [loaded, setLoaded] = useState<Loaded | null>(null)

  useEffect(() => {
    let cancelled = false
    loadSummary()
      .then(async (summary) => {
        if (summary.hotel.count === 0 && summary.restaurant.count === 0) return null
        const [hotel, restaurant] = await Promise.all([
          summary.hotel.count > 0 ? loadPublished('HOTEL') : Promise.resolve([]),
          summary.restaurant.count > 0 ? loadPublished('RESTAURANT') : Promise.resolve([]),
        ])
        return { summary, hotel, restaurant }
      })
      .then((value) => {
        if (!cancelled && value) setLoaded(value)
      })
      .catch(() => {
        if (!cancelled) setLoaded(null)
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (!loaded) return null
  return (
    <section className={`py-16 md:py-24 ${PAGE_SHELL}`} aria-labelledby="published-reviews">
      <p className="kicker text-clay">Відгуки</p>
      <h2 id="published-reviews" className="mt-3 font-display text-4xl text-wood md:text-5xl">
        Що розповідають гості
      </h2>
      <p className="mt-4 max-w-xl text-sm text-wood/70">
        Показані лише опубліковані відгуки. Готель і ресторан мають різні шкали, тож середні оцінки не змішуються.
      </p>
      <ReviewGroup
        title="Готель"
        scale={`шкала ${loaded.summary.hotel.scaleMin}–${loaded.summary.hotel.scaleMax}`}
        count={loaded.summary.hotel.count}
        items={loaded.hotel}
      />
      <ReviewGroup
        title="Ресторан"
        scale={loaded.summary.restaurant.scales.length > 0 ? `шкали ${loaded.summary.restaurant.scales.join(', ')}` : 'окрема шкала'}
        count={loaded.summary.restaurant.count}
        items={loaded.restaurant}
      />
    </section>
  )
}

function publishedCount(count: number) {
  const teen = count % 100
  const last = count % 10
  if (teen > 10 && teen < 20) return `${count} опублікованих`
  if (last === 1) return `${count} опублікований`
  if (last >= 2 && last <= 4) return `${count} опубліковані`
  return `${count} опублікованих`
}

function ReviewGroup({
  title,
  scale,
  count,
  items,
}: {
  title: string
  scale: string
  count: number
  items: PublishedReview[]
}) {
  if (count === 0) return null
  return (
    <div className="mt-12">
      <h3 className="font-display text-3xl text-wood">{title}</h3>
      <p className="mt-1 text-sm text-wood/60">
        {publishedCount(count)} · {scale}
      </p>
      <ul className="mt-6 grid gap-6 md:grid-cols-2">
        {items.map((review) => (
          <li key={review.id} className="rounded-[1.4rem] border border-wood/10 bg-[#fbf8f1] p-5">
            <p className="text-sm font-medium text-wood">{review.authorLabel || 'Гість'}</p>
            <p className="mt-1 text-sm text-clay">
              {review.overallRating ? `${review.overallRating} з ${review.scaleMax}` : 'Без загальної оцінки'}
              {review.publishedOn ? ` · ${review.publishedOn}` : ''}
            </p>
            {review.body ? <p className="mt-3 text-sm leading-relaxed text-wood/85">{review.body}</p> : null}
            {review.replyText ? (
              <p className="mt-4 border-t border-wood/10 pt-3 text-sm text-wood/70">
                <span className="font-medium text-wood">Відповідь DAKH. </span>
                {review.replyText}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  )
}
