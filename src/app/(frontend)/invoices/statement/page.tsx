import Link from 'next/link'
import { redirect } from 'next/navigation'
import { PrintButton } from '@/components/PrintButton'
import { getCustomer } from '@/lib/payload'
import { formatMoney } from '@/lib/pricing'
import { STATE_LABEL, summarise } from '@/lib/invoices'
import { fmtDate, getInvoices, statementPeriod } from '../data'

export const metadata = { title: 'Account statement' }
export const dynamic = 'force-dynamic'

export default async function StatementPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>
}) {
  const customer = await getCustomer()
  if (!customer) redirect('/login?next=/invoices')
  const sp = await searchParams
  const period = statementPeriod(sp.from, sp.to)
  const [rows, all] = await Promise.all([getInvoices(customer, period), getInvoices(customer)])
  const totalInvoiced = rows.reduce((s, r) => s + r.signed, 0)
  const periodOutstanding = summarise(rows).balance
  const { balance, overdue } = summarise(all)
  const csv = `/invoices/statement.csv?from=${period.from}&to=${period.to}`

  return (
    <section className="stack statement">
      <div className="no-print actions">
        <Link href="/invoices" className="btn secondary">← Invoices</Link>
        <PrintButton />
        <a className="btn secondary" href={csv}>Download CSV</a>
      </div>
      <div className="panel">
        <div className="statement-head">
          <div>
            <div className="logo"><span className="logo-mark">FORTIMER</span><small>FOOD FOR PROFESSIONALS</small></div>
            <p className="muted">Fortimer OÜ · Järve 54, 11314 Tallinn, Estonia</p>
          </div>
          <div className="statement-title">
            <h1>Account statement</h1>
            <p>
              {fmtDate(period.from)} – {fmtDate(period.to)}
              <br />
              Issued {fmtDate(new Date().toISOString())}
            </p>
          </div>
        </div>
        <p>
          <strong>{customer.company}</strong>
          {customer.regCode && <> · Reg. code {customer.regCode}</>}
          {customer.vatNumber && <> · VAT {customer.vatNumber}</>}
        </p>
        <div>
          <table className="rtable statement-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Document</th>
                <th>Due</th>
                <th className="num">Amount</th>
                <th className="num">Paid</th>
                <th className="num">Outstanding</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="muted">No invoices in this period.</td>
                </tr>
              )}
              {[...rows].reverse().map((r) => (
                <tr key={r.id}>
                  <td data-label="Date">{fmtDate(r.invoiceDate)}</td>
                  <td className="cell-main">
                    {r.type === 'credit' ? 'Credit note' : 'Invoice'} {r.invoiceNumber}
                  </td>
                  <td data-label="Due">{fmtDate(r.dueDate)}</td>
                  <td className="num" data-label="Amount">{formatMoney(r.signed)}</td>
                  <td className="num" data-label="Paid">{formatMoney((r.type === 'credit' ? -1 : 1) * (r.paidAmount ?? 0))}</td>
                  <td className="num" data-label="Outstanding">{formatMoney(r.outstanding)}</td>
                  <td data-label="Status">{STATE_LABEL[r.state]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="statement-totals">
          <Row label="Invoiced in period" value={formatMoney(totalInvoiced)} />
          <Row label="Outstanding from this period" value={formatMoney(periodOutstanding)} />
          <Row label="Total balance due today" value={formatMoney(balance)} bold />
          <Row label="of which overdue" value={formatMoney(overdue)} />
        </div>
      </div>
    </section>
  )
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: bold ? 'bold' : undefined }}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  )
}
