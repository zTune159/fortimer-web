import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'
import config from '../../src/payload.config.js'

// Relies on the sample data from `npm run seed`.
const CLIENT = { email: 'chef@demo-restaurant.test', password: 'demo-client' }

const payloadP = getPayload({ config })

async function login(page: Page) {
  await page.goto('/login')
  await page.getByLabel('Email').fill(CLIENT.email)
  await page.getByLabel('Password').fill(CLIENT.password)
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page).toHaveURL(/\/account$/)
}

async function demo() {
  const payload = await payloadP
  const client = (await payload.find({ collection: 'customers', where: { email: { equals: CLIENT.email } } })).docs[0]
  const product = async (sku: string) =>
    (await payload.find({ collection: 'products', where: { sku: { equals: sku } } })).docs[0]
  return { payload, client, product }
}

test.describe.configure({ mode: 'serial' })

test.beforeAll(async () => {
  const { payload, client } = await demo()
  await payload.delete({ collection: 'favourites', where: { customer: { equals: client.id } } })
  await payload.delete({ collection: 'stock-alerts', where: { customer: { equals: client.id } } })
})

test('a client favourites a product and sees the manager\'s offer', async ({ page }) => {
  const { payload, client, product } = await demo()
  await login(page)
  await page.goto('/catalog?q=B-202')
  await page.getByRole('button', { name: 'Add Beef entrecôte to favourites' }).click()
  await expect(page.getByRole('button', { name: 'Remove Beef entrecôte from favourites' })).toBeVisible()

  await page.goto('/favourites')
  await expect(page.getByRole('link', { name: 'Beef entrecôte' })).toBeVisible()
  await expect(page.getByText('€24.90')).toBeVisible()

  // The manager sees it as new and makes an offer.
  const p = await product('B-202')
  const fav = (
    await payload.find({
      collection: 'favourites',
      where: { customer: { equals: client.id }, product: { equals: p.id } },
    })
  ).docs[0]
  expect(fav.status).toBe('new')
  const updated = await payload.update({
    collection: 'favourites',
    id: fav.id,
    data: { offerPrice: 21.5, offerNote: 'For orders of 10 kg or more.' },
  })
  expect(updated.status).toBe('offered')

  await page.reload()
  await expect(page.getByText('Your offer')).toBeVisible()
  await expect(page.getByText('€21.50')).toBeVisible()
  await expect(page.getByText('For orders of 10 kg or more.')).toBeVisible()

  // Expired offers fall back to the normal price.
  await payload.update({ collection: 'favourites', id: fav.id, data: { offerValidUntil: '2020-01-01' } })
  await page.reload()
  await expect(page.getByText('€24.90')).toBeVisible()
})

test('a client asks for a back-in-stock alert and it is sent', async ({ page }) => {
  const { payload, client, product } = await demo()
  await login(page)
  await page.goto('/catalog?q=F-603')
  await page.getByRole('button', { name: /Notify me when back in stock/ }).click()
  await expect(page.getByText("We'll email you when it's back.")).toBeVisible()

  const p = await product('F-603')
  await payload.update({ collection: 'products', id: p.id, data: { available: true } })
  const alert = (
    await payload.find({
      collection: 'stock-alerts',
      where: { customer: { equals: client.id }, product: { equals: p.id } },
    })
  ).docs[0]
  expect(alert.notifiedAt).toBeTruthy()
  await payload.update({ collection: 'products', id: p.id, data: { available: false } })
})

test('a client reorders a past order in one tap', async ({ page }) => {
  await login(page)
  await page.getByRole('button', { name: 'Order again' }).first().click()
  await expect(page).toHaveURL(/\/cart\?reordered=W\d+/)
  await expect(page.getByText(/Added the products from order W\d+/)).toBeVisible()
  await expect(page.locator('tbody tr')).not.toHaveCount(0)
})

test('a client sees invoices, balance and a statement', async ({ page, request }) => {
  await login(page)
  await page.goto('/invoices')
  // 286.20 + 530.75 open, minus a 24.90 credit note; 286.20 is overdue.
  await expect(page.locator('.panel:has(> .muted:text-is("Balance due")) .stat-value')).toHaveText('€792.05')
  await expect(page.locator('.panel:has(> .muted:text-is("Overdue")) .stat-value')).toHaveText('€286.20')
  await expect(page.getByText('Overdue').first()).toBeVisible()
  await expect(page.getByRole('row', { name: /DEMO-1001.*Paid/ })).toBeVisible()

  const pdfHref = await page.getByRole('row', { name: /DEMO-1002/ }).getByRole('link', { name: /PDF/ }).getAttribute('href')
  // Payload only accepts the login cookie from the site itself; browsers send this header on a click.
  const headers = { 'Sec-Fetch-Site': 'same-origin' }
  const pdf = await page.request.get(pdfHref!, { headers })
  expect(pdf.status()).toBe(200)
  expect(pdf.headers()['content-type']).toContain('pdf')
  // Not logged in: no access to the PDF.
  expect((await request.get(pdfHref!, { headers })).status()).toBeGreaterThanOrEqual(400)

  await page.getByRole('button', { name: 'View statement' }).click()
  await expect(page.getByRole('heading', { name: 'Account statement' })).toBeVisible()
  await expect(page.getByText('Total balance due today')).toBeVisible()
  const csv = await page.request.get(await page.getByRole('link', { name: 'Download CSV' }).getAttribute('href') as string, { headers })
  expect(await csv.text()).toContain('DEMO-1002')
})
