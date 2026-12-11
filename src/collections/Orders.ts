import type { CollectionConfig } from 'payload'
import { isStaff, staffOnly } from '../access'

export const ORDER_STATUSES = [
  { label: 'Requested', value: 'requested' },
  { label: 'Confirmed', value: 'confirmed' },
  { label: 'Delivered', value: 'delivered' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Cancelled', value: 'cancelled' },
] as const

/**
 * Orders placed on the website. They stay "Requested" until staff confirm them.
 * Created only by the website's server code (never directly through the API).
 */
export const Orders: CollectionConfig = {
  slug: 'orders',
  admin: {
    useAsTitle: 'orderNumber',
    group: 'Sales',
    defaultColumns: ['orderNumber', 'customer', 'deliveryDate', 'total', 'status', 'createdAt'],
  },
  defaultSort: '-createdAt',
  access: {
    read: ({ req }) =>
      isStaff(req) ? true : req.user ? { customer: { equals: req.user.id } } : false,
    create: staffOnly,
    update: staffOnly,
    delete: staffOnly,
  },
  hooks: {
    beforeChange: [
      async ({ data, operation, req, originalDoc }) => {
        data.confirmedAt ??= originalDoc?.confirmedAt
        if (operation === 'create' && !data.orderNumber) {
          const last = await req.payload.find({
            collection: 'orders',
            sort: '-orderNumber',
            limit: 1,
            depth: 0,
            req,
            overrideAccess: true,
            select: { orderNumber: true },
          })
          const lastNo = Number(last.docs[0]?.orderNumber?.replace(/\D/g, '') || 0)
          data.orderNumber = `W${String(lastNo + 1).padStart(5, '0')}`
        }
        if (Array.isArray(data.items)) {
          let total = 0
          let priced = true
          for (const item of data.items) {
            if (typeof item.unitPrice === 'number') {
              total += item.unitPrice * (item.quantity ?? 0)
            } else {
              priced = false
            }
          }
          data.total = Math.round(total * 100) / 100
          data.hasUnpricedItems = !priced
        }
        if (data.status === 'confirmed' && !data.confirmedAt) {
          data.confirmedAt = new Date().toISOString()
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'orderNumber',
      type: 'text',
      unique: true,
      index: true,
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'requested',
      options: [...ORDER_STATUSES],
      admin: { position: 'sidebar' },
    },
    { name: 'confirmedAt', type: 'date', admin: { readOnly: true, position: 'sidebar' } },
    { name: 'customer', type: 'relationship', relationTo: 'customers', required: true },
    {
      type: 'row',
      fields: [
        { name: 'deliveryDate', type: 'date', admin: { date: { pickerAppearance: 'dayOnly' } } },
        { name: 'total', label: 'Total (€, excl. VAT)', type: 'number', admin: { readOnly: true } },
        {
          name: 'hasUnpricedItems',
          label: 'Has items without a price',
          type: 'checkbox',
          admin: { readOnly: true },
        },
      ],
    },
    { name: 'comment', label: 'Client comment', type: 'textarea' },
    {
      name: 'items',
      type: 'array',
      required: true,
      minRows: 1,
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'product', type: 'relationship', relationTo: 'products' },
            { name: 'sku', type: 'text' },
            { name: 'name', type: 'text', required: true },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'packSize', type: 'text' },
            { name: 'unit', type: 'text' },
            { name: 'quantity', type: 'number', required: true, min: 0 },
            { name: 'unitPrice', label: 'Unit price (€)', type: 'number', min: 0 },
          ],
        },
      ],
    },
    {
      name: 'staffNote',
      label: 'Note to client',
      type: 'textarea',
      admin: { description: 'Shown to the client in their account, e.g. changes to the order.' },
    },
  ],
}
