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
      <div className="summary-grid">
        <div className="panel stat">
          <div className="muted">Balance due</div>
          <div className="stat-value">{formatMoney(balance)}</div>
        </div>
        <div className={`panel stat ${overdue > 0 ? 'stat-alert' : ''}`}>
          <div className="muted">Overdue</div>
          <div className="stat-value">
            {formatMoney(overdue)}
          </div>
        </div>
        <form className="panel form statement-form" action="/invoices/statement">
          <strong>Account statement</strong>
          <div className="form-grid two">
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
        <div className="panel">
          <table className="rtable">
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
                  <td className="cell-main">{r.invoiceNumber}</td>
                  <td data-label="Date">{fmtDate(r.invoiceDate)}</td>
                  <td data-label="Due">{fmtDate(r.dueDate)}</td>
                  <td className="num" data-label="Amount">{formatMoney(r.signed)}</td>
                  <td className="num" data-label="Outstanding">{formatMoney(r.outstanding)}</td>
                  <td data-label="Status">
                    <span className={`status inv-${r.state}`}>{STATE_LABEL[r.state]}</span>
                  </td>
                  <td className="cell-action">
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
