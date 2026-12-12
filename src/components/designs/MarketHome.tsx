import Link from 'next/link'
import { ApplyForm } from '@/components/Forms'
import { Icon } from '@/components/Icon'
import { ProductCard } from '@/components/ProductCard'
import { categoryPhoto, photoBg } from '@/lib/images'
import type { HomeProps } from './types'

/** Wholesale market home: promo banners, category circles, product shelves, account banner. */
export function MarketHome({ customer, categories, featured, prices, favourites, alerts }: HomeProps) {
  const offers = featured.filter((p) => p.badge === 'offer')
  const fresh = featured.filter((p) => p.badge === 'new')
  const card = (p: (typeof featured)[number]) => (
    <ProductCard
      key={p.id}
      product={p}
      price={prices.get(p.id)}
      loggedIn={!!customer}
      favourite={favourites.get(p.id)}
      alertActive={alerts.has(p.id)}
      back="/#offers"
    />
  )

  return (
    <>
      <section className="mk-banners">
        <Link href="/catalog?badge=offer" className="mk-banner mk-banner-main" style={photoBg('shrimpPlatter', 1600, '#0d3b40')}>
          <span className="mk-flag">Weekly offers</span>
          <strong>Special prices for professional kitchens</strong>
          <span className="btn">Shop offers →</span>
        </Link>
        <Link href="/catalog?badge=new" className="mk-banner" style={photoBg('salmon', 900, '#20484d')}>
          <span className="mk-flag mk-flag-new">New in</span>
          <strong>New arrivals</strong>
        </Link>
        {customer ? (
          <Link href="/account" className="mk-banner mk-banner-plain">
            <Icon name="repeat" size={32} />
            <strong>Order again</strong>
            <span>Repeat a past order in one tap</span>
          </Link>
        ) : (
          <Link href="/#join" className="mk-banner mk-banner-plain">
            <Icon name="user" size={32} />
            <strong>Open a business account</strong>
            <span>See your own prices and order online</span>
          </Link>
        )}
      </section>

      <section className="mk-circles">
        <h2>Shop by category</h2>
        <div className="mk-circle-row">
          {categories.map((c) => (
            <Link key={c.id} href={`/catalog?category=${c.slug}`} className="mk-circle">
              <span style={photoBg(categoryPhoto(c.name), 300, '#e4e9e2')} />
              {c.name}
            </Link>
          ))}
        </div>
      </section>

      {offers.length > 0 && (
        <section id="offers" className="mk-shelf">
          <div className="section-head">
            <h2><span className="mk-flag">Offer</span> Special offers</h2>
            <Link href="/catalog?badge=offer" className="more">See all →</Link>
          </div>
          <div className="mk-shelf-row">{offers.map(card)}</div>
        </section>
      )}
      {fresh.length > 0 && (
        <section className="mk-shelf">
          <div className="section-head">
            <h2>New arrivals</h2>
            <Link href="/catalog?badge=new" className="more">See all →</Link>
          </div>
          <div className="mk-shelf-row">{fresh.map(card)}</div>
        </section>
      )}

      <section id="about" className="mk-about">
        <div className="mk-about-photo" style={photoBg('truck', 1200, '#d8dfd6')} aria-hidden />
        <div>
          <h2>You cook. We deliver.</h2>
          <p>
            Fortimer is one of the leading frozen food wholesalers in Estonia, supplying restaurants,
            hotels, cafés and foodservice businesses in Estonia and Latvia. We help you put together
            the right range for your kitchen and agree terms that fit your business.
          </p>
        </div>
      </section>

      {!customer && (
        <section id="join" className="mk-join">
          <div className="panel">
            <h2>Open a business account</h2>
            <p className="muted">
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
