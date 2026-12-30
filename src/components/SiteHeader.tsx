'use client'

import Link from 'next/link'
import { Icon } from '@/components/Icon'

export function Logo() {
  return (
    <span className="logo">
      Fortimer<small>Food for professionals</small>
    </span>
  )
}

export function SiteHeader({ company, count }: { company?: string; count: number }) {
  const links = (
    <>
      <Link href="/catalog">Catalogue</Link>
      <Link href="/catalog?badge=offer">Offers</Link>
      {company ? (
        <>
          <Link href="/favourites">Favourites</Link>
          <Link href="/invoices">Invoices</Link>
        </>
      ) : (
        <>
          <Link href="/#about">About us</Link>
          <Link href="/#join">Become a customer</Link>
        </>
      )}
    </>
  )
  return (
    <header className="site-header">
      <Link href="/" aria-label="Fortimer, home">
        <Logo />
      </Link>
      <nav className="wide-nav" aria-label="Main">
        {links}
      </nav>
      <div className="header-actions">
        <Link href="/catalog#search" className="header-icon" aria-label="Search the catalogue">
          <Icon name="search" size={24} />
        </Link>
        <Link
          href={company ? '/account' : '/login'}
          className="header-account"
          aria-label={company ? `My account, ${company}` : 'Log in'}
        >
          <Icon name="user" size={24} />
          <span>{company ?? 'Log in'}</span>
        </Link>
        <Link href="/cart" className="btn header-cart" aria-label={`Cart, ${count} products`}>
          Order <b>{count}</b>
        </Link>
        <details className="small-nav">
          <summary aria-label="Menu">
            <Icon name="menu" size={26} />
          </summary>
          <nav
            aria-label="Main, small screens"
            onClick={(e) => {
              // Links change the page without a reload, so the menu has to be closed here.
              if ((e.target as HTMLElement).closest('a'))
                e.currentTarget.closest('details')?.removeAttribute('open')
            }}
          >
            {links}
          </nav>
        </details>
      </div>
    </header>
  )
}
