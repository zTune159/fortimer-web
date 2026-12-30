import Link from 'next/link'
import type { Category, Favourite, Media, Product } from '@/payload-types'
import {
  addToCartAction,
  toggleFavouriteAction,
  toggleStockAlertAction,
} from '@/app/(frontend)/actions'
import { formatMoney, isOfferActive } from '@/lib/pricing'
import { categoryTone, productDrawing } from '@/lib/drawings'
import { CutDrawing } from '@/components/CutDrawing'
import { Icon } from '@/components/Icon'

export const BADGE_LABEL: Record<string, string> = { new: 'New', offer: 'Special offer' }
export const UNIT_LABEL: Record<string, string> = { pack: 'pack', kg: 'kg', box: 'box', pcs: 'pc' }

export function ProductPhoto({ product, size, plain }: { product: Product; size?: 'large'; plain?: boolean }) {
  const image = typeof product.image === 'object' ? (product.image as Media | null) : null
  const category = typeof product.category === 'object' ? (product.category as Category) : null
  const { drawing, parts } = productDrawing(product.name, category?.name)
  return (
    <div className={`photo tone-${categoryTone(category?.name)}`}>
      {!image?.url && <CutDrawing drawing={drawing} parts={parts} />}
      {image?.url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={size === 'large' ? image.url : (image.sizes?.card?.url ?? image.url)}
          alt={image.alt || product.name}
          loading="lazy"
        />
      )}
      {!plain && product.badge && <span className="badge">{BADGE_LABEL[product.badge]}</span>}
      {!plain && product.available === false && <span className="badge out">Out of stock</span>}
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
    <div className="stack" style={{ gap: 6 }}>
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
        <Icon name="heart" size={22} />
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
            <span className="muted">We&apos;ll email you when it&apos;s back.</span>
            <button type="submit" className="link-button">
              Cancel alert
            </button>
          </>
        ) : (
          <button type="submit" className="secondary">
            Notify me when back in stock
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
  return (
    <article className="card">
      <div className="card-art">
        <Link href={`/products/${product.slug}`} tabIndex={-1} aria-hidden>
          <ProductPhoto product={product} />
        </Link>
        <FavouriteButton product={product} isFavourite={!!favourite} back={back} />
      </div>
      <div className="body">
        <h3>
          <Link href={`/products/${product.slug}`}>{product.name}</Link>
        </h3>
        <p className="card-facts">
          {product.packSize && <span>{product.packSize}</span>}
          <span className="muted">{product.sku}</span>
        </p>
        <PriceTag product={product} price={price} loggedIn={loggedIn} favourite={favourite} />
        <AddToCart product={product} alertActive={alertActive} back={back} />
      </div>
    </article>
  )
}
