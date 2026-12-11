import type { CollectionConfig } from 'payload'
import { isStaff, staffOnly } from '../access'

/** "Tell me when it's back in stock" requests. Sent by the Products afterChange hook. */
export const StockAlerts: CollectionConfig = {
  slug: 'stock-alerts',
  labels: { singular: 'Back-in-stock alert', plural: 'Back-in-stock alerts' },
  admin: {
    group: 'Sales',
    defaultColumns: ['customer', 'product', 'notifiedAt', 'createdAt'],
    description:
      'Clients waiting for an out-of-stock product. They are emailed automatically when the product is marked "In stock" again.',
  },
  defaultSort: '-createdAt',
  indexes: [{ fields: ['customer', 'product'], unique: true }],
  access: {
    read: ({ req }) =>
      isStaff(req) ? true : req.user ? { customer: { equals: req.user.id } } : false,
    create: staffOnly,
    update: staffOnly,
    delete: staffOnly,
  },
  fields: [
    { name: 'customer', type: 'relationship', relationTo: 'customers', required: true, index: true },
    { name: 'product', type: 'relationship', relationTo: 'products', required: true, index: true },
    {
      name: 'notifiedAt',
      label: 'Client notified',
      type: 'date',
      admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } },
    },
  ],
}
