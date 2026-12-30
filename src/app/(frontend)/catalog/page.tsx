import Link from 'next/link'
import type { Where } from 'payload'
import { CutDrawing } from '@/components/CutDrawing'
import { ProductCard } from '@/components/ProductCard'
import { categoryDrawing, categoryTone } from '@/lib/drawings'
import { getCustomer, getPayloadClient } from '@/lib/payload'
import { getClientPrices, getFavourites, getStockAlerts } from '@/lib/pricing'

export const metadata = { title: 'Product catalogue' }
export const dynamic = 'force-dynamic'

type SP = Promise<{ q?: string; category?: string; badge?: string; page?: string; view?: string }>

export default async function CatalogPage({ searchParams }: { searchParams: SP }) {
  const { q = '', category = '', badge = '', page = '1', view = '' } = await searchParams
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
    sort: ['category.sortOrder', 'name'],
  })
  const ids = result.docs.map((p) => p.id)
  const [prices, favourites, alerts] = await Promise.all([
    getClientPrices(customer, ids),
    getFavourites(customer, ids),
    getStockAlerts(customer, ids),
  ])

  const href = (params: Record<string, string>) => {
    const sp = new URLSearchParams({ q, category, badge, view, ...params })
    for (const [k, v] of [...sp.entries()]) if (!v) sp.delete(k)
    const s = sp.toString()
    return s ? `/catalog?${s}` : '/catalog'
  }

  const title =
    badge === 'offer' ? 'Special offers' : badge === 'new' ? 'New arrivals' : (active?.name ?? 'Product catalogue')
  const list = view === 'list'

  return (
    <>
      <nav className="category-rail" aria-label="Categories">
        <Link href={href({ category: '' })} aria-current={!active ? 'page' : undefined} className="tone-other">
          <CutDrawing drawing="box" />
          Everything
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={href({ category: c.slug ?? '' })}
            aria-current={c.id === active?.id ? 'page' : undefined}
            className={`tone-${categoryTone(c.name)}`}
          >
            <CutDrawing drawing={categoryDrawing(c.name)} />
            {c.name}
          </Link>
        ))}
      </nav>
      <section className="catalogue">
        <div className="catalogue-head">
          <h1 className="page-title">
            {title} <small>{result.totalDocs}</small>
          </h1>
          <form className="search" action="/catalog" id="search">
            <input name="q" type="search" defaultValue={q} placeholder="Name or code" aria-label="Search" />
            {category && <input type="hidden" name="category" value={category} />}
            {badge && <input type="hidden" name="badge" value={badge} />}
            {view && <input type="hidden" name="view" value={view} />}
            <button type="submit">Search</button>
          </form>
        </div>
        <div className="filters">
          <div role="group" aria-label="Show">
            {[
              ['', 'All products'],
              ['new', 'New'],
              ['offer', 'Special offers'],
            ].map(([key, label]) => (
              <Link key={key} href={href({ badge: key })} aria-current={badge === key ? 'true' : undefined}>
                {label}
              </Link>
            ))}
          </div>
          <div role="group" aria-label="View">
            <Link href={href({ view: '', page })} aria-current={!list ? 'true' : undefined}>
              Drawings
            </Link>
            <Link href={href({ view: 'list', page })} aria-current={list ? 'true' : undefined}>
              List
            </Link>
          </div>
        </div>
        {!customer && (
          <p className="notice">
            <Link href="/login?next=/catalog">Log in</Link> to see your prices, or{' '}
            <Link href="/#join">become a customer</Link>.
          </p>
        )}
        {result.docs.length === 0 ? (
          <p className="empty">
            No products found. <Link href="/catalog">Show the whole catalogue</Link>
          </p>
        ) : (
          <div className={list ? 'rows' : 'grid'}>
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
          <nav className="pages" aria-label="Pages">
            {Array.from({ length: result.totalPages }, (_, i) => i + 1).map((n) => (
              <Link key={n} aria-current={n === result.page ? 'page' : undefined} href={href({ page: String(n) })}>
                {n}
              </Link>
            ))}
          </nav>
        )}
      </section>
    </>
  )
}
