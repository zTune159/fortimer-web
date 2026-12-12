import Link from 'next/link'
import { ApplyForm } from '@/components/Forms'
import { ProductCard } from '@/components/ProductCard'
import { categoryPhoto, photoBg, type PhotoKey } from '@/lib/images'
import type { HomeProps } from './types'

const STRIP: PhotoKey[] = ['salmonBoard', 'shrimpIce', 'steaks', 'sushi']

/** Provenance home: photo-led storytelling, big category tiles, then the range and how to join. */
export function StoryHome({ customer, categories, featured, prices, favourites, alerts }: HomeProps) {
  const find = (re: RegExp) => categories.find((c) => re.test(c.name.toLowerCase()))
  const fish = find(/chilled fish/) ?? find(/fish/)
  const meat = find(/beef/) ?? find(/pork|meat/)

  return (
    <>
      <section className="story-hero" style={photoBg('fishMarket', 2000, '#14272b')}>
        <div className="story-hero-inner">
          <span className="eyebrow">Fish · Seafood · Meat · For professional kitchens</span>
          <h1>
            From the cold chain
            <br />
            <em>to your pass.</em>
          </h1>
          <p>Fortimer supplies restaurants, hotels and caterers across Estonia and Latvia.</p>
          <div className="hero-actions">
            <Link href="/catalog" className="btn btn-lg">Explore the range</Link>
            {!customer && <Link href="/#join" className="btn btn-lg ghost">Become a customer</Link>}
          </div>
        </div>
      </section>
      <div className="story-strip" aria-hidden>
        {STRIP.map((k) => (
          <span key={k} style={photoBg(k, 700, '#c9d3cf')} />
        ))}
      </div>

      <section className="story-intro">
        <p className="story-quote">
          We work with professional kitchens every day, so we know what a menu depends on: the right
          cut, the right size, and delivery you can plan around.
        </p>
      </section>

      <section className="story-worlds">
        <Link href={fish ? `/catalog?category=${fish.slug}` : '/catalog'} className="world" style={photoBg('salmon', 1400, '#1e3b40')}>
          <span className="eyebrow">The sea</span>
          <strong>Fish &amp; seafood</strong>
          <span>Chilled and frozen fish, shrimp, squid and sushi ingredients →</span>
        </Link>
        <Link href={meat ? `/catalog?category=${meat.slug}` : '/catalog'} className="world" style={photoBg('meatBoard', 1400, '#3b2420')}>
          <span className="eyebrow">The land</span>
          <strong>Meat &amp; poultry</strong>
          <span>Beef, pork, lamb and chicken, in the cuts your kitchen uses →</span>
        </Link>
      </section>

      <section className="story-cats">
        <div className="section-head">
          <h2>The range</h2>
          <Link href="/catalog" className="more">See every product →</Link>
        </div>
        <div className="story-cat-grid">
          {categories.map((c) => (
            <Link key={c.id} href={`/catalog?category=${c.slug}`} className="story-cat">
              <span className="story-cat-photo" style={photoBg(categoryPhoto(c.name), 600, '#cfd8d4')} />
              <span className="story-cat-name">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {featured.length > 0 && (
        <section id="offers" className="story-featured">
          <div className="section-head">
            <div>
              <span className="eyebrow">This week</span>
              <h2>New arrivals &amp; special offers</h2>
            </div>
            <Link href="/catalog?badge=offer" className="more">All offers →</Link>
          </div>
          <div className="grid">
            {featured.slice(0, 6).map((p) => (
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

      <section id="about" className="story-about">
        <div className="story-about-photo" style={photoBg('chef', 1400, '#24302f')} aria-hidden />
        <div className="story-about-text">
          <span className="eyebrow">Your B2B partner</span>
          <h2>You cook. We deliver.</h2>
          <p>
            Fortimer is one of the leading frozen food wholesalers in Estonia, supplying restaurants,
            hotels, cafés and foodservice businesses in Estonia and Latvia. We help you put together
            the right range for your kitchen and agree terms that fit your business.
          </p>
          <ol className="story-steps">
            <li><strong>Apply</strong> Tell us about your kitchen.</li>
            <li><strong>Agree terms</strong> We set up your account with your own prices.</li>
            <li><strong>Order</strong> Send orders online; we confirm each one.</li>
          </ol>
        </div>
      </section>

      {!customer && (
        <section id="join" className="story-join">
          <div>
            <span className="eyebrow">Work with us</span>
            <h2>Become a customer</h2>
            <p className="lead">
              Tell us about your business. We&apos;ll get back to you with our range, prices and
              samples, and set up your customer account with your own prices.
            </p>
          </div>
          <div className="panel">
            <ApplyForm />
          </div>
        </section>
      )}
    </>
  )
}
