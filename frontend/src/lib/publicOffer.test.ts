import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { OfferConsentField } from '../components/booking/OfferConsentField'
import { Layout } from '../components/Layout'
import { PublicOfferLink, PublicOfferReference } from '../components/PublicOfferLink'
import { ContactPage } from '../pages/ContactPage'
import { MenuPage } from '../pages/MenuPage'
import { PublicOfferPage } from '../pages/PublicOfferPage'
import { offerBlocksConfirmation } from './offerConsent'
import { seoForPath } from './seo'
import {
  OFFER_CONSENT_MESSAGE,
  PUBLIC_OFFER_DOCUMENT,
  PUBLIC_OFFER_LABEL,
  PUBLIC_OFFER_NOTICE,
  PUBLIC_OFFER_PATH,
  PUBLIC_OFFER_PUBLISHED_ON,
  PUBLIC_OFFER_VERSION,
  publicOfferDateLabel,
  publicOfferPublished,
  type PublicOfferDocument,
} from './publicOffer'

const unpublished: PublicOfferDocument = {
  version: '',
  publishedOn: '',
  notice: '',
  sections: [],
}

function markup(node: ReactNode) {
  return renderToStaticMarkup(createElement(MemoryRouter, null, node))
}

describe('public offer', () => {
  it('publishes the basic edition and keeps an empty document hidden', () => {
    assert.equal(publicOfferPublished(), true)
    assert.equal(publicOfferPublished(unpublished), false)
    assert.equal(markup(createElement(PublicOfferPage, { document: unpublished })), '')
    assert.equal(markup(createElement(PublicOfferLink, { document: unpublished })), '')
    const page = markup(createElement(PublicOfferPage))
    assert.match(page, new RegExp(PUBLIC_OFFER_LABEL))
    assert.match(page, new RegExp(PUBLIC_OFFER_NOTICE))
    assert.equal(publicOfferDateLabel(PUBLIC_OFFER_PUBLISHED_ON), '1 грудня 2026')
    assert.match(page, /dateTime="2026-12-01"/)
    assert.match(page, /1 грудня 2026/)
    assert.match(page, new RegExp(`Версія ${PUBLIC_OFFER_VERSION}`))
    assert.match(page, /Надсилання коду не створює бронювання/)
    assert.match(page, /Сервер бронювання її не зберігає і не перевіряє/)
    assert.match(page, /вул\. Солонецька, 2-И, с\. Мигове/)
    assert.match(page, /hello@dakh\.ua/)
    assert.match(page, /instagram\.com\/dakh\.myhovo/)
    assert.doesNotMatch(page, /єдрпоу|iban|штраф|повернен|скасуван|14:00|11:00|заїзд|виїзд|готел|оплат/i)
    assert.doesNotMatch(page, /t\.me\//)
    const layout = markup(createElement(Layout))
    const menu = markup(createElement(MenuPage))
    const contacts = markup(createElement(ContactPage))
    assert.match(layout, new RegExp(`href="${PUBLIC_OFFER_PATH}"`))
    assert.match(layout, new RegExp(PUBLIC_OFFER_LABEL))
    assert.match(menu, new RegExp(PUBLIC_OFFER_LABEL))
    assert.match(markup(createElement(PublicOfferReference)), /Базова редакція:/)
    assert.equal(contacts.includes(PUBLIC_OFFER_LABEL), false)
    assert.equal(contacts.includes('type="checkbox"'), false)
    assert.match(contacts, /aria-label="Подзвонити, \+380938180001"/)
    assert.match(contacts, /href="https:\/\/wa\.me\/380938180001"/)
    assert.match(contacts, /href="viber:\/\/chat\?number=%2B380938180001"/)
    assert.match(contacts, /href="https:\/\/www\.instagram\.com\/dakh\.myhovo\/"/)
    assert.match(contacts, /href="tel:\+380958180001"/)
    assert.doesNotMatch(contacts, /t\.me\/\+380938180001/)
    assert.equal(seoForPath('/oferta').title, 'Договір публічної оферти — DAKH')
    assert.equal(seoForPath('/oferta/').description, PUBLIC_OFFER_NOTICE)
    assert.equal(seoForPath('/oferta').index, true)
  })

  it('requires an explicit unchecked acceptance and keeps the offer in the same tab', () => {
    assert.equal(offerBlocksConfirmation(false, false), false)
    assert.equal(offerBlocksConfirmation(true, false), true)
    assert.equal(offerBlocksConfirmation(true, true), false)
    const unchecked = markup(
      createElement(OfferConsentField, {
        accepted: false,
        error: OFFER_CONSENT_MESSAGE,
        onAccepted: () => undefined,
        onOpenOffer: () => undefined,
      }),
    )
    assert.match(unchecked, /type="checkbox"/)
    assert.doesNotMatch(unchecked, /checked/)
    assert.match(unchecked, /Я ознайомився \/ ознайомилася з/)
    assert.match(unchecked, /href="\/oferta"/)
    assert.match(unchecked, />договором публічної оферти</)
    assert.match(unchecked, /та погоджуюся з його умовами/)
    assert.doesNotMatch(unchecked, /target=/)
    assert.match(unchecked, new RegExp(OFFER_CONSENT_MESSAGE))
    const flow = readFileSync(new URL('../pages/BookingFlow.tsx', import.meta.url), 'utf8')
    const start = flow.indexOf('await checkout.startCheckout(search.quote, guest)')
    const accept = flow.indexOf('checkout.acceptChangedPrice(guest)')
    const confirm = flow.indexOf('checkout.confirmCode(otpCode)')
    const guards = [...flow.matchAll(/offerBlocksConfirmation\(offerRequired, offerAccepted\)/g)].map(
      (match) => match.index ?? -1,
    )
    assert.deepEqual(guards.length, 3)
    assert.ok(guards[0] < start && start < guards[1] && guards[1] < accept && accept < guards[2] && guards[2] < confirm)
    assert.match(flow, /publicOfferPublished\(\)/)
    assert.match(flow, /step: 'contacts'/)
    assert.match(flow, /OFFER_CONSENT_RESUME/)
    assert.match(flow, /Додаткові послуги можна не обирати/)
    assert.doesNotMatch(flow, /Пропустити послуги/)
    const consentAt = flow.indexOf('<OfferConsentField')
    const codeStepAt = flow.indexOf('{codeStep ?')
    assert.ok(consentAt > -1 && codeStepAt > consentAt)
    assert.equal(flow.slice(codeStepAt).includes('<OfferConsentField'), false)
    assert.doesNotMatch(flow, /offerAccepted = true|accepted: true \} = useState|useState\(true\)/)
    assert.doesNotMatch(flow, /confirmCode\([\s\S]{0,80}offer|confirmEmailVerification\(/)
    const request = readFileSync(new URL('./publicBooking/types.ts', import.meta.url), 'utf8')
    const body = request.slice(
      request.indexOf('export interface ConfirmEmailVerificationRequest'),
      request.indexOf('export type PublicBookingStatus'),
    )
    assert.deepEqual(body.match(/code\?|acceptedTotalAmount\?|quoteToken\?/g), [
      'code?',
      'acceptedTotalAmount?',
      'quoteToken?',
    ])
    assert.doesNotMatch(body, /offer/i)
  })
})
