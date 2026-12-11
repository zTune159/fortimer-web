import Link from 'next/link'
import { ApplyForm } from '@/components/Forms'
import { ProductCard } from '@/components/ProductCard'
import { getCustomer, getPayloadClient } from '@/lib/payload'
import { getClientPrices, getFavourites, getStockAlerts } from '@/lib/pricing'
import { productEmoji } from '@/lib/emoji'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const payload = await getPayloadClient()
  const customer = await getCustomer()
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

  return (
    <>
      <section className="hero">
        <span className="eyebrow">B2B · HoReCa · Baltics</span>
        <h1>Quality food. For professional kitchens.</h1>
        <p>Fish, seafood, meat and ingredients for restaurants, hotels and foodservice.</p>
        <Link href="/catalog" className="btn">
          Explore products →
        </Link>
        {!customer && (
          <Link href="/#join" className="btn secondary">
            Become a customer
          </Link>
        )}
      </section>
      <div className="strip">
        <span>✓ Wholesale supply</span>
        <span>✓ HoReCa specialists</span>
        <span>✓ Estonia and Latvia</span>
        <span>✓ Individual pricing</span>
      </div>

      <section>
        <span className="eyebrow">Our range</span>
        <h2>Everything for your kitchen</h2>
        <div className="grid">
          {categories.map((c) => (
            <Link key={c.id} href={`/catalog?category=${c.slug}`} className="category-card">
              <div style={{ fontSize: 40 }}>{productEmoji(c.name)}</div>
              {c.name}
            </Link>
          ))}
        </div>
      </section>

      {featured.length > 0 && (
        <section id="offers">
          <span className="eyebrow">Don&apos;t miss</span>
          <h2>New arrivals & special offers</h2>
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

      <section id="about" className="dark">
        <span className="eyebrow">Your B2B partner</span>
        <h2>You cook. We deliver.</h2>
        <p>
          Fortimer is one of the leading frozen food wholesalers in Estonia, supplying restaurants,
          hotels, cafés and foodservice businesses in Estonia and Latvia. We help you put together
          the right range for your kitchen and agree terms that fit your business.
        </p>
      </section>

      {!customer && (
        <section id="join">
          <span className="eyebrow">Work with us</span>
          <h2>Become a customer</h2>
          <div className="panel" style={{ maxWidth: 820 }}>
            <p style={{ marginTop: 0 }}>
              Tell us about your business. We&apos;ll get back to you with our range, prices and
              samples, and set up your customer account with your own prices.
            </p>
            <ApplyForm />
          </div>
        </section>
      )}
    </>
  )
}
