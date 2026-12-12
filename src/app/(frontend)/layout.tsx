import type { Metadata, Viewport } from 'next'
import { Figtree, Fraunces, IBM_Plex_Mono, Inter } from 'next/font/google'
import React from 'react'
import { DeskShell } from '@/components/designs/DeskShell'
import { MarketShell } from '@/components/designs/MarketShell'
import { StoryShell } from '@/components/designs/StoryShell'
import { cartCount, readCart } from '@/lib/cart'
import { DESIGNS, getDesign } from '@/lib/design'
import { getCustomer, getPayloadClient } from '@/lib/payload'
import './styles.css'

const inter = Inter({ subsets: ['latin', 'latin-ext'], variable: '--font-inter', display: 'swap' })
const fraunces = Fraunces({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-fraunces',
  display: 'swap',
  preload: false,
})
const figtree = Figtree({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-figtree',
  display: 'swap',
  preload: false,
})
const plexMono = IBM_Plex_Mono({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
  preload: false,
})

export const metadata: Metadata = {
  title: { default: 'Fortimer · Food for professionals', template: '%s · Fortimer' },
  description:
    'Fortimer supplies fish, seafood, meat and ingredients to restaurants, hotels and foodservice businesses in Estonia and Latvia.',
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1 }

const SHELLS = { desk: DeskShell, story: StoryShell, market: MarketShell }

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const payload = await getPayloadClient()
  const [customer, cart, design, { docs: categories }] = await Promise.all([
    getCustomer(),
    readCart(),
    getDesign(),
    payload.find({ collection: 'categories', limit: 50, depth: 0, sort: 'sortOrder' }),
  ])
  const Shell = SHELLS[design]
  const fonts = [inter, fraunces, figtree, plexMono].map((f) => f.variable).join(' ')
  return (
    <html lang="en" data-design={design} className={fonts}>
      <body>
        <Shell customer={customer} count={cartCount(cart)} categories={categories}>
          {children}
        </Shell>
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
