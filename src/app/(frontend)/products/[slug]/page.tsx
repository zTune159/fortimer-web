import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Category, Document } from '@/payload-types'
import { AddToCart, FavouriteButton, PriceTag, ProductPhoto } from '@/components/ProductCard'
import { categoryTone } from '@/lib/drawings'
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

  const tone = categoryTone(category?.name)
  const { docs: related } = category
    ? await (await getPayloadClient()).find({
        collection: 'products',
        where: { category: { equals: category.id }, published: { equals: true }, id: { not_equals: product.id } },
        limit: 6,
        depth: 1,
        sort: 'name',
      })
    : { docs: [] }

  return (
    <>
      <section className={`product-page tone-${tone}`}>
        <ProductPhoto product={product} size="large" />
        <div className="product-facts">
          <p className="crumbs">
            <Link href="/catalog">Catalogue</Link>
            {category && <Link href={`/catalog?category=${category.slug}`}>{category.name}</Link>}
          </p>
          <h1>{product.name}</h1>
          <dl className="facts">
            {product.packSize && (
              <div>
                <dt>Pack</dt>
                <dd>{product.packSize}</dd>
              </div>
            )}
            <div>
              <dt>Code</dt>
              <dd>{product.sku}</dd>
            </div>
            <div>
              <dt>Stock</dt>
              <dd>{product.available === false ? 'Out of stock' : 'In stock'}</dd>
            </div>
          </dl>
          {product.description && <p>{product.description}</p>}
          <PriceTag product={product} price={prices.get(product.id)} loggedIn={!!customer} favourite={favourite} />
          <AddToCart product={product} alertActive={alerts.has(product.id)} back={`/products/${product.slug}`} />
          {!customer && (
            <p>
              <Link href={`/login?next=/products/${product.slug}`}>Log in</Link> to see your price.
            </p>
          )}
          <div className="actions product-extra">
            <FavouriteButton product={product} isFavourite={!!favourite} back={`/products/${product.slug}`} />
            <span>{favourite ? 'In your favourites' : 'Add to favourites'}</span>
            {spec?.url && (
              <a href={spec.url} target="_blank" rel="noreferrer">
                Specification (PDF)
              </a>
            )}
          </div>
        </div>
      </section>
      {related.length > 0 && category && (
        <section>
          <h2>More {category.name.toLowerCase()}</h2>
          <ul className="mini-list">
            {related.map((p) => (
              <li key={p.id}>
                <Link href={`/products/${p.slug}`}>
                  <ProductPhoto product={p} plain />
                  <strong>{p.name}</strong>
                  <span className="muted">{p.packSize}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
