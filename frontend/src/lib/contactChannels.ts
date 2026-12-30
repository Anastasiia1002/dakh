import { site } from '../data/catalog'
import type { ResolvedHotelContacts } from './publicHotelContacts'
import { officialSocials, type OfficialSocial } from './siteSocials'

export type ContactChannel = {
  id: string
  label: string
  href: string
  detail?: string
  external?: boolean
}

export function widgetPhoneDetail(href: string) {
  const digits = href.replace(/\D/g, '')
  return digits ? `+${digits}` : undefined
}

/** A Telegram destination is a public username. A phone path is not one. */
export function namedTelegramHref(href: string | undefined | null) {
  const value = href?.trim() ?? ''
  if (!value) return ''
  try {
    const url = new URL(value)
    const host = url.hostname.replace(/^www\./, '').toLowerCase()
    if (host !== 't.me' && host !== 'telegram.me') return ''
    const name = decodeURIComponent(url.pathname.split('/').filter(Boolean)[0] ?? '')
    if (!name || name.startsWith('+') || /^\d{8,15}$/.test(name)) return ''
    if (name === 'share' || name === 'joinchat' || name === 'addstickers') return ''
    return value
  } catch {
    return ''
  }
}

/** Phone, WhatsApp, Viber, and Telegram use the published widget number. Messenger is omitted unless configured. */
export function widgetContactChannels(
  source: Pick<typeof site, 'widgetPhoneHref' | 'whatsappHref' | 'viberHref' | 'telegramHref' | 'instagram'> = site,
): ContactChannel[] {
  const channels: ContactChannel[] = [
    { id: 'phone', label: 'Подзвонити', href: source.widgetPhoneHref, detail: widgetPhoneDetail(source.widgetPhoneHref) },
    { id: 'whatsapp', label: 'WhatsApp', href: source.whatsappHref, external: true },
    { id: 'viber', label: 'Viber', href: source.viberHref },
  ]
  if (source.telegramHref) {
    channels.push({ id: 'telegram', label: 'Telegram', href: source.telegramHref, external: true })
  }
  const socials: OfficialSocial[] = officialSocials(source)
  for (const social of socials) {
    const id = social.label.toLowerCase()
    if (channels.some((channel) => channel.id === id)) continue
    channels.push({
      id,
      label: social.label,
      href: social.href,
      external: true,
    })
  }
  return channels
}

/** Contacts page reuses the widget destinations and omits a phone-derived Telegram link. */
export function contactPageChannels(
  source: Pick<typeof site, 'widgetPhoneHref' | 'whatsappHref' | 'viberHref' | 'telegramHref' | 'instagram'> = site,
): ContactChannel[] {
  return widgetContactChannels(source).filter(
    (channel) => channel.id !== 'telegram' || Boolean(namedTelegramHref(channel.href)),
  )
}

export function publicContactChannels(contacts: ResolvedHotelContacts): ContactChannel[] {
  const channels: ContactChannel[] = []
  if (contacts.whatsappUrl) {
    channels.push({ id: 'whatsapp', label: 'WhatsApp', href: contacts.whatsappUrl, external: true })
  }
  if (contacts.viberUrl) {
    channels.push({ id: 'viber', label: 'Viber', href: contacts.viberUrl })
  }
  if (contacts.telegramUrl) {
    channels.push({ id: 'telegram', label: 'Telegram', href: contacts.telegramUrl, external: true })
  }
  if (contacts.instagramUrl) {
    channels.push({ id: 'instagram', label: 'Instagram', href: contacts.instagramUrl, external: true })
  }
  if (contacts.facebookUrl) {
    channels.push({ id: 'facebook', label: 'Facebook', href: contacts.facebookUrl, external: true })
  }
  return channels
}
