import Link from 'next/link'
import type { Where } from 'payload'
import { ProductCard } from '@/components/ProductCard'
import { getCustomer, getPayloadClient } from '@/lib/payload'
import { getClientPrices, getFavourites, getStockAlerts } from '@/lib/pricing'

export const metadata = { title: 'Product catalogue' }
export const dynamic = 'force-dynamic'

type SP = Promise<{ q?: string; category?: string; badge?: string; page?: string }>

export default async function CatalogPage({ searchParams }: { searchParams: SP }) {
  const { q = '', category = '', badge = '', page = '1' } = await searchParams
  const payload = await getPayloadClient()
  const customer = await getCustomer()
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

  return (
    <section>
      <h1 className="page-title">
        {badge === 'offer' ? 'Special offers' : badge === 'new' ? 'New arrivals' : active?.name ?? 'Product catalogue'}
      </h1>
      <form className="toolbar" action="/catalog">
        <input name="q" defaultValue={q} placeholder="Search by name or code…" aria-label="Search" />
        <select name="category" defaultValue={category} aria-label="Category">
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug ?? ''}>
              {c.name}
            </option>
          ))}
        </select>
        {badge && <input type="hidden" name="badge" value={badge} />}
        <button type="submit">Search</button>
      </form>
      <div className="chips">
        <Link className={`chip ${!badge ? 'active' : ''}`} href={href({ badge: '' })}>
          All products
        </Link>
        <Link className={`chip ${badge === 'new' ? 'active' : ''}`} href={href({ badge: 'new' })}>
          New
        </Link>
        <Link className={`chip ${badge === 'offer' ? 'active' : ''}`} href={href({ badge: 'offer' })}>
          Special offers
        </Link>
      </div>
      {!customer && (
        <p className="notice">
          <Link href="/login?next=/catalog">
            <u>Log in</u>
          </Link>{' '}
          to see your prices, or <Link href="/#join"><u>become a customer</u></Link>.
        </p>
      )}
      {result.docs.length === 0 ? (
        <p className="empty">No products found.</p>
      ) : (
        <div className="grid">
          {result.docs.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              price={prices.get(p.id)}
              loggedIn={!!customer}
              favourite={favourites.get(p.id)}
              alertActive={alerts.has(p.id)}
              back={href({ page })}
            />
          ))}
        </div>
      )}
      {result.totalPages > 1 && (
        <div className="chips" style={{ marginTop: 24 }}>
          {Array.from({ length: result.totalPages }, (_, i) => i + 1).map((n) => (
            <Link key={n} className={`chip ${n === result.page ? 'active' : ''}`} href={href({ page: String(n) })}>
              {n}
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}
