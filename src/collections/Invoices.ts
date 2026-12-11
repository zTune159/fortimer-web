import type { CollectionConfig } from 'payload'
import { isStaff, staffOnly } from '../access'

/**
 * Invoices and credit notes issued in saf. Staff upload the PDF and fill in the key figures,
 * which the client's account and statement are built from.
 */
export const Invoices: CollectionConfig = {
  slug: 'invoices',
  labels: { singular: 'Invoice', plural: 'Invoices' },
  admin: {
    group: 'Sales',
    useAsTitle: 'invoiceNumber',
    defaultColumns: ['invoiceNumber', 'customer', 'invoiceDate', 'dueDate', 'amount', 'paidAmount'],
    description:
      'Upload the invoice PDF from saf and fill in its number, dates and amount. Update "Paid" when the client pays.',
  },
  defaultSort: '-invoiceDate',
  access: {
    // Clients can list and download only their own invoices.
    read: ({ req }) =>
      isStaff(req) ? true : req.user ? { customer: { equals: req.user.id } } : false,
    create: staffOnly,
    update: staffOnly,
    delete: staffOnly,
  },
  upload: { staticDir: 'uploads/invoices', mimeTypes: ['application/pdf'] },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'invoiceNumber', type: 'text', required: true, unique: true, index: true },
        {
          name: 'type',
          type: 'select',
          defaultValue: 'invoice',
          required: true,
          options: [
            { label: 'Invoice', value: 'invoice' },
            { label: 'Credit note', value: 'credit' },
          ],
        },
      ],
    },
    { name: 'customer', type: 'relationship', relationTo: 'customers', required: true, index: true },
    {
      type: 'row',
      fields: [
        {
          name: 'invoiceDate',
          type: 'date',
          required: true,
          admin: { date: { pickerAppearance: 'dayOnly' } },
        },
        { name: 'dueDate', type: 'date', admin: { date: { pickerAppearance: 'dayOnly' } } },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'amount',
          label: 'Total incl. VAT (€)',
          type: 'number',
          required: true,
          min: 0,
          admin: { description: 'Enter credit notes as a positive amount.' },
        },
        {
          name: 'paidAmount',
          label: 'Paid (€)',
          type: 'number',
          defaultValue: 0,
          min: 0,
        },
      ],
    },
    { name: 'order', type: 'relationship', relationTo: 'orders', admin: { description: 'Optional.' } },
  ],
}
