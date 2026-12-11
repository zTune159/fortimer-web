import Link from 'next/link'
import type { Category, Media, Product } from '@/payload-types'
import { addToCartAction } from '@/app/(frontend)/actions'
import { formatMoney } from '@/lib/pricing'
import { productEmoji } from '@/lib/emoji'

export const BADGE_LABEL: Record<string, string> = { new: 'New', offer: 'Special offer' }
export const UNIT_LABEL: Record<string, string> = { pack: 'pack', kg: 'kg', box: 'box', pcs: 'pc' }

export function ProductPhoto({ product, size }: { product: Product; size?: 'large' }) {
  const image = typeof product.image === 'object' ? (product.image as Media | null) : null
  const category = typeof product.category === 'object' ? (product.category as Category) : null
  return (
    <div className="photo">
      {productEmoji(category?.name, product.name)}
      {image?.url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={size === 'large' ? image.url : (image.sizes?.card?.url ?? image.url)}
          alt={image.alt || product.name}
          loading="lazy"
        />
      )}
      {product.badge && <span className="badge">{BADGE_LABEL[product.badge]}</span>}
      {product.available === false && <span className="badge out">Out of stock</span>}
    </div>
  )
}

export function PriceTag({
  product,
  price,
  loggedIn,
}: {
  product: Product
  price: number | undefined
  loggedIn: boolean
}) {
  if (!loggedIn) return <div className="price">Price on request</div>
  if (price === undefined) return <div className="price">Price on request</div>
  return (
    <div className="price">
      {formatMoney(price)} <small>/ {UNIT_LABEL[product.unit ?? 'pack']} excl. VAT</small>
    </div>
  )
}

export function AddToCart({ product }: { product: Product }) {
  if (product.available === false) {
    return (
      <button type="button" disabled>
        Out of stock
      </button>
    )
  }
  return (
    <form action={addToCartAction} className="actions">
      <input type="hidden" name="productId" value={product.id} />
      <input
        type="number"
        name="quantity"
        min={1}
        max={9999}
        defaultValue={1}
        aria-label={`Quantity of ${product.name}`}
      />
      <button type="submit">Add to cart</button>
    </form>
  )
}

export function ProductCard({
  product,
  price,
  loggedIn,
}: {
  product: Product
  price: number | undefined
  loggedIn: boolean
}) {
  const category = typeof product.category === 'object' ? (product.category as Category) : null
  return (
    <article className="card">
      <Link href={`/products/${product.slug}`}>
        <ProductPhoto product={product} />
      </Link>
      <div className="body">
        <span className="muted">
          {product.sku}
          {category ? ` · ${category.name}` : ''}
        </span>
        <h3>
          <Link href={`/products/${product.slug}`}>{product.name}</Link>
        </h3>
        {product.packSize && <span>{product.packSize}</span>}
        <PriceTag product={product} price={price} loggedIn={loggedIn} />
        <AddToCart product={product} />
      </div>
    </article>
  )
}
