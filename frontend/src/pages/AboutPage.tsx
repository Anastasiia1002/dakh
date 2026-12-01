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

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <Photo src={images.heroHouse} alt="DAKH увечері" tone={false} className="aspect-[4/3] w-full rounded-[1.6rem]" />
          <Photo
            src={images.pottery}
            alt="Зал DAKH із диванами й видом на гори"
            tone={false}
            className="aspect-[4/3] w-full rounded-[1.6rem]"
          />
        </div>

        <div className="mt-10 grid max-w-5xl gap-8 md:grid-cols-2 md:gap-12">
          <section className="max-w-xl">
            <h2 className="font-display text-3xl text-clay">Номери і будиночки</h2>
            <p className="mt-3 text-sm leading-relaxed text-wood/80">
              У будинку — номери, у дворі — окремі будиночки. {site.city}, {site.region}.
            </p>
            <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
              <Link to="/rooms" className={siteLink}>
                Номери
              </Link>
              <Link to="/houses" className={siteLink}>
                Будиночки
              </Link>
            </p>
          </section>
          <section className="max-w-xl">
            <h2 className="font-display text-3xl text-clay">Ресторан</h2>
            <p className="mt-3 text-sm leading-relaxed text-wood/80">
              Буковинське, локальне, сезонне. Стіл на сайті не бронюємо.
            </p>
            <p className="mt-4">
              <Link to="/menu" className={siteLink}>
                Ресторан
              </Link>
            </p>
          </section>
        </div>
      </div>
    </article>
  )
}
