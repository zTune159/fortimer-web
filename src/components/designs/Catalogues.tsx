import Link from 'next/link'
import { ProductCard, ProductRow } from '@/components/ProductCard'
import { readCart } from '@/lib/cart'
import { categoryPhoto, photoBg } from '@/lib/images'
import { getCustomer, getPayloadClient } from '@/lib/payload'
import { formatMoney, getClientPrices } from '@/lib/pricing'
import type { CatalogueProps } from './types'

function SearchForm({ q, category, badge, categories, withCategory = true }: CatalogueProps & { withCategory?: boolean }) {
  return (
    <form className="toolbar" action="/catalog">
      <input name="q" defaultValue={q} placeholder="Search by name or code…" aria-label="Search" />
      {withCategory ? (
        <select name="category" defaultValue={category} aria-label="Category">
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug ?? ''}>
              {c.name}
            </option>
          ))}
        </select>
      ) : (
        category && <input type="hidden" name="category" value={category} />
      )}
      {badge && <input type="hidden" name="badge" value={badge} />}
      <button type="submit">Search</button>
    </form>
  )
}

function Chips({ badge, href }: CatalogueProps) {
  return (
    <div className="chips">
      <Link className={`chip ${!badge ? 'active' : ''}`} href={href({ badge: '', page: '' })}>All products</Link>
      <Link className={`chip ${badge === 'new' ? 'active' : ''}`} href={href({ badge: 'new', page: '' })}>New</Link>
      <Link className={`chip ${badge === 'offer' ? 'active' : ''}`} href={href({ badge: 'offer', page: '' })}>Special offers</Link>
    </div>
  )
}

function Pager({ page, totalPages, href }: CatalogueProps) {
  if (totalPages <= 1) return null
  return (
    <div className="chips pager">
      {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
        <Link key={n} className={`chip ${n === page ? 'active' : ''}`} href={href({ page: String(n) })}>
          {n}
        </Link>
      ))}
    </div>
  )
}

function LoginNotice({ customer }: CatalogueProps) {
  if (customer) return null
  return (
    <p className="notice">
      <Link href="/login?next=/catalog"><u>Log in</u></Link> to see your prices, or{' '}
      <Link href="/#join"><u>become a customer</u></Link>.
    </p>
  )
}

function Cards(props: CatalogueProps) {
  const { products, prices, favourites, alerts, customer, href, page } = props
  if (products.length === 0) return <p className="empty">No products found.</p>
  return (
    <div className="grid">
      {products.map((p) => (
        <ProductCard
          key={p.id}
          product={p}
          price={prices.get(p.id)}
          loggedIn={!!customer}
          favourite={favourites.get(p.id)}
          alertActive={alerts.has(p.id)}
          back={href({ page: String(page) })}
        />
      ))}
    </div>
  )
}

/* ---------- Order desk: dense list with a live order summary ---------- */

export function DeskCatalogue(props: CatalogueProps) {
  const { products, prices, favourites, alerts, customer, href, page, title, totalDocs } = props
  return (
    <section className="desk-catalogue">
      <div className="desk-cat-main">
        <div className="page-head">
          <h1 className="page-title">{title}</h1>
          <span className="muted">
            {totalDocs} products{props.q ? ` for “${props.q}”` : ''}
          </span>
        </div>
        <Chips {...props} />
        <nav className="chips desk-cat-chips" aria-label="Categories">
          <Link className={`chip ${!props.category ? 'active' : ''}`} href={href({ category: '', page: '' })}>All categories</Link>
          {props.categories.map((c) => (
            <Link key={c.id} className={`chip ${c.slug === props.category ? 'active' : ''}`} href={href({ category: c.slug ?? '', page: '' })}>
              {c.name}
            </Link>
          ))}
        </nav>
        <LoginNotice {...props} />
        {products.length === 0 ? (
          <p className="empty">No products found.</p>
        ) : (
          <div className="row-list">
            <div className="row-head" aria-hidden>
              <span />
              <span>Product</span>
              <span>Price</span>
              <span>Quantity</span>
              <span />
            </div>
            {products.map((p) => (
              <ProductRow
                key={p.id}
                product={p}
                price={prices.get(p.id)}
                loggedIn={!!customer}
                favourite={favourites.get(p.id)}
                alertActive={alerts.has(p.id)}
                back={href({ page: String(page) })}
              />
            ))}
          </div>
        )}
        <Pager {...props} />
      </div>
      <OrderSummary />
    </section>
  )
}

