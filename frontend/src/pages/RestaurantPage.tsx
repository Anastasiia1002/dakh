import { Photo } from '../components/Photo'
import { PublicOfferReference } from '../components/PublicOfferLink'
import { featuredDishes, images, site } from '../data/catalog'
import { PAGE_SHELL } from '../lib/layout'
import { siteLink } from '../lib/siteChrome'

export function RestaurantPage() {
  return (
    <>
      <section className={`grid items-start gap-12 py-16 md:grid-cols-2 md:py-24 ${PAGE_SHELL}`}>
        <Photo src={images.chef} alt="Кухар збирає тарілку" className="aspect-[4/5] w-full min-w-0 rounded-[1.6rem]" />
        <div className="min-w-0">
          <p className="kicker text-clay">Кухня</p>
          <h2 className="mt-3 font-display text-4xl leading-[1.15] text-balance text-clay">
            Повернення до першоджерел
          </h2>
          <p className="mt-6 text-sm leading-relaxed">
            Сучасна інтерпретація карпатських страв. Чесні продукти, повага до традицій —
            без етнографічної надмірності. Сьогодні пахне хлібом і спокоєм.
          </p>
          <PublicOfferReference className="mt-6 text-sm leading-relaxed" />
          <a
            href={site.restaurantOrder}
            target="_blank"
            rel="noreferrer"
            className={`mt-8 inline-flex ${siteLink}`}
          >
            Переглянути меню
          </a>
        </div>
      </section>

      <section className={`pb-20 ${PAGE_SHELL}`}>
        <h2 className="font-display text-4xl">Знакові страви нашого меню</h2>
        <div className="mt-14 grid gap-12 md:grid-cols-3">
          {featuredDishes.map((dish) => (
            <a
              key={dish.slug}
              href={site.restaurantOrder}
              target="_blank"
              rel="noreferrer"
              className="group block"
            >
              <Photo
                src={dish.image}
                alt={dish.name}
                tone={false}
                className={`aspect-[3/2] w-full rounded-[1.6rem] ${dish.imageClass ?? ''}`}
              />
              <h3 className="mt-5 font-display text-3xl group-hover:text-clay">{dish.name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-wood/70">{dish.lead}</p>
            </a>
          ))}
        </div>
      </section>

      <section className={`pb-24 ${PAGE_SHELL}`}>
        <h2 className="font-display text-4xl">Краса в деталях</h2>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          <Photo
            src={images.tableSetting}
            alt="Сервірування столу в ресторані DAKH"
            tone={false}
            className="aspect-[3/2] w-full rounded-[1.6rem]"
          />
          <Photo
            src={images.kitchenTeam}
            alt="Кухар і офіціантка з фореллю"
            tone={false}
            className="aspect-[3/2] w-full rounded-[1.6rem] object-[50%_35%] md:mt-12"
          />
          <Photo
            src={images.cocktail}
            alt="Коктейль у келиху"
            tone={false}
            className="aspect-[3/2] w-full rounded-[1.6rem] object-[42%_45%]"
          />
        </div>
      </section>
    </>
  )
}
