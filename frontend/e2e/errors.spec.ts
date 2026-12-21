import { expect, test } from '@playwright/test'

test('invalid input and rate limiting are explained, also on a small screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  // Stubbed, so the test doesn't use up the real rate limit
  await page.route('**/api/urls', (route) =>
    route.fulfill({ status: 429, headers: { 'Retry-After': '30' } }),
  )
  await page.goto('/')

  await page.getByLabel('Long URL').fill('not a url')
  await page.getByRole('button', { name: 'Shorten' }).click()
  await expect(page.getByRole('alert')).toContainText('starting with http')

  await page.getByLabel('Long URL').fill(`https://example.com/${'long'.repeat(40)}`)
  await page.getByRole('button', { name: 'Shorten' }).click()
  await expect(page.getByRole('alert')).toContainText(/Try again in \d+ s/)
  await expect(page.getByRole('button', { name: 'Shorten' })).toBeDisabled()

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
})
