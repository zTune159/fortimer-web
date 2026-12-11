import type { Invoice } from '@/payload-types'

export type InvoiceRow = Invoice & {
  signed: number // positive for invoices, negative for credit notes
  outstanding: number
  state: 'paid' | 'open' | 'overdue' | 'credit'
}

const round = (n: number) => Math.round(n * 100) / 100

export function describeInvoice(inv: Invoice, now = new Date()): InvoiceRow {
  const sign = inv.type === 'credit' ? -1 : 1
  const signed = round(sign * inv.amount)
  const outstanding = round(sign * Math.max(0, inv.amount - (inv.paidAmount ?? 0)))
  let state: InvoiceRow['state'] = 'open'
  if (inv.type === 'credit') state = 'credit'
  else if (outstanding <= 0) state = 'paid'
  else if (inv.dueDate && new Date(inv.dueDate).getTime() + 86_400_000 < now.getTime()) state = 'overdue'
  return { ...inv, signed, outstanding, state }
}

export function summarise(rows: InvoiceRow[]) {
  return {
    balance: round(rows.reduce((s, r) => s + r.outstanding, 0)),
    overdue: round(rows.filter((r) => r.state === 'overdue').reduce((s, r) => s + r.outstanding, 0)),
  }
}

export const STATE_LABEL: Record<InvoiceRow['state'], string> = {
  paid: 'Paid',
  open: 'Open',
  overdue: 'Overdue',
  credit: 'Credit note',
}
