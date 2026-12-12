import Link from 'next/link'
import { Icon } from '@/components/Icon'
import { Logo } from './Logo'
import type { ShellProps } from './types'

/** Provenance: editorial shell with a centred logo, full-screen menu and a big closing footer. */
export function StoryShell({ customer, count, categories, children }: ShellProps) {
  return (
    <>
      <header className="story-header site-header">
        <details className="story-menu">
          <summary aria-label="Menu">
            <Icon name="menu" size={24} />
            <span className="label">Menu</span>
          </summary>
          <div className="story-menu-panel">
            <div className="story-menu-cols">
              <nav aria-label="Main">
                <Link href="/catalog">Our products</Link>
                <Link href="/catalog?badge=offer">This week&apos;s offers</Link>
                <Link href="/catalog?badge=new">New arrivals</Link>
                <Link href="/#about">Our story</Link>
                <Link href="/#join">Become a customer</Link>
                <Link href="/#contacts">Contact</Link>
              </nav>
              <nav aria-label="Categories" className="story-menu-cats">
                {categories.map((c) => (
                  <Link key={c.id} href={`/catalog?category=${c.slug}`}>
                    {c.name}
                  </Link>
                ))}
              </nav>
            </div>
          </div>
        </details>
        <nav className="story-nav" aria-label="Sections">
          <Link href="/catalog">Products</Link>
          <Link href="/catalog?badge=offer">Offers</Link>
          <Link href="/#about">Our story</Link>
        </nav>
        <Logo />
        <div className="header-actions">
          {customer && (
            <Link href="/favourites" className="icon-btn" aria-label="Favourites" title="Favourites">
              <Icon name="heart" />
            </Link>
          )}
          <Link
            href={customer ? '/account' : '/login'}
            className="icon-btn account-btn"
            aria-label={customer ? `My account, ${customer.company}` : 'Log in'}
            title={customer ? customer.company : 'Log in'}
          >
            <Icon name="user" />
            <span className="label">{customer ? 'My account' : 'Client login'}</span>
          </Link>
          <Link href="/cart" className="icon-btn cart-btn" aria-label={`Cart, ${count} products`}>
            <Icon name="cart" />
            {count > 0 && <span className="count">{count}</span>}
          </Link>
        </div>
      </header>
      <main>{children}</main>
      <footer id="contacts" className="story-footer site-footer">
        <div className="story-footer-cta">
          <h2>Cook with us.</h2>
          <p>Restaurants, hotels and caterers across Estonia and Latvia order from Fortimer.</p>
          {!customer && (
            <Link href="/#join" className="btn btn-lg">
              Become a customer
            </Link>
          )}
        </div>
        <div className="story-footer-cols">
          <div>
            <Logo href={null} />
          </div>
          <div>
            <h4>Products</h4>
            {categories.slice(0, 8).map((c) => (
              <p key={c.id}>
                <Link href={`/catalog?category=${c.slug}`}>{c.name}</Link>
              </p>
            ))}
          </div>
          <div>
            <h4>Clients</h4>
            <p><Link href={customer ? '/account' : '/login'}>Client login</Link></p>
            <p><Link href="/#join">Become a customer</Link></p>
            <p><a href="https://www.facebook.com/Fortimer-O%C3%9C-1169425356445048/">Facebook</a></p>
          </div>
          <div>
            <h4>Visit</h4>
            <p>Fortimer OÜ<br />Järve 54, 11314 Tallinn<br />Estonia</p>
          </div>
        </div>
        <div className="footer-bottom">© {new Date().getFullYear()} Fortimer · Food for professionals</div>
      </footer>
    </>
  )
}
