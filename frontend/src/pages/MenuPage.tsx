import { Photo } from '../components/Photo'
import { images, site } from '../data/catalog'
import { PAGE_SHELL } from '../lib/layout'
import { siteBtnPrimary, siteCard } from '../lib/siteChrome'
import { RestaurantPage } from './RestaurantPage'

const links = [
  { href: site.restaurantOrder, label: 'Переглянути меню' },
  { href: site.restaurantBooking, label: 'Бронювання столу' },
  { href: site.restaurantDelivery, label: 'Доставка' },
]

export function MenuPage() {
  return (
    <article>
      <section className="relative min-h-[58vh]">
        <Photo
          src={images.restaurantHall}
          alt="Зал ресторану DAKH"
          tone={false}
          priority
          sizes="100vw"
          className="absolute inset-0 h-full w-full object-[center_80%]"
        />
        <div className="absolute inset-0 bg-wood/40" />
        <div className={`relative flex min-h-[58vh] flex-col items-start justify-end gap-5 pb-16 pt-28 ${PAGE_SHELL}`}>
          <p className="kicker text-linen/80">Кухня DAKH</p>
          <h1 className="font-display text-5xl text-linen md:text-7xl">Ресторан</h1>
          <a
            href={site.restaurantOrder}
            target="_blank"
            rel="noreferrer"
            className={siteBtnPrimary}
          >
            Переглянути меню
          </a>
        </div>
      </section>

      <section className={`grid gap-4 py-16 md:grid-cols-3 md:py-20 ${PAGE_SHELL}`}>
        {links.map((item) => (
          <a
            key={item.label}
            href={item.href}
            target="_blank"
            rel="noreferrer"
            className={`${siteCard} flex min-h-40 items-end px-6 py-7 font-display text-4xl text-clay transition hover:bg-clay hover:text-linen`}
          >
            {item.label}
          </a>
        ))}
      </section>

      <RestaurantPage />
    </article>
  )
}
