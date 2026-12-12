import { DeskHome } from '@/components/designs/DeskHome'
import { MarketHome } from '@/components/designs/MarketHome'
import { StoryHome } from '@/components/designs/StoryHome'
import { getDesign } from '@/lib/design'
import { getCustomer, getPayloadClient } from '@/lib/payload'
import { getClientPrices, getFavourites, getStockAlerts } from '@/lib/pricing'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const payload = await getPayloadClient()
  const [customer, design] = await Promise.all([getCustomer(), getDesign()])
  const [{ docs: categories }, { docs: featured }] = await Promise.all([
    payload.find({ collection: 'categories', limit: 50, depth: 0, sort: 'sortOrder' }),
    payload.find({
      collection: 'products',
      where: { badge: { exists: true }, published: { equals: true } },
      limit: 8,
      depth: 1,
      sort: '-updatedAt',
    }),
  ])
  const ids = featured.map((p) => p.id)
  const [prices, favourites, alerts] = await Promise.all([
    getClientPrices(customer, ids),
    getFavourites(customer, ids),
    getStockAlerts(customer, ids),
  ])
  const data = { customer, categories, featured, prices, favourites, alerts }

  if (design === 'story') return <StoryHome {...data} />
  if (design === 'market') return <MarketHome {...data} />
  return <DeskHome {...data} />
}
