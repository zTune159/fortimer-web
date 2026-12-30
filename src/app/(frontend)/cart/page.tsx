import Link from 'next/link'
import { CheckoutForm } from '@/components/Forms'
import { ProductPhoto, UNIT_LABEL } from '@/components/ProductCard'
import { readCart } from '@/lib/cart'
import { getCustomer, getPayloadClient } from '@/lib/payload'
import { formatMoney, getClientPrices } from '@/lib/pricing'
import { updateCartAction } from '../actions'

export const metadata = { title: 'Wholesale order' }
export const dynamic = 'force-dynamic'

const tomorrow = () => {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return d.toISOString().slice(0, 10)
}

export default async function CartPage({
  searchParams,
}: {
  searchParams: Promise<{ reordered?: string; skipped?: string }>
}) {
  const { reordered, skipped } = await searchParams
  const cart = await readCart()
  const ids = Object.keys(cart).map(Number)
  const customer = await getCustomer()
  const payload = await getPayloadClient()
  const products = ids.length
    ? (
        await payload.find({
          collection: 'products',
          where: { id: { in: ids }, published: { equals: true } },
          limit: ids.length,
          depth: 1,
          sort: 'name',
        })
      ).docs
    : []
  const prices = await getClientPrices(
    customer,
    products.map((p) => p.id),
  )
  let total = 0
  let unpriced = false
  for (const p of products) {
    const price = prices.get(p.id)
    if (price === undefined) unpriced = true
    else total += price * cart[String(p.id)]
  }

  return (
    <section>
      <h1 className="page-title">Wholesale order</h1>
      {reordered && (
        <p className="notice">
          Added the products from order {reordered} to your cart. Check the quantities and send.
          {Number(skipped) > 0 &&
            ` ${skipped === '1' ? '1 product was' : `${skipped} products were`} left out because ${skipped === '1' ? 'it is' : 'they are'} no longer available.`}
        </p>
      )}
      {products.length === 0 ? (
        <p className="empty">
          Your cart is empty. <Link href="/catalog">Browse the catalogue</Link>.
        </p>
      ) : (
        <div className="cart-layout">
          <form action={updateCartAction} className="panel cart-panel">
            <table className="rtable cart-table">
              <thead>
                <tr>
                  <th aria-label="Drawing" />
                  <th>Product</th>
                  <th>Pack</th>
                  <th className="num">Price</th>
                  <th className="num">Quantity</th>
                  <th className="num">Total</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const qty = cart[String(p.id)]
                  const price = prices.get(p.id)
                  return (
                    <tr key={p.id}>
                      <td className="cart-thumb">
                        <ProductPhoto product={p} plain />
                      </td>
                      <td className="cell-main">
                        <div className="muted">{p.sku}</div>
                        <Link href={`/products/${p.slug}`}>{p.name}</Link>
                        {p.available === false && <div className="muted">Currently out of stock</div>}
                      </td>
                      <td data-label="Pack">{p.packSize || '–'}</td>
                      <td className="num" data-label="Price">
                        {price !== undefined
                          ? `${formatMoney(price)} / ${UNIT_LABEL[p.unit ?? 'pack']}`
                          : 'On request'}
                      </td>
                      <td className="num" data-label="Quantity">
                        <input
                          type="number"
                          name={`qty-${p.id}`}
                          min={0}
                          max={9999}
                          step="any"
                          defaultValue={qty}
                          aria-label={`Quantity of ${p.name}`}
                        />
                      </td>
                      <td className="num" data-label="Total">{price !== undefined ? formatMoney(price * qty) : '–'}</td>
                      <td className="cell-action">
                        <button className="link-button" name="remove" value={p.id}>
                          Remove
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <div className="totals">
              <button className="secondary" type="submit">
                Update quantities
              </button>
              {customer ? (
                <span>
                  Total excl. VAT: {formatMoney(total)}
                  {unpriced && <span className="muted"> + items priced on request</span>}
                </span>
              ) : (
                <span className="muted">Log in to see your prices</span>
              )}
            </div>
          </form>

          <div className="panel cart-side">
            {customer ? (
              <>
                <h2>Delivery</h2>
                <CheckoutForm minDate={tomorrow()} />
              </>
            ) : (
              <p>
                <Link href="/login?next=/cart" className="btn">
                  Log in to send the order
                </Link>{' '}
                <span className="muted">
                  Not a customer yet? <Link href="/#join">Apply here</Link>.
                </span>
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
