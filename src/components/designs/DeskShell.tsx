import Link from 'next/link'
import { Icon } from '@/components/Icon'
import { productEmoji } from '@/lib/emoji'
import { Logo } from './Logo'
import type { ShellProps } from './types'

/** Order desk: app-style shell with a sidebar on desktop and a bottom tab bar on phones. */
export function DeskShell({ customer, count, categories, children }: ShellProps) {
  return (
    <div className="desk-app">
      <aside className="desk-side">
        <Logo />
        <nav className="side-nav" aria-label="Main">
          <Link href="/"><Icon name="home" /> {customer ? 'Dashboard' : 'Home'}</Link>
          <Link href="/catalog"><Icon name="grid" /> Catalogue</Link>
          <Link href="/catalog?badge=offer"><Icon name="tag" /> Offers</Link>
          {customer && <Link href="/favourites"><Icon name="heart" /> Favourites</Link>}
          {customer && <Link href="/account"><Icon name="repeat" /> Orders</Link>}
          {customer && <Link href="/invoices"><Icon name="receipt" /> Invoices</Link>}
        </nav>
        <div className="side-label">Categories</div>
        <nav className="side-cats" aria-label="Categories">
          {categories.map((c) => (
            <Link key={c.id} href={`/catalog?category=${c.slug}`}>
              <span aria-hidden>{productEmoji(c.name)}</span> {c.name}
            </Link>
          ))}
        </nav>
        <div className="side-help">
          <strong>Fortimer OÜ</strong>
          <span>Järve 54, 11314 Tallinn</span>
          <span>Questions? Ask your sales manager.</span>
        </div>
      </aside>

      <div className="desk-main">
        <header className="desk-top site-header">
          <span className="desk-logo-phone"><Logo /></span>
          <form action="/catalog" className="desk-search" role="search">
            <Icon name="search" />
            <input name="q" placeholder="Search products or codes…" aria-label="Search products" />
          </form>
          <div className="header-actions">
            <Link
              href={customer ? '/account' : '/login'}
              className="icon-btn account-btn"
              aria-label={customer ? `My account, ${customer.company}` : 'Log in'}
              title={customer ? customer.company : 'Log in'}
            >
              <Icon name="user" />
              <span className="label">{customer ? customer.company : 'Log in'}</span>
            </Link>
            <Link href="/cart" className="icon-btn cart-btn" aria-label={`Cart, ${count} products`}>
              <Icon name="cart" />
              <span className="label">Order</span>
              <span className="count">{count}</span>
            </Link>
          </div>
        </header>
        <main>{children}</main>
        <footer id="contacts" className="desk-foot site-footer">
          <span>© {new Date().getFullYear()} Fortimer OÜ · Järve 54, 11314 Tallinn, Estonia</span>
          <span>
            <Link href="/#about">About</Link> · <Link href="/#join">Become a customer</Link> ·{' '}
            <a href="https://www.facebook.com/Fortimer-O%C3%9C-1169425356445048/">Facebook</a>
          </span>
        </footer>
      </div>

      <nav className="tabbar no-print" aria-label="Quick">
        <Link href="/"><Icon name="home" /><span>Home</span></Link>
        <Link href="/catalog"><Icon name="grid" /><span>Catalogue</span></Link>
        <Link href={customer ? '/favourites' : '/catalog?badge=offer'}>
          <Icon name={customer ? 'heart' : 'tag'} />
          <span>{customer ? 'Favourites' : 'Offers'}</span>
        </Link>
        <Link href="/cart" className="tab-cart">
          <Icon name="cart" />
          {count > 0 && <b>{count}</b>}
          <span>Order</span>
        </Link>
        <Link href={customer ? '/account' : '/login'}><Icon name="user" /><span>Account</span></Link>
      </nav>
    </div>
  )
}
