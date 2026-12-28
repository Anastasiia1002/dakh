import { Photo } from '../components/Photo'
import { images, site } from '../data/catalog'
import { PAGE_SHELL } from '../lib/layout'
import { siteBtnPrimary } from '../lib/siteChrome'
import { RestaurantPage } from './RestaurantPage'

const actions = [
  {
    href: site.restaurantOrder,
    label: 'Переглянути меню',
    hint: 'Сезонне меню на сайті ресторану',
    icon: <MenuIcon />,
  },
  {
    href: site.restaurantBooking,
    label: 'Забронювати столик',
    hint: 'Відкриється бронювання столика',
    icon: <BookingIcon />,
  },
  {
    href: site.restaurantDelivery,
    label: 'Замовити доставку',
    hint: 'Відкриється замовлення доставки',
    icon: <DeliveryIcon />,
  },
]

export function MenuPage() {
  return (
    <article>
      <section className="relative min-h-[58svh]">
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

      <section className={`grid grid-cols-1 gap-3 py-8 md:grid-cols-3 md:py-10 ${PAGE_SHELL}`}>
        {actions.map((item) => (
          <a
            key={item.href}
            href={item.href}
            target="_blank"
            rel="noreferrer"
            className="group flex items-start gap-3 rounded-2xl border border-wood/10 bg-[#fbf8f1] px-4 py-3 font-sans text-wood shadow-[0_10px_24px_rgba(91,56,43,0.05)] transition hover:border-clay/40 hover:bg-beige/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay active:bg-beige"
          >
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-beige text-clay">
              {item.icon}
            </span>
            <span className="min-w-0">
              <span className="block text-[0.95rem] font-semibold leading-snug">{item.label}</span>
              <span className="mt-0.5 block text-sm leading-snug text-wood/80">{item.hint}</span>
            </span>
          </a>
        ))}
      </section>

      <RestaurantPage />
    </article>
  )
}

function iconClass() {
  return 'size-4'
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" className={iconClass()} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M5 7.5h14M5 12h14M5 16.5h9" strokeLinecap="round" />
    </svg>
  )
}

function BookingIcon() {
  return (
    <svg viewBox="0 0 24 24" className={iconClass()} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M4 9.5h16M8 3.5v3M16 3.5v3" strokeLinecap="round" />
    </svg>
  )
}

function DeliveryIcon() {
  return (
    <svg viewBox="0 0 24 24" className={iconClass()} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M6.5 8.5h11l-1 11h-9l-1-11z" strokeLinejoin="round" />
      <path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" strokeLinecap="round" />
    </svg>
  )
}
