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
        <div className="hero-inner">
          <div className="hero-text">
            <span className="eyebrow">B2B · HoReCa · Estonia &amp; Latvia</span>
            <h1>Quality food for professional kitchens.</h1>
            <p>Fish, seafood, meat and ingredients for restaurants, hotels and foodservice.</p>
            <div className="hero-actions">
              <Link href="/catalog" className="btn btn-lg">
                Explore products →
              </Link>
              {customer ? (
                <Link href="/account" className="btn btn-lg ghost">
                  My orders
                </Link>
              ) : (
                <Link href="/#join" className="btn btn-lg ghost">
                  Become a customer
                </Link>
              )}
            </div>
          </div>
          <ol className="hero-steps">
            <li>
              <strong>Your own prices</strong>
              <span>Log in to see the prices agreed for your business.</span>
            </li>
            <li>
              <strong>Order in minutes</strong>
              <span>Search by name or code, or repeat a past order in one tap.</span>
            </li>
            <li>
              <strong>Confirmed by our team</strong>
              <span>We check every order request and confirm it in your account.</span>
            </li>
          </ol>
        </div>
      </section>
      <div className="strip">
        <span>Wholesale supply</span>
        <span>HoReCa specialists</span>
        <span>Estonia and Latvia</span>
        <span>Individual pricing</span>
      </div>

      <section className="range">
        <div className="section-head">
          <div>
            <span className="eyebrow">Our range</span>
            <h2>Everything for your kitchen</h2>
          </div>
          <Link href="/catalog" className="more">
            Full catalogue →
          </Link>
        </div>
        <div className="category-grid">
          {categories.map((c) => (
            <Link key={c.id} href={`/catalog?category=${c.slug}`} className="category-card">
              <span className="category-icon">{productEmoji(c.name)}</span>
              <span className="category-name">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {featured.length > 0 && (
        <section id="offers" className="featured">
          <div className="section-head">
            <div>
              <span className="eyebrow">Don&apos;t miss</span>
              <h2>New arrivals &amp; special offers</h2>
            </div>
            <Link href="/catalog?badge=offer" className="more">
              All offers →
            </Link>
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

      <section id="about" className="dark about">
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
          <div className="panel join-panel">
            <p className="lead">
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
