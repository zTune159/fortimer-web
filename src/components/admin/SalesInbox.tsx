import type { Payload } from 'payload'

/** Shown at the top of the admin dashboard: what needs a manager's attention. */
export async function SalesInbox({ payload }: { payload: Payload }) {
  const [orders, favourites, leads] = await Promise.all([
    payload.count({ collection: 'orders', where: { status: { equals: 'requested' } } }),
    payload.count({ collection: 'favourites', where: { status: { equals: 'new' } } }),
    payload.count({ collection: 'leads', where: { status: { equals: 'new' } } }),
  ])
  const q = (field: string, value: string) =>
    `?where[${field}][equals]=${encodeURIComponent(value)}`
  const items = [
    {
      n: orders.totalDocs,
      label: 'order requests to confirm',
      href: `/admin/collections/orders${q('status', 'requested')}`,
    },
    {
      n: favourites.totalDocs,
      label: 'new favourites to follow up with an offer',
      href: `/admin/collections/favourites${q('status', 'new')}`,
    },
    {
      n: leads.totalDocs,
      label: 'new client applications',
      href: `/admin/collections/leads${q('status', 'new')}`,
    },
  ]
  return (
    <div style={{ marginBottom: 32 }}>
      <h2 style={{ marginBottom: 12 }}>Needs attention</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
        {items.map((item) => (
          <a
            key={item.label}
            href={item.href}
            style={{
              display: 'block',
              padding: 20,
              borderRadius: 8,
              textDecoration: 'none',
              color: 'inherit',
              border: '1px solid var(--theme-elevation-150)',
              background: item.n > 0 ? 'var(--theme-success-100)' : 'var(--theme-elevation-50)',
            }}
          >
            <div style={{ fontSize: 32, fontWeight: 700 }}>{item.n}</div>
            <div>{item.label}</div>
          </a>
        ))}
      </div>
    </div>
  )
}
