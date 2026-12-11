import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Category, Document } from '@/payload-types'
import { AddToCart, FavouriteButton, PriceTag, ProductPhoto } from '@/components/ProductCard'
import { getCustomer, getPayloadClient } from '@/lib/payload'
import { getClientPrices, getFavourites, getStockAlerts } from '@/lib/pricing'

export const dynamic = 'force-dynamic'

type Params = Promise<{ slug: string }>

async function getProduct(slug: string) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'products',
    where: { slug: { equals: slug }, published: { equals: true } },
    limit: 1,
    depth: 1,
  })
  return docs[0]
}

export async function generateMetadata({ params }: { params: Params }) {
  const product = await getProduct((await params).slug)
  return { title: product?.name ?? 'Product' }
}

export default async function ProductPage({ params }: { params: Params }) {
  const product = await getProduct((await params).slug)
  if (!product) notFound()
  const customer = await getCustomer()
  const [prices, favourites, alerts] = await Promise.all([
    getClientPrices(customer, [product.id]),
    getFavourites(customer, [product.id]),
    getStockAlerts(customer, [product.id]),
  ])
  const favourite = favourites.get(product.id)
  const category = typeof product.category === 'object' ? (product.category as Category) : null
  const spec = typeof product.specSheet === 'object' ? (product.specSheet as Document | null) : null

  return (
    <section>
      <p className="muted">
        <Link href="/catalog">Catalogue</Link>
        {category && (
          <>
            {' / '}
            <Link href={`/catalog?category=${category.slug}`}>{category.name}</Link>
          </>
        )}
      </p>
      <div className="product-detail">
        <ProductPhoto product={product} size="large" />
        <div className="stack">
          <span className="muted">Code {product.sku}</span>
          <h1 style={{ margin: 0 }}>{product.name}</h1>
          {product.packSize && <div>Pack: {product.packSize}</div>}
          {product.description && <p style={{ lineHeight: 1.6 }}>{product.description}</p>}
          <PriceTag
            product={product}
            price={prices.get(product.id)}
            loggedIn={!!customer}
            favourite={favourite}
          />
          {!customer && (
            <p className="notice">
              <Link href={`/login?next=/products/${product.slug}`}>
                <u>Log in</u>
              </Link>{' '}
              to see your price.
            </p>
          )}
          <div className="actions">
            <AddToCart
              product={product}
              alertActive={alerts.has(product.id)}
              back={`/products/${product.slug}`}
            />
            <FavouriteButton product={product} isFavourite={!!favourite} back={`/products/${product.slug}`} />
            <span className="muted">{favourite ? 'In your favourites' : 'Add to favourites'}</span>
          </div>
          {spec?.url && (
            <a className="btn secondary" href={spec.url} target="_blank" rel="noreferrer">
              Specification ↓
            </a>
          )}
        </div>
      </div>
    </section>
  )
}
