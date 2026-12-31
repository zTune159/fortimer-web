import Link from 'next/link'
import { CutChart, type ChartCategory, type ChartProduct } from '@/components/CutChart'
import { CutDrawing } from '@/components/CutDrawing'
import { ApplyForm } from '@/components/Forms'
import { ProductCard } from '@/components/ProductCard'
import { Reveal } from '@/components/Reveal'
import { DRAWINGS, categoryDrawing, categoryTone, productDrawing } from '@/lib/drawings'
import { getCustomer, getPayloadClient } from '@/lib/payload'
import type { Product } from '@/payload-types'
import { getClientPrices, getFavourites, getStockAlerts } from '@/lib/pricing'

export const dynamic = 'force-dynamic'

const plural = (n: number) => `${n} ${n === 1 ? 'product' : 'products'}`

type Item = Pick<Product, 'id' | 'name' | 'slug' | 'packSize'>

/** Products for the home chart: grouped by drawing, one for each cut or form first. */
function chartProducts(items: Item[], category: string): ChartProduct[] {
  const lead = categoryDrawing(category)
  const kinds = new Map<string, Map<string, ChartProduct[]>>()
  for (const p of items) {
    const at = productDrawing(p.name, category)
    // Shrimp are sold by size: the number of pieces, as in 16/20.
    const size = at.drawing === 'shrimp' ? p.name.match(/\d+\/\d+/)?.[0] : undefined
    const product = { id: p.id, slug: p.slug ?? '', name: p.name, packSize: p.packSize ?? '', size, ...at }
    const forms = kinds.get(at.drawing) ?? new Map<string, ChartProduct[]>()
    const form = at.entire ? 'whole' : at.parts.join()
    forms.set(form, [...(forms.get(form) ?? []), product])
    kinds.set(at.drawing, forms)
  }
  const count = (forms: Map<string, ChartProduct[]>) => [...forms.values()].flat().length
  return [...kinds]
    .sort(([a, x], [b, y]) => rank(a) - rank(b) || count(y) - count(x))
    .flatMap(([drawing, byForm]) => {
      // One product for each cut or form first, the most common form leading, then more of them.
      const forms = [...byForm.values()].sort((a, b) => Number(isCut(b[0])) - Number(isCut(a[0])) || b.length - a.length)
      const firsts = forms.map((f) => f[0])
      const others = forms.flatMap((f) => f.slice(1))
      const all = [...firsts, ...others]
      return drawing === 'shrimp' ? all : all.slice(0, Math.max(firsts.length, 6))
    })

  function rank(drawing: string) {
    return drawing === lead ? 0 : drawing === 'box' ? 2 : 1
  }
  function isCut(p: ChartProduct) {
    return p.parts.length < Object.keys(DRAWINGS[p.drawing].parts).length
  }
}

/** Widths, out of 12, that fill every row of the range whatever the number of categories. */
function rangeSpans(count: number): number[] {
  const rows = [
    [5, 4, 3],
    [3, 5, 4],
    [7, 5],
  ]
  const spans: number[] = []
  for (let r = 0; spans.length < count; r++) {
    const left = count - spans.length
    spans.push(...(left === 1 ? [12] : left === 2 || left === 4 ? [7, 5] : rows[r % 3]))
  }
  return spans
}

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
      select: {
        name: true,
        slug: true,
        packSize: true,
        category: true,
        sku: true,
        available: true,
      },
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
      items: products.filter(
        (p) => (typeof p.category === 'object' ? p.category.id : p.category) === c.id,
      ),
    }))
    .filter((r) => r.items.length > 0)
  const charts: ChartCategory[] = range.map(({ category: c, items }) => ({
    slug: c.slug ?? '',
    name: c.name,
    tone: categoryTone(c.name),
    drawing: categoryDrawing(c.name),
    products: chartProducts(items, c.name),
  }))
  // Beef has the clearest chart, so the page opens on it when there is any.
  charts.sort((a, b) => Number(b.tone === 'beef') - Number(a.tone === 'beef'))
  const sample = range
    .map((r) => ({
      ...r.items.find((p) => p.available !== false),
      tone: categoryTone(r.category.name),
    }))
    .filter((p) => p.name)
    .filter((_, i) => i % 2 === 1)
    .slice(0, 4)

  const spans = rangeSpans(range.length)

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
          {range.map(({ category: c, items }, i) => (
            <Link
              key={c.id}
              href={`/catalog?category=${c.slug}`}
              className={`tone-${categoryTone(c.name)}`}
              style={{ '--span': spans[i] } as React.CSSProperties}
            >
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
            <Link href="/catalog">Whole catalogue</Link>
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
        <h2>What you get with an account</h2>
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
            <dd>Ask for an email when a product you need is back in stock.</dd>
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
            Fortimer is one of the leading frozen food wholesalers in Estonia. We supply
            restaurants, hotels, cafés and foodservice businesses in Estonia and Latvia, and help
            you put together the right range for your kitchen.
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
            <p>
              No. It is a request until our team confirms it. The status in your account shows when
              that happens.
            </p>
          </details>
          <details>
            <summary>What if something is out of stock?</summary>
            <p>
              Customers can ask for an email from the product page. We send it when the product is
              back.
            </p>
          </details>
        </div>
      </section>

      {!customer && (
        <section id="join" className="join tone-chicken">
          <div>
            <h2>Become a customer</h2>
            <p>
              Tell us about your business. We&apos;ll get back to you about our range, prices and
              samples, and set up your account with your own prices.
            </p>
            <CutDrawing drawing="chicken" />
          </div>
          <ApplyForm />
        </section>
      )}
    </>
  )
}
