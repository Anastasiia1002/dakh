import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ContactChannelLinks } from '../components/ContactChannelLinks'
import { LocationMap } from '../components/LocationMap'
import { site } from '../data/catalog'
import { contactPageChannels, publicContactChannels } from '../lib/contactChannels'
import { usePublicHotelContacts } from '../lib/usePublicHotelContacts'
import { emailError } from '../lib/email'
import {
  CONTACT_ACCEPTED_COPY,
  canSubmitContact,
  contactFailureCopy,
  emptyContactFields,
  fieldsAfterContactResult,
  postContactMessage,
  validateContact,
  type ContactFields,
  type ContactErrors,
} from '../lib/contactForm'
import { formatUaMobile, uaMobileError } from '../lib/phone'
import { resolvePublicApiBaseUrl } from '../lib/publicBooking/config'
import { PAGE_SHELL } from '../lib/layout'
import { siteBtnPrimary, siteField, siteLabel, sitePanel } from '../lib/siteChrome'

const bookingEnabled = import.meta.env?.VITE_BOOKING_ENABLED === 'true'

type Fields = ContactFields
type Errors = ContactErrors

const emptyFields = emptyContactFields

function fieldClass(error?: string) {
  return [siteField, 'mt-2', error ? 'border-clay' : ''].join(' ')
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="py-5">
      <p className="kicker text-wood/80">{label}</p>
      <div className="mt-2">{children}</div>
    </div>
  )
}

function FormField({
  id,
  label,
  error,
  required,
  children,
}: {
  id: string
  label: string
  error?: string
  required?: boolean
  children: ReactNode
}) {
  const errorId = `${id}-error`
  return (
    <label className={siteLabel} htmlFor={id}>
      {label}
      {required ? <span aria-hidden="true"> *</span> : null}
      {children}
      {error ? (
        <span id={errorId} className="mt-2 block text-sm font-normal normal-case tracking-normal text-clay" role="alert">
          {error}
        </span>
      ) : null}
    </label>
  )
}

const tap = 'block py-1 transition-colors hover:text-clay focus-visible:outline-none focus-visible:text-clay'

const cta = `${siteBtnPrimary} w-full`

