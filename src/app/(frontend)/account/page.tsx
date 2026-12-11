import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getCustomer, getPayloadClient } from '@/lib/payload'
import { formatMoney } from '@/lib/pricing'
import { logoutAction, reorderAction } from '../actions'

export const metadata = { title: 'My account' }
export const dynamic = 'force-dynamic'

const STATUS_LABEL: Record<string, string> = {
  requested: 'Waiting for confirmation',
  confirmed: 'Confirmed',
  delivered: 'Delivered',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
}

const date = (s?: string | null) =>
  s ? new Date(s).toLocaleDateString('en-GB', { timeZone: 'Europe/Tallinn' }) : '–'

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ placed?: string }>
}) {
  const customer = await getCustomer()
  if (!customer) redirect('/login?next=/account')
  const { placed } = await searchParams
  const payload = await getPayloadClient()
  const { docs: orders } = await payload.find({
    collection: 'orders',
    where: { customer: { equals: customer.id } },
    sort: '-createdAt',
    limit: 50,
    depth: 0,
    overrideAccess: true,
  })

  return (
    <section className="stack">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>{customer.company}</h1>
          <span className="muted">{customer.email}</span>
        </div>
        <div className="actions">
          <Link href="/invoices" className="btn secondary">Invoices & statement</Link>
          <Link href="/favourites" className="btn secondary">♥ Favourites</Link>
          <form action={logoutAction}>
            <button className="secondary">Log out</button>
          </form>
        </div>
      </div>
      {placed && (
        <p className="notice">
          Thank you! Order request <strong>{placed}</strong> was sent. We&apos;ll confirm it shortly.
        </p>
      )}
      <h2>My orders</h2>
      {orders.length === 0 ? (
        <p className="empty">You haven&apos;t placed any orders yet.</p>
      ) : (
        orders.map((o) => (
          <div key={o.id} className="panel order-card">
            <form action={reorderAction} className="reorder">
              <input type="hidden" name="orderId" value={o.id} />
              <button type="submit">↻ Order again</button>
            </form>
            <details key={o.id} open={o.orderNumber === placed}>
              <summary style={{ cursor: 'pointer', display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
                <strong>{o.orderNumber}</strong>
                <span>Sent {date(o.createdAt)}</span>
                <span>Delivery {date(o.deliveryDate)}</span>
                <span>{formatMoney(o.total ?? 0)}{o.hasUnpricedItems ? ' +' : ''}</span>
                <span className={`status status-${o.status}`}>{STATUS_LABEL[o.status]}</span>
              </summary>
              <div className="table-wrap">
                <table style={{ marginTop: 16 }}>
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Product</th>
                      <th className="num">Qty</th>
                      <th className="num">Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {o.items.map((i) => (
                      <tr key={i.id}>
                        <td>{i.sku}</td>
                        <td>
                          {i.name} <span className="muted">{i.packSize}</span>
                        </td>
                        <td className="num">{i.quantity}</td>
                        <td className="num">{typeof i.unitPrice === 'number' ? formatMoney(i.unitPrice) : 'On request'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {o.comment && <p><strong>Your comment:</strong> {o.comment}</p>}
              {o.staffNote && <p className="notice"><strong>Fortimer:</strong> {o.staffNote}</p>}
            </details>
          </div>
        ))
      )}
    </section>
  )
}
