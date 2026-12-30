import Link from 'next/link'
import { CutChart, type ChartCategory } from '@/components/CutChart'
import { CutDrawing } from '@/components/CutDrawing'
import { ApplyForm } from '@/components/Forms'
import { ProductCard } from '@/components/ProductCard'
import { Reveal } from '@/components/Reveal'
import { categoryDrawing, categoryTone, productDrawing } from '@/lib/drawings'
import { getCustomer, getPayloadClient } from '@/lib/payload'
import { getClientPrices, getFavourites, getStockAlerts } from '@/lib/pricing'

export const dynamic = 'force-dynamic'

const plural = (n: number) => `${n} ${n === 1 ? 'product' : 'products'}`

export default async function HomePage() {
  const payload = await getPayloadClient()
  const customer = await getCustomer()
  const [{ docs: categories }, { docs: products }, { docs: featured }] = await Promise.all([
    payload.find({ collection: 'categories', limit: 50, depth: 0, sort: 'sortOrder' }),
    payload.find({
      collection: 'products',
      where: { published: { equals: true } },
      limit: 1000,
      depth: 0,
      sort: 'name',
      select: { name: true, slug: true, packSize: true, category: true, sku: true, available: true },
    }),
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

  const range = categories
    .map((c) => ({
      category: c,
      items: products.filter((p) => (typeof p.category === 'object' ? p.category.id : p.category) === c.id),
    }))
    .filter((r) => r.items.length > 0)
  const charts: ChartCategory[] = range.map(({ category: c, items }) => ({
    slug: c.slug ?? '',
    name: c.name,
    tone: categoryTone(c.name),
    drawing: categoryDrawing(c.name),
    products: items.slice(0, 12).map((p) => ({
      id: p.id,
      slug: p.slug ?? '',
      name: p.name,
      packSize: p.packSize ?? '',
      ...productDrawing(p.name, c.name),
    })),
  }))
  // Beef has the clearest chart, so the page opens on it when there is any.
  charts.sort((a, b) => Number(b.tone === 'beef') - Number(a.tone === 'beef'))
  const sample = range
    .map((r) => ({ ...r.items.find((p) => p.available !== false), tone: categoryTone(r.category.name) }))
    .filter((p) => p.name)
    .filter((_, i) => i % 2 === 1)
    .slice(0, 4)

  const words = (
    <>
      <h1>Meat and fish for professional kitchens</h1>
      <p>Fortimer supplies restaurants, hotels and cafés in Estonia and Latvia.</p>
      <div className="actions">
        <Link href="/catalog" className="btn">
          Browse the catalogue
        </Link>
        {customer ? (
          <Link href="/account">Repeat a past order</Link>
        ) : (
          <Link href="/#join">Become a customer</Link>
        )}
      </div>
    </>
  )

  return (
    <>
      {charts.length > 0 ? (
        <CutChart categories={charts}>{words}</CutChart>
      ) : (
        <section className="chart tone-beef">
          <div className="chart-words">{words}</div>
        </section>
      )}

      <section className="how">
        <div>
          <h2>One order for the whole kitchen</h2>
          <ol>
            <li>Pick products by cut, name or code, and set how much you need.</li>
            <li>Choose a delivery date and send the order as a request.</li>
            <li>Our team checks it and confirms. You follow the status in your account.</li>
          </ol>
        </div>
        <figure className="slip">
          <figcaption>Sample order</figcaption>
          <ul>
            {sample.map((p, i) => (
              <li key={p.sku} className={`tone-${p.tone}`}>
                <CutDrawing {...productDrawing(p.name)} />
                <span>
                  <strong>{p.name}</strong>
                  {p.packSize}
                </span>
                <b>{[2, 5, 1, 3][i]}×</b>
              </li>
            ))}
          </ul>
          <p>Status: waiting for confirmation</p>
        </figure>
      </section>

      <section className="range">
        <h2>The range</h2>
        <Reveal className="range-blocks">
          {range.map(({ category: c, items }) => (
            <Link key={c.id} href={`/catalog?category=${c.slug}`} className={`tone-${categoryTone(c.name)}`}>
              <strong>{c.name}</strong>
              <span>{plural(items.length)}</span>
              <CutDrawing drawing={categoryDrawing(c.name)} />
            </Link>
          ))}
        </Reveal>
      </section>

      {featured.length > 0 && (
        <section id="offers">
          <div className="section-head">
            <h2>New and on offer</h2>
            <Link href="/catalog?badge=offer">All special offers</Link>
          </div>
          <div className="grid">
            {featured.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                price={prices.get(p.id)}
                loggedIn={!!customer}
                favourite={favourites.get(p.id)}
                alertActive={alerts.has(p.id)}
                back="/#offers"
              />
            ))}
          </div>
        </section>
      )}

      <section className="perks tone-frozen">
        <h2>Your account remembers your kitchen</h2>
        <dl>
          <div>
            <dt>Your own prices</dt>
            <dd>Every product shows the price agreed with you, excluding VAT.</dd>
          </div>
          <div>
            <dt>Order again</dt>
            <dd>Put a past order back in the cart, change the amounts and send it.</dd>
          </div>
          <div>
            <dt>Favourites</dt>
            <dd>Your sales manager sees what you save and can send you an offer on it.</dd>
          </div>
          <div>
            <dt>Back in stock</dt>
            <dd>Ask for an email when something you need returns.</dd>
          </div>
          <div>
            <dt>Invoices</dt>
            <dd>Download invoices, check your balance and print a statement.</dd>
          </div>
        </dl>
        <Link href={customer ? '/account' : '/login'} className="btn">
          {customer ? 'Open my account' : 'Log in'}
        </Link>
      </section>

      <section id="about" className="about tone-seafood">
        <CutDrawing drawing="octopus" />
        <div>
          <h2>A frozen food wholesaler in Tallinn</h2>
          <p>
            Fortimer is one of the leading frozen food wholesalers in Estonia. We supply restaurants, hotels, cafés and
            foodservice businesses in Estonia and Latvia, and help you put together the right range for your kitchen.
          </p>
          <p>Fortimer OÜ, Järve 54, 11314 Tallinn</p>
        </div>
      </section>

      <section className="questions">
        <h2>Before you order</h2>
        <div>
          <details>
            <summary>Who can order?</summary>
            <p>Restaurants, hotels, cafés and other businesses with a Fortimer customer account.</p>
          </details>
          <details>
            <summary>Why don&apos;t I see prices?</summary>
            <p>Prices are agreed with each customer. Log in and you see yours on every product.</p>
          </details>
          <details>
            <summary>Is my order final when I send it?</summary>
            <p>No. It is a request until our team confirms it. The status in your account shows when that happens.</p>
          </details>
          <details>
            <summary>What if something is out of stock?</summary>
            <p>Customers can ask for an email from the product page. We send it when the product is back.</p>
          </details>
        </div>
      </section>

      {!customer && (
        <section id="join" className="join tone-chicken">
          <div>
            <h2>Become a customer</h2>
            <p>
              Tell us about your business. We&apos;ll get back to you about our range, prices and samples, and set up
              your account with your own prices.
            </p>
            <CutDrawing drawing="chicken" />
          </div>
          <ApplyForm />
        </section>
      )}
    </>
  )
}
