import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { OfferConsentField } from '../components/booking/OfferConsentField'
import { Layout } from '../components/Layout'
import { PublicOfferLink } from '../components/PublicOfferLink'
import { ContactPage } from '../pages/ContactPage'
import { MenuPage } from '../pages/MenuPage'
import { PublicOfferPage } from '../pages/PublicOfferPage'
import { offerBlocksConfirmation } from './offerConsent'
import {
  OFFER_CONSENT_MESSAGE,
  PUBLIC_OFFER_DOCUMENT,
  PUBLIC_OFFER_LABEL,
  PUBLIC_OFFER_PATH,
  publicOfferPublished,
  type PublicOfferDocument,
} from './publicOffer'

const approved: PublicOfferDocument = {
  version: '2026-01',
  sections: [{ heading: 'Предмет', paragraphs: ['Затверджений текст договору.'] }],
}

function markup(node: ReactNode) {
  return renderToStaticMarkup(createElement(MemoryRouter, null, node))
}

describe('public offer', () => {
  it('stays unpublished until client-approved text is present', () => {
    assert.equal(publicOfferPublished(), false)
    assert.equal(publicOfferPublished(PUBLIC_OFFER_DOCUMENT), false)
    assert.equal(markup(createElement(PublicOfferPage)), '')
    assert.equal(markup(createElement(PublicOfferLink)), '')
    const layout = markup(createElement(Layout))
    const menu = markup(createElement(MenuPage))
    const contacts = markup(createElement(ContactPage))
    assert.equal(layout.includes(PUBLIC_OFFER_LABEL), false)
    assert.equal(menu.includes(PUBLIC_OFFER_LABEL), false)
    assert.equal(contacts.includes(PUBLIC_OFFER_LABEL), false)
    assert.equal(contacts.includes('type="checkbox"'), false)
    assert.match(contacts, /aria-label="Подзвонити, \+380938180001"/)
    assert.match(contacts, /href="https:\/\/wa\.me\/380938180001"/)
    assert.match(contacts, /href="viber:\/\/chat\?number=%2B380938180001"/)
    assert.match(contacts, /href="https:\/\/www\.instagram\.com\/dakh\.myhovo\/"/)
    assert.match(contacts, /href="tel:\+380958180001"/)
    assert.doesNotMatch(contacts, /t\.me\/\+380938180001/)
    assert.match(markup(createElement(PublicOfferPage, { document: approved })), /Затверджений текст договору/)
    assert.match(markup(createElement(PublicOfferLink, { document: approved })), new RegExp(`href="${PUBLIC_OFFER_PATH}"`))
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
    assert.match(unchecked, /href="\/dogovir-publichnoi-oferty"/)
    assert.match(unchecked, />договором публічної оферти</)
    assert.match(unchecked, /та погоджуюся з його умовами/)
    assert.doesNotMatch(unchecked, /target=/)
    assert.match(unchecked, new RegExp(OFFER_CONSENT_MESSAGE))
    const flow = readFileSync(new URL('../pages/BookingFlow.tsx', import.meta.url), 'utf8')
    const guard = flow.indexOf('offerBlocksConfirmation(offerRequired, offerAccepted)')
    const confirm = flow.indexOf('checkout.confirmCode(otpCode)')
    assert.ok(guard > -1 && confirm > guard)
    assert.match(flow, /publicOfferPublished\(\)/)
    assert.match(flow, /step: 'confirm'/)
    assert.doesNotMatch(flow, /offerAccepted = true|accepted: true \} = useState|useState\(true\)/)
  })
})
