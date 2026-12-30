import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { Logo, SiteHeader } from '@/components/SiteHeader'
import { cartCount, readCart } from '@/lib/cart'
import { getCustomer } from '@/lib/payload'
import '@fontsource-variable/sofia-sans'
import '@fontsource-variable/sofia-sans-extra-condensed'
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
        <SiteHeader company={customer?.company} count={count} />
        <main>{children}</main>
        <footer id="contacts" className="site-footer">
          <Logo />
          <address>
            Fortimer OÜ
            <br />
            Järve 54, 11314 Tallinn, Estonia
          </address>
          <nav aria-label="Footer">
            <Link href="/catalog">Catalogue</Link>
            <Link href="/#join">Become a customer</Link>
            <Link href={customer ? '/account' : '/login'}>{customer ? 'My account' : 'Log in'}</Link>
            <a href="https://www.facebook.com/Fortimer-O%C3%9C-1169425356445048/">Facebook</a>
          </nav>
          <small>© {new Date().getFullYear()} Fortimer OÜ</small>
        </footer>
      </body>
    </html>
  )
}
