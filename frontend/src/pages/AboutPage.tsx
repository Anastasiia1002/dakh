import { Link } from 'react-router-dom'
import { Photo } from '../components/Photo'
import { images, site } from '../data/catalog'
import { PAGE_SHELL } from '../lib/layout'
import { siteLink } from '../lib/siteChrome'

export function AboutPage() {
  return (
    <article>
      <section className="photo-grain relative min-h-[42svh] md:min-h-[56vh]">
        <Photo
          src={images.heroHouse}
          alt="DAKH увечері"
          tone={false}
          priority
          sizes="100vw"
          className="absolute inset-0 h-full w-full"
        />
        <div className="absolute inset-0 bg-wood/40" />
        <div className={`relative flex min-h-[42svh] flex-col justify-end pb-12 pt-28 md:min-h-[56vh] md:pb-16 ${PAGE_SHELL}`}>
          <p className="kicker text-linen/80">Про нас</p>
          <h1 className="mt-3 max-w-2xl font-display text-5xl leading-[1.08] text-linen md:text-7xl">DAKH у Мигові</h1>
        </div>
      </section>

      <div className={`pb-16 pt-10 md:pb-24 md:pt-14 ${PAGE_SHELL}`}>
        <p className="max-w-2xl text-base leading-relaxed">
          DAKH — простір для відпочинку в селі {site.city}: номери, будиночки і стіл у ресторані.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-12">
          <section>
            <Photo
              src={images.heroHouse}
              alt="DAKH увечері"
              tone={false}
              sizes="(max-width: 768px) 100vw, 36rem"
              className="aspect-[5/3] w-full rounded-[1.6rem] md:aspect-[4/3]"
            />
            <h2 className="mt-4 font-display text-3xl text-clay">Оберіть свій відпочинок</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-wood/80">
              Номер чи окремий будиночок — оберіть помешкання для вашої поїздки до Мигового.
            </p>
            <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
              <Link to="/rooms" className={siteLink}>
                Переглянути номери
              </Link>
              <Link to="/houses" className={siteLink}>
                Переглянути будиночки
              </Link>
            </p>
          </section>

          <section>
            <Photo
              src={images.pottery}
              alt="Зал DAKH із диванами й видом на гори"
              tone={false}
              sizes="(max-width: 768px) 100vw, 36rem"
              className="aspect-[5/3] w-full rounded-[1.6rem] md:aspect-[4/3]"
            />
            <h2 className="mt-4 font-display text-3xl text-clay">Буковинська кухня</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-wood/80">
              Перегляньте меню ресторану DAKH та оберіть страви до смаку.
            </p>
            <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
              <Link to="/menu" className={siteLink}>
                Переглянути ресторан
              </Link>
              <a href={site.restaurantBooking} target="_blank" rel="noreferrer" className={siteLink}>
                Забронювати столик
              </a>
            </p>
          </section>
        </div>
      </div>
    </article>
  )
}
