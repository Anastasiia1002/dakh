import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  catalogCoverHref,
  catalogCoverPreload,
  catalogGallerySrcSet,
  catalogGalleryStem,
  heroPreload,
  listingHeroPreload,
  localWebpHref,
  localWebpSrcSet,
} from './localPhoto'

describe('local photo variants', () => {
  it('builds webp srcset for DAKH JPEGs and leaves remote photos alone', () => {
    assert.match(localWebpSrcSet('/dakh/images/dakh-facade-night.jpg') ?? '', /dakh-facade-night-800\.webp 800w/)
    assert.equal(localWebpSrcSet('https://images.unsplash.com/photo.jpg'), undefined)
    assert.equal(localWebpHref('/dakh/images/dakh-lounge.jpg'), '/dakh/images/dakh-lounge-800.webp')
  })

  it('preloads the mobile hero from the site base', () => {
    const preload = heroPreload('/dakh/')
    assert.equal(preload.href, '/dakh/images/dakh-hero-houses-800.webp')
    assert.match(preload.imagesrcset, /1920w/)
  })

  it('preloads a different opening photo for rooms and houses', () => {
    assert.match(listingHeroPreload('rooms', '/dakh/').href, /dakh-lounge-800\.webp/)
    assert.match(listingHeroPreload('houses', '/dakh/').href, /dakh-dining-800\.webp/)
  })

  it('points catalog covers at sized WebP files from the site base', () => {
    assert.equal(catalogCoverHref('dakh-room-14-1', '/dakh/'), '/dakh/images/covers/dakh-room-14-1-800.webp')
    assert.match(catalogCoverPreload('house-7', '/').imagesrcset, /house-7-1920\.webp 1920w/)
  })

  it('names sized gallery files from the catalog photo URL', () => {
    const url = 'https://photos.bookmenow.pro/f/staff-photos-additional/1773154628513-IMG_1517.webp'
    assert.equal(catalogGalleryStem(url), '1773154628513-IMG_1517')
    assert.match(catalogGallerySrcSet(url, '/dakh/') ?? '', /1773154628513-IMG_1517-192\.webp 192w/)
    assert.equal(catalogGalleryStem('not-a-url'), undefined)
  })
})
