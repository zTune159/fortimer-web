import 'server-only'
import type { Customer } from '@/payload-types'
import { getPayloadClient } from '@/lib/payload'
import { describeInvoice } from '@/lib/invoices'

const isDate = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s)

export function statementPeriod(from?: string, to?: string) {
  const today = new Date()
  const defFrom = new Date(today.getFullYear(), today.getMonth() - 2, 1).toISOString().slice(0, 10)
  return {
    from: isDate(from) ? from! : defFrom,
    to: isDate(to) ? to! : today.toISOString().slice(0, 10),
  }
}

export async function getInvoices(customer: Customer, period?: { from: string; to: string }) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'invoices',
    where: {
      customer: { equals: customer.id },
      ...(period
        ? {
            and: [
              { invoiceDate: { greater_than_equal: `${period.from}T00:00:00.000Z` } },
              { invoiceDate: { less_than_equal: `${period.to}T23:59:59.999Z` } },
            ],
          }
        : {}),
    },
    sort: '-invoiceDate',
    limit: 1000,
    depth: 0,
    overrideAccess: true,
  })
  return docs.map((d) => describeInvoice(d))
}

export const fmtDate = (s?: string | null) =>
  s ? new Date(s).toLocaleDateString('en-GB', { timeZone: 'Europe/Tallinn' }) : '–'
