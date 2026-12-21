import { expect, test } from '@playwright/test'

test('create a link by keyboard, follow it and see the click', async ({ page, context, request }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const target = `https://example.com/e2e/${Date.now()}`
  await page.goto('/')

  await page.getByLabel('Long URL').fill(target)
  await page.keyboard.press('Enter')

  const shortUrl = (await page.getByTestId('short-url').textContent())!
  await page.getByRole('button', { name: 'Copy', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(shortUrl)

  const redirect = await request.get(shortUrl, { maxRedirects: 0 })
  expect(redirect.status()).toBe(302)
  expect(redirect.headers()['location']).toBe(target)

  await page.getByRole('link', { name: 'View stats' }).click()
  await expect(page.getByTestId('click-count')).toHaveText('1')

  // History survives a reload
  await page.goto('/')
  await expect(page.getByRole('link', { name: target })).toBeVisible()
})
