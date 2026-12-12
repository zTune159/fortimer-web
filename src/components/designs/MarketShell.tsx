import Link from 'next/link'
import { Icon } from '@/components/Icon'
import { categoryPhoto, photoBg } from '@/lib/images'
import { Logo } from './Logo'
import type { ShellProps } from './types'

/** Wholesale market: search-first webshop shell with a category bar and mega menu. */
export function MarketShell({ customer, count, categories, children }: ShellProps) {
  return (
    <>
      <div className="mk-utility">
        <span><Icon name="truck" size={16} /> Delivery across Estonia and Latvia</span>
        <span className="mk-hide-phone">Wholesale prices excl. VAT · Individual pricing for clients</span>
        {!customer && <Link href="/#join">Open a business account →</Link>}
      </div>
      <header className="mk-header site-header">
        <Logo />
        <details className="mk-cats">
          <summary>
            <Icon name="menu" />
            <span>All products</span>
          </summary>
          <div className="mk-mega">
            {categories.map((c) => (
              <Link key={c.id} href={`/catalog?category=${c.slug}`} className="mk-mega-item">
                <span className="mk-mega-photo" style={photoBg(categoryPhoto(c.name), 300, '#e9ede6')} />
                <span>{c.name}</span>
              </Link>
            ))}
            <Link href="/catalog?badge=offer" className="mk-mega-item mk-mega-offer">
              <span className="mk-mega-photo"><Icon name="tag" size={28} /></span>
              <span>Special offers</span>
            </Link>
          </div>
        </details>
        <form action="/catalog" className="mk-search" role="search">
          <input name="q" placeholder="Search by product name or code" aria-label="Search products" />
          <button type="submit" aria-label="Search">
            <Icon name="search" />
          </button>
        </form>
        <div className="header-actions">
          {customer && (
            <Link href="/favourites" className="icon-btn" aria-label="Favourites" title="Favourites">
              <Icon name="heart" />
              <span className="label">Favourites</span>
            </Link>
          )}
          <Link
            href={customer ? '/account' : '/login'}
            className="icon-btn account-btn"
            aria-label={customer ? `My account, ${customer.company}` : 'Log in'}
            title={customer ? customer.company : 'Log in'}
          >
            <Icon name="user" />
            <span className="label">
              <small>{customer ? 'My account' : 'Hello, log in'}</small>
              {customer ? customer.company : 'Account'}
            </span>
          </Link>
          <Link href="/cart" className="icon-btn cart-btn" aria-label={`Cart, ${count} products`}>
            <Icon name="cart" />
            <span className="count">{count}</span>
            <span className="label">Cart</span>
          </Link>
        </div>
      </header>
      <nav className="mk-catbar" aria-label="Categories">
        <Link href="/catalog?badge=offer" className="mk-offer-link">Special offers</Link>
        <Link href="/catalog?badge=new">New</Link>
        {categories.map((c) => (
          <Link key={c.id} href={`/catalog?category=${c.slug}`}>
            {c.name}
          </Link>
        ))}
      </nav>
      <main>{children}</main>
      <footer id="contacts" className="mk-footer site-footer">
        <div className="mk-benefits">
          <div><Icon name="truck" size={28} /><strong>Delivery</strong><span>Estonia and Latvia</span></div>
          <div><Icon name="tag" size={28} /><strong>Your own prices</strong><span>Agreed for your business</span></div>
          <div><Icon name="repeat" size={28} /><strong>Reorder in one tap</strong><span>From your order history</span></div>
          <div><Icon name="receipt" size={28} /><strong>Invoices online</strong><span>PDFs and statements</span></div>
        </div>
        <div className="footer-inner">
          <div className="footer-brand">
            <Logo href={null} />
            <p>Wholesale fish, seafood, meat and ingredients for HoReCa.</p>
          </div>
          <div>
            <h4>Shop</h4>
            <p><Link href="/catalog">All products</Link></p>
            <p><Link href="/catalog?badge=offer">Special offers</Link></p>
            <p><Link href="/catalog?badge=new">New arrivals</Link></p>
          </div>
          <div>
            <h4>Account</h4>
            <p><Link href={customer ? '/account' : '/login'}>My account</Link></p>
            <p><Link href="/invoices">Invoices</Link></p>
            <p><Link href="/#join">Open a business account</Link></p>
          </div>
          <div>
            <h4>Fortimer OÜ</h4>
            <p>Järve 54, 11314 Tallinn, Estonia</p>
            <p><a href="https://www.facebook.com/Fortimer-O%C3%9C-1169425356445048/">Facebook</a></p>
          </div>
        </div>
        <div className="footer-bottom">© {new Date().getFullYear()} Fortimer · Food for professionals</div>
      </footer>
    </>
  )
}
