import 'server-only'
import type { Customer, Favourite } from '@/payload-types'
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
  // A manager's offer on a favourite beats everything else while it is valid.
  const offers = await getFavourites(customer, productIds)
  for (const [pid, fav] of offers) {
    if (isOfferActive(fav)) prices.set(pid, fav.offerPrice!)
  }
  return prices
}

export const isOfferActive = (fav: Favourite | undefined): boolean => {
  if (!fav || typeof fav.offerPrice !== 'number') return false
  if (!fav.offerValidUntil) return true
  // Valid through the whole "valid until" day.
  return new Date(fav.offerValidUntil).getTime() + 24 * 60 * 60 * 1000 > Date.now()
}

/** The client's favourites among these products (all of them when productIds is omitted). */
export async function getFavourites(
  customer: Customer | null,
  productIds?: number[],
): Promise<Map<number, Favourite>> {
  const map = new Map<number, Favourite>()
  if (!customer || productIds?.length === 0) return map
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'favourites',
    where: {
      customer: { equals: customer.id },
      ...(productIds ? { product: { in: productIds } } : {}),
    },
    limit: 1000,
    depth: 0,
    overrideAccess: true,
  })
  for (const fav of docs) {
    map.set(typeof fav.product === 'object' ? fav.product.id : fav.product, fav)
  }
  return map
}

export const formatMoney = (n: number) =>
  new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }).format(n)

/** Out-of-stock products this client is waiting for (alert set, not yet sent). */
export async function getStockAlerts(customer: Customer | null, productIds: number[]): Promise<Set<number>> {
  const set = new Set<number>()
  if (!customer || productIds.length === 0) return set
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'stock-alerts',
    where: {
      customer: { equals: customer.id },
      product: { in: productIds },
      notifiedAt: { exists: false },
    },
    limit: productIds.length,
    depth: 0,
    overrideAccess: true,
  })
  for (const a of docs) set.add(typeof a.product === 'object' ? a.product.id : a.product)
  return set
}
