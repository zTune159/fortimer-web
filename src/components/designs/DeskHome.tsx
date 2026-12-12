import Link from 'next/link'
import { ApplyForm, LoginForm } from '@/components/Forms'
import { Icon } from '@/components/Icon'
import { ProductRow } from '@/components/ProductCard'
import { reorderAction } from '@/app/(frontend)/actions'
import { fmtDate, getInvoices } from '@/app/(frontend)/invoices/data'
import { summarise } from '@/lib/invoices'
import { getPayloadClient } from '@/lib/payload'
import { formatMoney } from '@/lib/pricing'
import { photoBg } from '@/lib/images'
import type { HomeProps } from './types'

const STATUS_LABEL: Record<string, string> = {
  requested: 'Waiting for confirmation',
  confirmed: 'Confirmed',
  delivered: 'Delivered',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
}

/** Order desk home: a login-first landing for guests, an ordering dashboard for clients. */
export async function DeskHome(props: HomeProps) {
  return props.customer ? <Dashboard {...props} /> : <Landing {...props} />
}

function Landing({ featured, prices, favourites, alerts }: HomeProps) {
  return (
    <>
      <section className="desk-landing">
        <div className="desk-landing-text">
          <span className="eyebrow">Fortimer ordering</span>
          <h1>Order fish, seafood and meat for your kitchen in minutes.</h1>
          <p>
            Wholesale supply for restaurants, hotels and foodservice in Estonia and Latvia. Log in
            to see your own prices, repeat past orders and download invoices.
          </p>
          <ul className="desk-ticks">
            <li>Your agreed prices on every product</li>
            <li>Order again from your history in one tap</li>
            <li>Every order confirmed by our team</li>
          </ul>
        </div>
        <div className="panel desk-login" id="login">
          <h2>Client login</h2>
          <LoginForm />
          <p className="muted">
            New to Fortimer? <Link href="/#join"><u>Open an account</u></Link>
          </p>
        </div>
        <div className="desk-landing-photo" style={photoBg('chef', 1200)} aria-hidden />
      </section>

      {featured.length > 0 && (
        <section id="offers">
          <div className="section-head">
            <h2>New and on offer</h2>
            <Link href="/catalog" className="more">Full catalogue →</Link>
          </div>
          <div className="row-list">
            {featured.map((p) => (
              <ProductRow
                key={p.id}
                product={p}
                price={prices.get(p.id)}
                loggedIn={false}
                favourite={favourites.get(p.id)}
                alertActive={alerts.has(p.id)}
                back="/#offers"
              />
            ))}
          </div>
        </section>
      )}

      <section id="about" className="desk-about">
        <div className="panel">
          <h2>You cook. We deliver.</h2>
          <p>
            Fortimer is one of the leading frozen food wholesalers in Estonia, supplying restaurants,
            hotels, cafés and foodservice businesses in Estonia and Latvia. We help you put together
            the right range for your kitchen and agree terms that fit your business.
          </p>
        </div>
        <div className="panel" id="join">
          <h2>Open an account</h2>
          <p className="muted">
            Tell us about your business. We&apos;ll get back to you with our range, prices and
            samples, and set up your account with your own prices.
          </p>
          <ApplyForm />
        </div>
      </section>
    </>
  )
}

async function Dashboard({ customer, featured, prices, favourites, alerts }: HomeProps) {
  const payload = await getPayloadClient()
  const [{ docs: orders }, invoices] = await Promise.all([
    payload.find({
      collection: 'orders',
      where: { customer: { equals: customer!.id } },
      sort: '-createdAt',
      limit: 3,
      depth: 0,
      overrideAccess: true,
    }),
    getInvoices(customer!),
  ])
  const { balance, overdue } = summarise(invoices)
  const open = orders.filter((o) => o.status === 'requested').length
  const last = orders[0]

  return (
    <section className="desk-dash">
      <div className="page-head">
        <div>
          <span className="muted">Welcome back</span>
          <h1 className="page-title">{customer!.company}</h1>
        </div>
        <Link href="/catalog" className="btn btn-lg">
          <Icon name="cart" /> New order
        </Link>
      </div>

      <div className="dash-stats">
        <Link href="/account" className="panel stat">
          <span className="muted">Waiting for confirmation</span>
          <span className="stat-value">{open}</span>
        </Link>
        <Link href="/invoices" className="panel stat">
          <span className="muted">Balance due</span>
          <span className="stat-value">{formatMoney(balance)}</span>
        </Link>
        <Link href="/invoices" className={`panel stat ${overdue > 0 ? 'stat-alert' : ''}`}>
          <span className="muted">Overdue</span>
          <span className="stat-value">{formatMoney(overdue)}</span>
        </Link>
      </div>

      <div className="dash-cols">
        <div className="panel">
          <div className="section-head">
            <h2>Order again</h2>
            <Link href="/account" className="more">All orders →</Link>
          </div>
          {last ? (
            <>
              <p className="dash-last">
                <strong>{last.orderNumber}</strong> · delivery {fmtDate(last.deliveryDate)} ·{' '}
                {formatMoney(last.total ?? 0)}{' '}
                <span className={`status status-${last.status}`}>{STATUS_LABEL[last.status]}</span>
              </p>
              <ul className="dash-items">
                {last.items.slice(0, 6).map((i) => (
                  <li key={i.id}>
                    <span>{i.name}</span>
                    <span className="muted">× {i.quantity}</span>
                  </li>
                ))}
              </ul>
              <form action={reorderAction}>
                <input type="hidden" name="orderId" value={last.id} />
                <button type="submit">↻ Put this order in my cart</button>
              </form>
            </>
          ) : (
            <p className="muted">Your past orders will appear here so you can repeat them in one tap.</p>
          )}
        </div>
        <div className="panel">
          <div className="section-head">
            <h2>Quick links</h2>
          </div>
          <nav className="dash-links">
            <Link href="/favourites"><Icon name="heart" /> My favourites <Icon name="chevron" /></Link>
            <Link href="/catalog?badge=offer"><Icon name="tag" /> This week&apos;s offers <Icon name="chevron" /></Link>
            <Link href="/invoices"><Icon name="receipt" /> Invoices and statement <Icon name="chevron" /></Link>
            <Link href="/account"><Icon name="repeat" /> Order history <Icon name="chevron" /></Link>
          </nav>
        </div>
      </div>

      {featured.length > 0 && (
        <div id="offers">
          <div className="section-head">
            <h2>New and on offer</h2>
            <Link href="/catalog?badge=offer" className="more">All offers →</Link>
          </div>
          <div className="row-list">
            {featured.map((p) => (
              <ProductRow
                key={p.id}
                product={p}
                price={prices.get(p.id)}
                loggedIn
                favourite={favourites.get(p.id)}
                alertActive={alerts.has(p.id)}
                back="/#offers"
              />
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
