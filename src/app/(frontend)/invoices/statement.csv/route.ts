import { getCustomer } from '@/lib/payload'
import { summarise } from '@/lib/invoices'
import { getInvoices, statementPeriod } from '../data'

export const dynamic = 'force-dynamic'

const cell = (v: string | number) => {
  const s = String(v)
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
const day = (s?: string | null) => (s ? s.slice(0, 10) : '')

export async function GET(request: Request) {
  const customer = await getCustomer()
  if (!customer) return new Response('Please log in.', { status: 401 })
  const url = new URL(request.url)
  const period = statementPeriod(url.searchParams.get('from') ?? '', url.searchParams.get('to') ?? '')
  const rows = await getInvoices(customer, period)
  const lines = [
    ['Date', 'Type', 'Number', 'Due date', 'Amount', 'Paid', 'Outstanding', 'Status'],
    ...[...rows].reverse().map((r) => [
      day(r.invoiceDate),
      r.type === 'credit' ? 'Credit note' : 'Invoice',
      r.invoiceNumber,
      day(r.dueDate),
      r.signed.toFixed(2),
      ((r.type === 'credit' ? -1 : 1) * (r.paidAmount ?? 0)).toFixed(2),
      r.outstanding.toFixed(2),
      r.state,
    ]),
    [],
    ['Outstanding from this period', '', '', '', '', '', summarise(rows).balance.toFixed(2), ''],
  ]
  const body = '﻿' + lines.map((l) => l.map(cell).join(';')).join('\r\n')
  return new Response(body, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="fortimer-statement-${period.from}-${period.to}.csv"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
