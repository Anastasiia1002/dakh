import { expect, test } from '@playwright/test'

const publicRoutes = [
  '/',
  '/rooms',
  '/houses',
  '/rooms/dakh-room-14-1',
  '/houses/house-7',
  '/menu',
  '/pro-nas',
  '/kontakty',
  '/oferta',
  '/bronuvannya',
  '/moie-bronyuvannya',
  '/bronuvannya/pidtverdzhennya',
]

test.describe('public site', () => {
  for (const path of publicRoutes) {
    test(`renders ${path} without horizontal overflow`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      await page.goto(path, { waitUntil: 'domcontentloaded' })
      await expect(page.locator('main')).toBeVisible()
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow).toBeLessThanOrEqual(1)
      expect(errors).toEqual([])
    })
  }

  test('keeps UAT pages out of search and hides booking tokens from canonical URLs', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow')
    await page.goto('/bronuvannya/pidtverdzhennya/not-a-real-token')
    await expect(page).toHaveURL(/\/bronuvannya\/pidtverdzhennya$/)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/bronuvannya\/pidtverdzhennya$/)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow')
  })

  test('shows a dedicated not-found page', async ({ page }) => {
    await page.goto('/this-page-does-not-exist')
    await expect(page.getByRole('heading', { name: 'Сторінку не знайдено' })).toBeVisible()
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow')
  })

  test('opens and closes the mobile menu from the keyboard', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    const menuButton = page.getByRole('button', { name: 'Відкрити меню' })
    await menuButton.focus()
    await expect(menuButton).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog', { name: 'Меню сайту' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog', { name: 'Меню сайту' })).toHaveCount(0)
  })

  test('opens the mobile menu with a pointer or tap', async ({ page, browserName, hasTouch }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    const menuButton = page.getByRole('button', { name: 'Відкрити меню' })
    if (hasTouch) {
      await menuButton.tap()
    } else if (browserName === 'webkit') {
      // Desktop Playwright WebKit on this macOS host delivers mouse events at invalid
      // coordinates. Touch tap and keyboard activation are covered separately.
      test.skip(true, 'Desktop WebKit mouse coordinates are unreliable in this Playwright host')
    } else {
      await menuButton.click()
    }
    await expect(page.getByRole('dialog', { name: 'Меню сайту' })).toBeVisible()
  })

  test('keeps an invalid review invitation private', async ({ page }) => {
    await page.goto('/review/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow')
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/review$/)
    await expect(page.locator('body')).not.toContainText('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa')
  })
})

test.describe('responsive widths', () => {
  for (const width of [320, 375, 768, 1280]) {
    test(`homepage fits ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/')
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow).toBeLessThanOrEqual(1)
    })
  }
})
