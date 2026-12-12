import type { Category, Customer, Favourite, Product } from '@/payload-types'

export type ShellProps = {
  customer: Customer | null
  count: number
  categories: Category[]
  children: React.ReactNode
}

export type HomeProps = {
  customer: Customer | null
  categories: Category[]
  featured: Product[]
  prices: Map<number, number>
  favourites: Map<number, Favourite>
  alerts: Set<number>
}

export type CatalogueProps = HomeProps & {
  products: Product[]
  title: string
  q: string
  category: string
  badge: string
  page: number
  totalPages: number
  totalDocs: number
  href: (params: Record<string, string>) => string
}
