import { site } from '../data/catalog'

export const PUBLIC_OFFER_PATH = '/oferta'
export const PUBLIC_OFFER_LABEL = 'Договір публічної оферти'
export const PUBLIC_OFFER_NOTICE = 'Базова редакція. Реквізити та остаточні умови уточнюються'
/** Stable for this text. Change it when the published wording changes, so an older acceptance does not carry over. */
export const PUBLIC_OFFER_VERSION = '2026-12-01'
export const PUBLIC_OFFER_PUBLISHED_ON = '2026-12-01'
export const OFFER_CONSENT_LABEL =
  'Я ознайомився / ознайомилася з договором публічної оферти та погоджуюся з його умовами'
export const OFFER_CONSENT_MESSAGE =
  'Підтвердіть, що ви ознайомилися з договором публічної оферти та погоджуєтеся з його умовами.'
export const OFFER_CONSENT_RESUME =
  'Згода з договором публічної оферти для цього бронювання не збережена. Підтвердьте її на цьому кроці, перш ніж продовжити.'

const PUBLISHED_ON_MONTHS = [
  'січня',
  'лютого',
  'березня',
  'квітня',
  'травня',
  'червня',
  'липня',
  'серпня',
  'вересня',
  'жовтня',
  'листопада',
  'грудня',
] as const

export type PublicOfferSection = {
  heading: string
  paragraphs: readonly string[]
}

export type PublicOfferDocument = {
  version: string
  publishedOn: string
  notice: string
  sections: readonly PublicOfferSection[]
}

export function publicOfferDateLabel(publishedOn: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(publishedOn)
  const month = match ? PUBLISHED_ON_MONTHS[Number(match[2]) - 1] : ''
  if (!match || !month) return ''
  return `${Number(match[3])} ${month} ${match[1]}`
}

/**
 * Facts already shown on the site, plus the booking steps the site actually performs.
 * No legal-entity details, payment rules, refunds, penalties, or check-in times.
 */
export const PUBLIC_OFFER_DOCUMENT: PublicOfferDocument = {
  version: PUBLIC_OFFER_VERSION,
  publishedOn: PUBLIC_OFFER_PUBLISHED_ON,
  notice: PUBLIC_OFFER_NOTICE,
  sections: [
    {
      heading: 'Хто це',
      paragraphs: [
        `DAKH — простір для відпочинку і ресторан у селі ${site.city}, ${site.region}.`,
        `Адреса, яку сайт уже показує гостям: ${site.address}.`,
      ],
    },
    {
      heading: 'Як зв’язатися',
      paragraphs: [
        `Телефони на сторінці контактів: ${site.phones[0]} і ${site.phones[1]}.`,
        `Електронна пошта: ${site.email}.`,
        `Instagram: ${site.instagram}.`,
      ],
    },
    {
      heading: 'Як проходить бронювання на сайті',
      paragraphs: [
        'Гість обирає дати, кількість гостей і розміщення. Суму на ці дати повертає сервер. Доки код із пошти не підтверджено, це розрахунок, а не бронювання.',
        'Кнопка «Забронювати» надсилає код на вказану електронну пошту. Надсилання коду не створює бронювання.',
        'Бронювання створюється, коли гість вводить цей код на кроці підтвердження і сервер приймає код.',
        'Якщо сервер повідомляє, що ціна змінилася, бронювання створюється лише після того, як гість погоджується з новою сумою, яку показав сервер.',
        'Перед цим підтвердженням сайт просить поставити позначку, що гість прочитав цю редакцію. Позначку перевіряє сайт у браузері для поточного бронювання і цієї версії. Сервер бронювання її не зберігає і не перевіряє.',
      ],
    },
  ],
}

export function publicOfferPublished(document: PublicOfferDocument = PUBLIC_OFFER_DOCUMENT) {
  if (!document.version.trim() || !document.notice.trim()) return false
  if (!publicOfferDateLabel(document.publishedOn)) return false
  return document.sections.some((section) => section.paragraphs.some((paragraph) => paragraph.trim().length > 0))
}
