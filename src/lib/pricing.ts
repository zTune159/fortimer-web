import 'server-only'
import type { Customer } from '@/payload-types'
import { getPayloadClient } from './payload'

/**
 * Returns the price each product costs for this client: their price list first, then the
 * product's base price. Guests get no prices at all.
 */
export async function getClientPrices(
  customer: Customer | null,
  productIds: number[],
): Promise<Map<number, number>> {
  const prices = new Map<number, number>()
  if (!customer || productIds.length === 0) return prices
  const payload = await getPayloadClient()

  const { docs: products } = await payload.find({
    collection: 'products',
    where: { id: { in: productIds } },
    limit: productIds.length,
    depth: 0,
    overrideAccess: true,
    select: { basePrice: true },
  })
  for (const p of products) {
    if (typeof p.basePrice === 'number') prices.set(p.id, p.basePrice)
  }

  // Re-read the client server-side so the price list cannot be spoofed.
  const fresh = await payload.findByID({
    collection: 'customers',
    id: customer.id,
    depth: 0,
    overrideAccess: true,
  })
  const priceListId = typeof fresh.priceList === 'object' ? fresh.priceList?.id : fresh.priceList
  if (priceListId) {
    const { docs } = await payload.find({
      collection: 'prices',
      where: { priceList: { equals: priceListId }, product: { in: productIds } },
      limit: productIds.length,
      depth: 0,
      overrideAccess: true,
    })
    for (const row of docs) {
      const pid = typeof row.product === 'object' ? row.product.id : row.product
      prices.set(pid, row.price)
    }
  }
  return prices
}

export const formatMoney = (n: number) =>
  new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }).format(n)
