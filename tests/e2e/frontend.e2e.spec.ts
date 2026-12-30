import { expect, test } from '@playwright/test'

// Relies on the sample data from `npm run seed`.
const CLIENT = { email: 'chef@demo-restaurant.test', password: 'demo-client' }

test('guests see the catalogue without prices', async ({ page }) => {
  await page.goto('/catalog?category=seafood')
  await expect(page.getByRole('heading', { name: 'Seafood' })).toBeVisible()
  await expect(page.getByText('Vannamei shrimp ASC 16/20 easy peel')).toBeVisible()
  await expect(page.getByText('Price on request').first()).toBeVisible()
  await expect(page.getByText('€')).toHaveCount(0)
})

test('search finds products by code', async ({ page }) => {
  await page.goto('/catalog?q=B-202')
  await expect(page.getByRole('link', { name: 'Beef entrecôte' })).toBeVisible()
  await expect(page.locator('article.card')).toHaveCount(1)
})

test('a client sees their own prices and sends an order request', async ({ page }) => {
  await page.goto('/login?next=/catalog')
  await page.getByLabel('Email').fill(CLIENT.email)
  await page.getByLabel('Password').fill(CLIENT.password)
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page.getByRole('link', { name: 'My account, Demo Restaurant OÜ' })).toBeVisible()

  // S-701 has a client price of 6.90 (base 7.50); S-702 uses the base price 8.50.
  await page.goto('/catalog?q=S-70')
  const special = page.locator('article.card', { hasText: 'S-701' })
  await expect(special.getByText('€6.90')).toBeVisible()
  await expect(page.locator('article.card', { hasText: 'S-702' }).getByText('€8.50')).toBeVisible()

  await special.getByLabel(/Quantity/).fill('3')
  await special.getByRole('button', { name: 'Add to cart' }).click()
  await expect(page.getByRole('link', { name: /Cart, 1 products/ })).toBeVisible()

  await page.goto('/cart')
  await expect(page.getByText('Total excl. VAT: €20.70')).toBeVisible()
  await page.getByLabel('Comment for Fortimer').fill('Please deliver before 10:00')
  await page.getByRole('button', { name: 'Send order request' }).click()

  await expect(page).toHaveURL(/\/account\?placed=W\d+/)
  await expect(page.getByText(/Order request W\d+ was sent/)).toBeVisible()
  await expect(page.getByText('Waiting for confirmation').first()).toBeVisible()
})

test('become-a-customer form is accepted', async ({ page }) => {
  await page.goto('/#join')
  await page.getByLabel('Company name *').fill('Test Bistro OÜ')
  await page.getByLabel('Contact person *').fill('Test Person')
  await page.getByLabel('Email *').fill('test@bistro.test')
  await page.getByRole('button', { name: 'Send request' }).click()
  await expect(page.getByText('Our sales team will contact you shortly')).toBeVisible()
})

test('picking a product on the home page marks its cut and links to it', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('group', { name: 'Choose a category' }).getByRole('button', { name: 'Pork' }).click()
  await page.getByRole('button', { name: 'Pork tenderloin', exact: true }).click()
  await expect(page.locator('.chart-art .d-part.on')).toHaveCount(1)
  await expect(page.locator('.chart-art [data-part=tenderloin]')).toHaveClass(/on/)
  await expect(page.locator('.chart-labels')).toBeVisible()
  await expect(page.locator('.chart-labels .current')).toHaveText('tenderloin')
  await page.getByRole('link', { name: 'See product' }).click()
  await expect(page.getByRole('heading', { name: 'Pork tenderloin' })).toBeVisible()
})

test('the home page chart lets you choose a kind of fish and a shrimp size', async ({ page }) => {
  await page.goto('/')
  const categories = page.getByRole('group', { name: 'Choose a category' })
  const products = page.locator('.chart-list li')
  await categories.getByRole('button', { name: 'Frozen fish' }).click()
  await page.getByRole('group', { name: 'Choose a kind' }).getByRole('button', { name: 'Tuna' }).click()
  await expect(products).toHaveText(['Tuna loin, saku'])
  await categories.getByRole('button', { name: 'Seafood' }).click()
  await page.getByRole('group', { name: 'Choose a size' }).getByRole('button', { name: '26/30' }).click()
  await expect(products).toHaveText(['Cooked Vannamei shrimp ASC 26/30'])
})
