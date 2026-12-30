import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { cartCount, readCart } from '@/lib/cart'
import { getCustomer } from '@/lib/payload'
import '@designcodeio/threeui/style.css'
import './styles.css'

export const metadata: Metadata = {
  title: { default: 'Fortimer · Food for professionals', template: '%s · Fortimer' },
  description:
    'Fortimer supplies fish, seafood, meat and ingredients to restaurants, hotels and foodservice businesses in Estonia and Latvia.',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [customer, cart] = await Promise.all([getCustomer(), readCart()])
  const count = cartCount(cart)
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <Link href="/" className="logo">
            FORTIMER<small>FOOD FOR PROFESSIONALS</small>
          </Link>
          <nav>
            <Link href="/catalog">Product catalogue</Link>
            <Link href="/catalog?badge=offer">Offers</Link>
            <Link href="/#about">About us</Link>
            <Link href="/#contacts">Contacts</Link>
          </nav>
          <div className="header-actions">
            {customer && (
              <Link href="/favourites" className="btn secondary" aria-label="Favourites">
                ♥ Favourites
              </Link>
            )}
            <Link href={customer ? '/account' : '/login'} className="btn secondary">
              {customer ? `● ${customer.company}` : 'Customer account'}
            </Link>
            <Link href="/cart" className="btn" aria-label={`Cart, ${count} products`}>
              🛒 {count}
            </Link>
          </div>
        </header>
        <main>{children}</main>
        <footer id="contacts" className="site-footer">
          <div>
            <strong>FORTIMER OÜ</strong>
            <p>Järve 54, 11314 Tallinn, Estonia</p>
          </div>
          <div>
            <p>
              <Link href="/#join">Become a customer</Link>
            </p>
            <p>
              <a href="https://www.facebook.com/Fortimer-O%C3%9C-1169425356445048/">Facebook</a>
            </p>
          </div>
          <div className="muted-light">© {new Date().getFullYear()} Fortimer · Food for professionals</div>
        </footer>
      </body>
    </html>
  )
}