async function OrderSummary() {
  const cart = await readCart()
  const ids = Object.keys(cart).map(Number)
  const customer = await getCustomer()
  const payload = await getPayloadClient()
  const products = ids.length
    ? (await payload.find({ collection: 'products', where: { id: { in: ids } }, limit: ids.length, depth: 0, sort: 'name' })).docs
    : []
  const prices = await getClientPrices(customer, ids)
  let total = 0
  for (const p of products) total += (prices.get(p.id) ?? 0) * cart[String(p.id)]
  return (
    <aside className="panel order-summary-box">
      <h2>Your order</h2>
      {products.length === 0 ? (
        <p className="muted">Add products with the quantity box. They collect here.</p>
      ) : (
        <>
          <ul>
            {products.map((p) => (
              <li key={p.id}>
                <span>{p.name}</span>
                <span className="muted">× {cart[String(p.id)]}</span>
              </li>
            ))}
          </ul>
          {customer && (
            <div className="summary-total">
              <span>Total excl. VAT</span>
              <strong>{formatMoney(total)}</strong>
            </div>
          )}
        </>
      )}
      <Link href="/cart" className="btn">Review and send →</Link>
    </aside>
  )
}

/* ---------- Provenance: photo banner, category tabs, large cards ---------- */

export function StoryCatalogue(props: CatalogueProps) {
  const { categories, category, title, href, totalDocs } = props
  const active = categories.find((c) => c.slug === category)
  return (
    <>
      <section className="story-cat-banner" style={photoBg(categoryPhoto(active?.name ?? 'fish market'), 2000, '#1c3236')}>
        <span className="eyebrow">Our products</span>
        <h1 className="page-title">{title}</h1>
        <p>{totalDocs} products for professional kitchens</p>
      </section>
      <nav className="story-tabs" aria-label="Categories">
        <Link href={href({ category: '', page: '' })} className={!category ? 'on' : ''}>Everything</Link>
        {categories.map((c) => (
          <Link key={c.id} href={href({ category: c.slug ?? '', page: '' })} className={c.slug === category ? 'on' : ''}>
            {c.name}
          </Link>
        ))}
      </nav>
      <section className="story-catalogue">
        <div className="story-cat-tools">
          <SearchForm {...props} withCategory={false} />
          <Chips {...props} />
        </div>
        <LoginNotice {...props} />
        <Cards {...props} />
        <Pager {...props} />
      </section>
    </>
  )
}

/* ---------- Wholesale market: facet sidebar and product tiles ---------- */

export function MarketCatalogue(props: CatalogueProps) {
  const { categories, category, badge, title, href, totalDocs, q } = props
  return (
    <section className="mk-catalogue">
      <p className="muted breadcrumb">
        <Link href="/">Home</Link> › <Link href="/catalog">All products</Link>
        {title !== 'Product catalogue' && <> › {title}</>}
      </p>
      <div className="mk-cat-layout">
        <aside className="mk-facets">
          <details open>
            <summary>Category</summary>
            <Link href={href({ category: '', page: '' })} className={!category ? 'on' : ''}>All categories</Link>
            {categories.map((c) => (
              <Link key={c.id} href={href({ category: c.slug ?? '', page: '' })} className={c.slug === category ? 'on' : ''}>
                {c.name}
              </Link>
            ))}
          </details>
          <details open>
            <summary>Show</summary>
            <Link href={href({ badge: '', page: '' })} className={!badge ? 'on' : ''}>All products</Link>
            <Link href={href({ badge: 'new', page: '' })} className={badge === 'new' ? 'on' : ''}>New arrivals</Link>
            <Link href={href({ badge: 'offer', page: '' })} className={badge === 'offer' ? 'on' : ''}>Special offers</Link>
          </details>
        </aside>
        <div className="mk-results">
          <div className="mk-results-head">
            <h1 className="page-title">{title}</h1>
            <span className="muted">
              {totalDocs} products{q ? ` for “${q}”` : ''}
            </span>
          </div>
          <div className="mk-phone-filters">
            <Chips {...props} />
          </div>
          <LoginNotice {...props} />
          <Cards {...props} />
          <Pager {...props} />
        </div>
      </div>
    </section>
  )
}
