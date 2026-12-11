import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ProductCard } from '@/components/ProductCard'
import { getCustomer, getPayloadClient } from '@/lib/payload'
import { getClientPrices, getFavourites, getStockAlerts } from '@/lib/pricing'

export const metadata = { title: 'My favourites' }
export const dynamic = 'force-dynamic'

export default async function FavouritesPage() {
  const customer = await getCustomer()
  if (!customer) redirect('/login?next=/favourites')
  const favourites = await getFavourites(customer)
  const ids = [...favourites.keys()]
  const payload = await getPayloadClient()
  const products = ids.length
    ? (
        await payload.find({
          collection: 'products',
          where: { id: { in: ids } },
          limit: ids.length,
          depth: 1,
          sort: 'name',
        })
      ).docs
    : []
  const [prices, alerts] = await Promise.all([
    getClientPrices(customer, ids),
    getStockAlerts(customer, ids),
  ])

  return (
    <section>
      <h1 className="page-title">My favourites</h1>
      <p className="muted" style={{ marginTop: -12, marginBottom: 24 }}>
        Your sales manager sees your favourites and may send you a special offer on them.
      </p>
      {products.length === 0 ? (
        <p className="empty">
          No favourites yet. Tap ♡ on any product in the{' '}
          <Link href="/catalog">
            <u>catalogue</u>
          </Link>{' '}
          to save it here.
        </p>
      ) : (
        <div className="grid">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              price={prices.get(p.id)}
              loggedIn
              favourite={favourites.get(p.id)}
              alertActive={alerts.has(p.id)}
              back="/favourites"
            />
          ))}
        </div>
      )}
    </section>
  )
}
