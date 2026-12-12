import Link from 'next/link'
import type { Category, Favourite, Media, Product } from '@/payload-types'
import {
  addToCartAction,
  toggleFavouriteAction,
  toggleStockAlertAction,
} from '@/app/(frontend)/actions'
import { formatMoney, isOfferActive } from '@/lib/pricing'
import { productEmoji } from '@/lib/emoji'
import { categoryPhoto, photoBg } from '@/lib/images'

export const BADGE_LABEL: Record<string, string> = { new: 'New', offer: 'Special offer' }
export const UNIT_LABEL: Record<string, string> = { pack: 'pack', kg: 'kg', box: 'box', pcs: 'pc' }

export function ProductPhoto({ product, size }: { product: Product; size?: 'large' }) {
  const image = typeof product.image === 'object' ? (product.image as Media | null) : null
  const category = typeof product.category === 'object' ? (product.category as Category) : null
  return (
    <div className="photo">
      <span className="photo-emoji" aria-hidden>{productEmoji(category?.name, product.name)}</span>
      {!image?.url && (
        <span className="stock" style={photoBg(categoryPhoto(category?.name, product.name), 700, 'transparent')} aria-hidden />
      )}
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
  favourite,
}: {
  product: Product
  price: number | undefined
  loggedIn: boolean
  favourite?: Favourite
}) {
  if (!loggedIn || price === undefined) return <div className="price">Price on request</div>
  const offer = isOfferActive(favourite)
  return (
    <div className="stack price-block">
      <div className="price">
        {offer && <span className="offer-tag">Your offer</span>}
        {formatMoney(price)} <small>/ {UNIT_LABEL[product.unit ?? 'pack']} excl. VAT</small>
      </div>
      {offer && (favourite?.offerNote || favourite?.offerValidUntil) && (
        <div className="muted">
          {favourite?.offerNote}
          {favourite?.offerValidUntil &&
            ` Valid until ${new Date(favourite.offerValidUntil).toLocaleDateString('en-GB', { timeZone: 'Europe/Tallinn' })}.`}
        </div>
      )}
    </div>
  )
}

export function FavouriteButton({
  product,
  isFavourite,
  back,
}: {
  product: Product
  isFavourite: boolean
  back: string
}) {
  return (
    <form action={toggleFavouriteAction} className="fav-form">
      <input type="hidden" name="productId" value={product.id} />
      <input type="hidden" name="back" value={back} />
      <button
        type="submit"
        className={`fav ${isFavourite ? 'on' : ''}`}
        aria-pressed={isFavourite}
        aria-label={isFavourite ? `Remove ${product.name} from favourites` : `Add ${product.name} to favourites`}
        title={isFavourite ? 'Remove from favourites' : 'Add to favourites'}
      >
        {isFavourite ? '♥' : '♡'}
      </button>
    </form>
  )
}

export function AddToCart({
  product,
  alertActive = false,
  back = '/catalog',
}: {
  product: Product
  alertActive?: boolean
  back?: string
}) {
  if (product.available === false) {
    return (
      <form action={toggleStockAlertAction} className="actions">
        <input type="hidden" name="productId" value={product.id} />
        <input type="hidden" name="back" value={back} />
        {alertActive ? (
          <>
            <span className="muted">✓ We&apos;ll email you when it&apos;s back.</span>
            <button type="submit" className="link-button">
              Cancel alert
            </button>
          </>
        ) : (
          <button type="submit" className="secondary">
            🔔 Notify me when back in stock
          </button>
        )}
      </form>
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
  favourite,
  alertActive,
  back = '/catalog',
}: {
  product: Product
  price: number | undefined
  loggedIn: boolean
  favourite?: Favourite
  alertActive?: boolean
  back?: string
}) {
  const category = typeof product.category === 'object' ? (product.category as Category) : null
  return (
    <article className="card">
      <div style={{ position: 'relative' }}>
        <Link href={`/products/${product.slug}`}>
          <ProductPhoto product={product} />
        </Link>
        <FavouriteButton product={product} isFavourite={!!favourite} back={back} />
      </div>
      <div className="body">
        <span className="muted card-meta">
          {product.sku}
          {category ? ` · ${category.name}` : ''}
        </span>
        <h3>
          <Link href={`/products/${product.slug}`}>{product.name}</Link>
        </h3>
        {product.packSize && <span className="pack">{product.packSize}</span>}
        <PriceTag product={product} price={price} loggedIn={loggedIn} favourite={favourite} />
        <AddToCart product={product} alertActive={alertActive} back={back} />
      </div>
    </article>
  )
}

/** Compact one-line product, used by the "Order desk" design. */
export function ProductRow({
  product,
  price,
  loggedIn,
  favourite,
  alertActive,
  back = '/catalog',
}: {
  product: Product
  price: number | undefined
  loggedIn: boolean
  favourite?: Favourite
  alertActive?: boolean
  back?: string
}) {
  const category = typeof product.category === 'object' ? (product.category as Category) : null
  return (
    <article className="card product-row">
      <Link href={`/products/${product.slug}`} className="row-thumb" aria-hidden tabIndex={-1}>
        {productEmoji(category?.name, product.name)}
      </Link>
      <div className="row-main">
        <h3>
          <Link href={`/products/${product.slug}`}>{product.name}</Link>
          {product.badge && <span className={`pill pill-${product.badge}`}>{BADGE_LABEL[product.badge]}</span>}
          {product.available === false && <span className="pill pill-out">Out of stock</span>}
        </h3>
        <span className="muted card-meta">
          {product.sku}
          {category ? ` · ${category.name}` : ''}
          {product.packSize ? ` · ${product.packSize}` : ''}
        </span>
      </div>
      <div className="row-price">
        <PriceTag product={product} price={price} loggedIn={loggedIn} favourite={favourite} />
      </div>
      <div className="row-buy">
        <AddToCart product={product} alertActive={alertActive} back={back} />
      </div>
      <div className="row-fav">
        <FavouriteButton product={product} isFavourite={!!favourite} back={back} />
      </div>
    </article>
  )
}
