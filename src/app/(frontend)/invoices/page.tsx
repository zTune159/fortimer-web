import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getCustomer } from '@/lib/payload'
import { formatMoney } from '@/lib/pricing'
import { STATE_LABEL, summarise } from '@/lib/invoices'
import { fmtDate, getInvoices, statementPeriod } from './data'

export const metadata = { title: 'Invoices' }
export const dynamic = 'force-dynamic'

export default async function InvoicesPage() {
  const customer = await getCustomer()
  if (!customer) redirect('/login?next=/invoices')
  const rows = await getInvoices(customer)
  const { balance, overdue } = summarise(rows)
  const period = statementPeriod()

  return (
    <section className="stack">
      <h1 className="page-title">Invoices</h1>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        <div className="panel">
          <div className="muted">Balance due</div>
          <div className="price" style={{ fontSize: 28 }}>{formatMoney(balance)}</div>
        </div>
        <div className="panel">
          <div className="muted">Overdue</div>
          <div className="price" style={{ fontSize: 28, color: overdue > 0 ? '#a33' : undefined }}>
            {formatMoney(overdue)}
          </div>
        </div>
        <form className="panel form" action="/invoices/statement">
          <strong>Account statement</strong>
          <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <label>
              From
              <input type="date" name="from" defaultValue={period.from} required />
            </label>
            <label>
              To
              <input type="date" name="to" defaultValue={period.to} required />
            </label>
          </div>
          <button type="submit">View statement</button>
        </form>
      </div>

      {rows.length === 0 ? (
        <p className="empty">No invoices yet.</p>
      ) : (
        <div className="panel table-wrap">
          <table>
            <thead>
              <tr>
                <th>Number</th>
                <th>Date</th>
                <th>Due</th>
                <th className="num">Amount</th>
                <th className="num">Outstanding</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.invoiceNumber}</td>
                  <td>{fmtDate(r.invoiceDate)}</td>
                  <td>{fmtDate(r.dueDate)}</td>
                  <td className="num">{formatMoney(r.signed)}</td>
                  <td className="num">{formatMoney(r.outstanding)}</td>
                  <td>
                    <span className={`status inv-${r.state}`}>{STATE_LABEL[r.state]}</span>
                  </td>
                  <td>
                    {r.url && (
                      <a href={r.url} target="_blank" rel="noreferrer">
                        <u>PDF ↓</u>
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="muted">
        Questions about an invoice? Contact your Fortimer sales manager. <Link href="/account"><u>Back to my account</u></Link>
      </p>
    </section>
  )
}