export function ContactPage() {
  const contacts = usePublicHotelContacts()
  const [accepted, setAccepted] = useState(false)
  const [sending, setSending] = useState(false)
  const [notice, setNotice] = useState('')
  const [company, setCompany] = useState('')
  const [values, setValues] = useState<Fields>(emptyFields)
  const [errors, setErrors] = useState<Errors>({})
  const [attempted, setAttempted] = useState(false)
  const [phoneChecked, setPhoneChecked] = useState(false)
  const [emailChecked, setEmailChecked] = useState(false)
  const sendingRef = useRef(false)
  const idempotencyRef = useRef<string | null>(null)
  const fingerprintRef = useRef('')

  function update<Key extends keyof Fields>(key: Key, value: string) {
    setValues((current) => {
      const next = { ...current, [key]: value }
      if (attempted || (key === 'phone' && phoneChecked) || (key === 'email' && emailChecked)) {
        setErrors(validateContact(next))
      }
      return next
    })
  }

  function checkPhone() {
    const formatted = formatUaMobile(values.phone)
    setPhoneChecked(true)
    if (formatted) {
      setValues((current) => ({ ...current, phone: formatted }))
      setErrors((current) => {
        const next = validateContact({ ...values, phone: formatted })
        return attempted ? next : { ...current, phone: undefined }
      })
      return
    }
    const phoneError = uaMobileError(values.phone)
    if (phoneError && (values.phone.trim() || attempted)) {
      setErrors((current) => ({ ...current, phone: phoneError }))
    }
  }

  function checkEmail() {
    const trimmed = values.email.trim()
    setEmailChecked(true)
    if (trimmed !== values.email) {
      setValues((current) => ({ ...current, email: trimmed }))
    }
    const mailError = emailError(trimmed)
    if (mailError && (trimmed || attempted)) {
      setErrors((current) => ({ ...current, email: mailError }))
      return
    }
    setErrors((current) => {
      const next = validateContact({ ...values, email: trimmed })
      return attempted ? next : { ...current, email: undefined }
    })
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSubmitContact(sendingRef.current)) return
    const nextErrors = validateContact(values)
    setAttempted(true)
    setErrors(nextErrors)
    const first = (['name', 'phone', 'email', 'message'] as const).find((key) => nextErrors[key])
    if (first) {
      event.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
      return
    }

    const submission = {
      name: values.name.trim(),
      phone: formatUaMobile(values.phone) || values.phone.trim(),
      email: values.email.trim().toLowerCase(),
      message: values.message.trim(),
      company,
    }
    const fingerprint = JSON.stringify(submission)
    if (fingerprintRef.current !== fingerprint || !idempotencyRef.current) {
      fingerprintRef.current = fingerprint
      idempotencyRef.current = crypto.randomUUID()
    }
    sendingRef.current = true
    setSending(true)
    setNotice('')
    const result = await postContactMessage(submission, {
      baseUrl: resolvePublicApiBaseUrl(),
      idempotencyKey: idempotencyRef.current,
    })
    sendingRef.current = false
    setSending(false)
    if (result.ok) {
      setAccepted(true)
      setValues(fieldsAfterContactResult(values, true))
      setErrors({})
      setAttempted(false)
      setPhoneChecked(false)
      setEmailChecked(false)
      setCompany('')
      return
    }
    setValues(fieldsAfterContactResult(values, false))
    setNotice(contactFailureCopy(result.kind))
  }

  return (
    <article className={`pb-24 pt-28 md:pt-32 ${PAGE_SHELL}`}>
      <header className="max-w-2xl">
        <p className="kicker text-clay">Контакти</p>
        <h1 className="mt-3 font-display text-5xl leading-[1.08] text-clay md:text-6xl">Як з нами зв’язатися</h1>
      </header>

      <div className="mt-12 grid gap-12 md:grid-cols-2 md:items-stretch md:gap-16">
        <section className="flex flex-col" aria-label="Телефон і пошта">
          <div className="divide-y divide-wood/10">
            {contacts.phones.length > 0 ? (
              <Row label="Телефон">
                {contacts.phones.map((phone, index) => (
                  <a
                    key={phone}
                    href={contacts.phoneHrefs[index]}
                    className={`${tap} font-display text-3xl leading-tight ${index > 0 ? 'mt-1' : ''}`}
                  >
                    {phone}
                  </a>
                ))}
              </Row>
            ) : null}

            {contacts.email ? (
              <Row label="Пошта">
                <a href={`mailto:${contacts.email}`} className={`${tap} break-all text-lg`}>
                  {contacts.email}
                </a>
              </Row>
            ) : null}

            {(contacts.source === 'fallback' ? contactPageChannels() : publicContactChannels(contacts)).length > 0 ? (
              <Row label="Зв’язок">
                <ContactChannelLinks
                  channels={contacts.source === 'fallback' ? contactPageChannels() : publicContactChannels(contacts)}
                />
              </Row>
            ) : null}

            {contacts.receptionHours ? (
              <Row label="Рецепція">
                <p>{contacts.receptionHours}</p>
              </Row>
            ) : null}

            {contacts.checkIn || contacts.checkOut ? (
              <Row label="Проживання">
                <p>
                  {contacts.checkIn ? `Заїзд з ${contacts.checkIn}` : null}
                  {contacts.checkIn && contacts.checkOut ? ' · ' : null}
                  {contacts.checkOut ? `виїзд до ${contacts.checkOut}` : null}
                </p>
              </Row>
            ) : null}
          </div>

          {bookingEnabled ? (
            <Link to="/bronuvannya" className={`${cta} mt-8 md:mt-auto`}>
              Забронювати номер
            </Link>
          ) : null}
        </section>

        <section className="flex flex-col" aria-label="Адреса і як доїхати">
          <Row label="Адреса">
            <a href={site.map.place} target="_blank" rel="noreferrer" className={tap}>
              {contacts.address ?? site.address}
              <br />
              {contacts.city || contacts.country
                ? [contacts.city, contacts.country].filter(Boolean).join(', ')
                : site.region}
            </a>
          </Row>

          <p className="kicker mt-1 text-wood/80">Як доїхати</p>
          <LocationMap className="mt-3 min-h-64 flex-1 md:min-h-80" />
          <a href={site.map.directions} target="_blank" rel="noreferrer" className={`${cta} mt-4`}>
            Прокласти маршрут
          </a>
        </section>
      </div>

      {accepted ? (
        <p className={`mt-20 max-w-2xl text-sm leading-relaxed ${sitePanel}`} role="status">
          {CONTACT_ACCEPTED_COPY}
        </p>
      ) : (
        <form noValidate onSubmit={submit} className="mt-20 grid gap-6 border-t border-wood/10 pt-16">
          <div className="max-w-2xl">
            <p className="kicker text-clay">Повідомлення</p>
            <h2 className="mt-3 font-display text-4xl text-clay">Напишіть нам</h2>
            <p className="mt-3 text-sm leading-relaxed text-wood/75">
              Ім’я, телефон і пошта обов’язкові. Далі кілька слів — про стіл, номер чи просто дорогу.
            </p>
          </div>
          <FormField id="contact-name" label="Ім’я" required error={errors.name}>
            <input
              id="contact-name"
              name="name"
              autoComplete="name"
              required
              aria-required="true"
              value={values.name}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'contact-name-error' : undefined}
              onChange={(event) => update('name', event.target.value)}
              className={fieldClass(errors.name)}
            />
          </FormField>
          <div className="grid gap-6 md:grid-cols-2">
            <FormField id="contact-phone" label="Телефон" required error={errors.phone}>
              <input
                id="contact-phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                aria-required="true"
                placeholder="+38 (095) 818-00-01"
                value={values.phone}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? 'contact-phone-error' : undefined}
                onChange={(event) => update('phone', event.target.value)}
                onBlur={checkPhone}
                className={fieldClass(errors.phone)}
              />
            </FormField>
            <FormField id="contact-email" label="Пошта" required error={errors.email}>
              <input
                id="contact-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                aria-required="true"
                placeholder="name@email.com"
                value={values.email}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'contact-email-error' : undefined}
                onChange={(event) => update('email', event.target.value)}
                onBlur={checkEmail}
                className={fieldClass(errors.email)}
              />
            </FormField>
          </div>
          <div hidden>
            <input
              name="company"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={company}
              onChange={(event) => setCompany(event.target.value)}
            />
          </div>
          <FormField id="contact-message" label="Що потрібно" required error={errors.message}>
            <textarea
              id="contact-message"
              name="message"
              rows={4}
              required
              aria-required="true"
              placeholder="Наприклад: стіл на п’ятьох у суботу або номер на дві ночі"
              value={values.message}
              aria-invalid={Boolean(errors.message)}
              aria-describedby={errors.message ? 'contact-message-error' : undefined}
              onChange={(event) => update('message', event.target.value)}
              className={fieldClass(errors.message)}
            />
          </FormField>
          {notice ? (
            <p className="text-sm leading-relaxed text-clay" role="alert">
              {notice}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={!canSubmitContact(sending)}
            aria-busy={sending}
            className={`${cta} min-h-11 justify-self-start disabled:opacity-60 md:w-auto`}
          >
            {sending ? 'Надсилаємо…' : 'Надіслати'}
          </button>
        </form>
      )}
    </article>
  )
}
