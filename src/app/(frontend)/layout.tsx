import type { Metadata, Viewport } from 'next'
import { Fraunces, IBM_Plex_Mono, IBM_Plex_Sans, Inter } from 'next/font/google'
import Link from 'next/link'
import React from 'react'
import { Icon } from '@/components/Icon'
import { cartCount, readCart } from '@/lib/cart'
import { DESIGNS, getDesign } from '@/lib/design'
import { getCustomer } from '@/lib/payload'
import './styles.css'

const inter = Inter({ subsets: ['latin', 'latin-ext'], variable: '--font-inter', display: 'swap' })
const fraunces = Fraunces({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-fraunces',
  display: 'swap',
  preload: false,
})
const plexSans = IBM_Plex_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plex',
  display: 'swap',
  preload: false,
})
const plexMono = IBM_Plex_Mono({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500'],
  variable: '--font-plex-mono',
  display: 'swap',
  preload: false,
})

export const metadata: Metadata = {
  title: { default: 'Fortimer · Food for professionals', template: '%s · Fortimer' },
  description:
    'Fortimer supplies fish, seafood, meat and ingredients to restaurants, hotels and foodservice businesses in Estonia and Latvia.',
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1 }

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [customer, cart, design] = await Promise.all([getCustomer(), readCart(), getDesign()])
  const count = cartCount(cart)
  const fonts = [inter, fraunces, plexSans, plexMono].map((f) => f.variable).join(' ')
  return (
    <html lang="en" data-design={design} className={fonts}>
      <body>
        <header className="site-header">
          <div className="header-inner">
            <Link href="/" className="logo" aria-label="Fortimer home">
              <span className="logo-mark">FORTIMER</span>
              <small>FOOD FOR PROFESSIONALS</small>
            </Link>
            <nav className="main-nav" aria-label="Main">
              <Link href="/catalog">Catalogue</Link>
              <Link href="/catalog?badge=offer">Offers</Link>
              <Link href="/catalog?badge=new">New</Link>
              <Link href="/#about">About</Link>
              <Link href="/#contacts">Contacts</Link>
            </nav>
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
                <span className="label">{customer ? customer.company : 'Log in'}</span>
              </Link>
              <Link href="/cart" className="icon-btn cart-btn" aria-label={`Cart, ${count} products`}>
                <Icon name="cart" />
                <span className="label">Cart</span>
                {count > 0 && <span className="count">{count}</span>}
              </Link>
            </div>
          </div>
        </header>
        <main>{children}</main>
        <footer id="contacts" className="site-footer">
          <div className="footer-inner">
            <div className="footer-brand">
              <div className="logo">
                <span className="logo-mark">FORTIMER</span>
                <small>FOOD FOR PROFESSIONALS</small>
              </div>
              <p>
                Fish, seafood, meat and ingredients for restaurants, hotels and foodservice in
                Estonia and Latvia.
              </p>
            </div>
            <div>
              <h4>Shop</h4>
              <p><Link href="/catalog">Product catalogue</Link></p>
              <p><Link href="/catalog?badge=offer">Special offers</Link></p>
              <p><Link href="/catalog?badge=new">New arrivals</Link></p>
            </div>
            <div>
              <h4>Customers</h4>
              <p><Link href={customer ? '/account' : '/login'}>Customer account</Link></p>
              <p><Link href="/#join">Become a customer</Link></p>
              <p>
                <a href="https://www.facebook.com/Fortimer-O%C3%9C-1169425356445048/">Facebook</a>
              </p>
            </div>
            <div>
              <h4>Fortimer OÜ</h4>
              <p>Järve 54, 11314 Tallinn, Estonia</p>
            </div>
          </div>
          <div className="footer-bottom">© {new Date().getFullYear()} Fortimer · Food for professionals</div>
        </footer>
        <div className="design-switch no-print" aria-label="Preview design">
          <span>Design</span>
          {Object.entries(DESIGNS).map(([key, d]) => (
            <a key={key} href={`/design?d=${key}`} className={key === design ? 'on' : ''} title={d.note}>
              {d.name}
            </a>
          ))}
        </div>
      </body>
    </html>
  )
}
