import type { Where } from 'payload'
import { DeskCatalogue, MarketCatalogue, StoryCatalogue } from '@/components/designs/Catalogues'
import { getDesign } from '@/lib/design'
import { getCustomer, getPayloadClient } from '@/lib/payload'
import { getClientPrices, getFavourites, getStockAlerts } from '@/lib/pricing'

export const metadata = { title: 'Product catalogue' }
export const dynamic = 'force-dynamic'

type SP = Promise<{ q?: string; category?: string; badge?: string; page?: string }>

export default async function CatalogPage({ searchParams }: { searchParams: SP }) {
  const { q = '', category = '', badge = '', page = '1' } = await searchParams
  const payload = await getPayloadClient()
  const [customer, design] = await Promise.all([getCustomer(), getDesign()])
  const { docs: categories } = await payload.find({
    collection: 'categories',
    limit: 50,
    depth: 0,
    sort: 'sortOrder',
  })
  const active = categories.find((c) => c.slug === category)

  const and: Where[] = [{ published: { equals: true } }]
  if (active) and.push({ category: { equals: active.id } })
  if (badge === 'offer' || badge === 'new') and.push({ badge: { equals: badge } })
  const term = q.trim().slice(0, 100)
  if (term) and.push({ or: [{ name: { like: term } }, { sku: { like: term } }] })

  const result = await payload.find({
    collection: 'products',
    where: { and },
    limit: 48,
    page: Math.max(1, Number(page) || 1),
    depth: 1,
    sort: 'name',
  })
  const ids = result.docs.map((p) => p.id)
  const [prices, favourites, alerts] = await Promise.all([
    getClientPrices(customer, ids),
    getFavourites(customer, ids),
    getStockAlerts(customer, ids),
  ])

  const href = (params: Record<string, string>) => {
    const sp = new URLSearchParams({ q, category, badge, ...params })
    for (const [k, v] of [...sp.entries()]) if (!v) sp.delete(k)
    const s = sp.toString()
    return s ? `/catalog?${s}` : '/catalog'
  }

  const props = {
    customer,
    categories,
    featured: [],
    products: result.docs,
    prices,
    favourites,
    alerts,
    title:
      badge === 'offer' ? 'Special offers' : badge === 'new' ? 'New arrivals' : (active?.name ?? 'Product catalogue'),
    q,
    category,
    badge,
    page: result.page ?? 1,
    totalPages: result.totalPages,
    totalDocs: result.totalDocs,
    href,
  }
  if (design === 'story') return <StoryCatalogue {...props} />
  if (design === 'market') return <MarketCatalogue {...props} />
  return <DeskCatalogue {...props} />
}
