import type { CollectionConfig } from 'payload'
import { isStaff, staffOnly } from '../access'
import { notifyStaff } from '../lib/notify'

/**
 * Products a client has marked as favourite. Each new favourite shows up for managers
 * (dashboard + list + email) so they can follow up with an offer. A manager can attach an
 * offer price that the client then sees and pays.
 */
export const Favourites: CollectionConfig = {
  slug: 'favourites',
  labels: { singular: 'Favourite', plural: 'Favourites' },
  admin: {
    group: 'Sales',
    useAsTitle: 'label',
    defaultColumns: ['customer', 'product', 'status', 'offerPrice', 'createdAt'],
    description:
      'Products clients have added to their favourites. Add an offer price to give the client a special price, then mark it as handled.',
  },
  defaultSort: '-createdAt',
  indexes: [{ fields: ['customer', 'product'], unique: true }],
  access: {
    read: ({ req }) =>
      isStaff(req) ? true : req.user ? { customer: { equals: req.user.id } } : false,
    // Clients add and remove favourites through the website's server code only.
    create: staffOnly,
    update: staffOnly,
    delete: staffOnly,
  },
  hooks: {
    beforeChange: [
      async ({ data, req, originalDoc }) => {
        const customerId = data.customer ?? originalDoc?.customer
        const productId = data.product ?? originalDoc?.product
        const [customer, product] = await Promise.all([
          customerId
            ? req.payload.findByID({ collection: 'customers', id: customerId, depth: 0, req, overrideAccess: true })
            : null,
          productId
            ? req.payload.findByID({ collection: 'products', id: productId, depth: 0, req, overrideAccess: true })
            : null,
        ])
        data.label = `${customer?.company ?? '?'} – ${product?.name ?? '?'}`
        const offerChanged =
          data.offerPrice !== undefined && data.offerPrice !== originalDoc?.offerPrice
        if (offerChanged && data.offerPrice != null && (data.status ?? originalDoc?.status) === 'new') {
          data.status = 'offered'
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation !== 'create') return
        await notifyStaff(
          req.payload,
          `New favourite: ${doc.label}`,
          `${doc.label}\nThe client added this product to their favourites. Open the admin panel → Sales → Favourites to make an offer.`,
        )
      },
    ],
  },
  fields: [
    { name: 'label', type: 'text', admin: { hidden: true } },
    {
      type: 'row',
      fields: [
        { name: 'customer', type: 'relationship', relationTo: 'customers', required: true, index: true },
        { name: 'product', type: 'relationship', relationTo: 'products', required: true, index: true },
      ],
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'new',
      required: true,
      options: [
        { label: 'New', value: 'new' },
        { label: 'Offer made', value: 'offered' },
        { label: 'Handled, no offer', value: 'handled' },
      ],
      admin: { position: 'sidebar' },
      access: { read: ({ req }) => isStaff(req) },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'offerPrice',
          label: 'Offer price (€, excl. VAT)',
          type: 'number',
          min: 0,
          admin: { description: 'The client sees and pays this price instead of their usual price.' },
        },
        {
          name: 'offerValidUntil',
          label: 'Offer valid until',
          type: 'date',
          admin: {
            date: { pickerAppearance: 'dayOnly' },
            description: 'Leave empty for no end date.',
          },
        },
      ],
    },
    {
      name: 'offerNote',
      label: 'Message to client',
      type: 'textarea',
      admin: { description: 'Shown next to the offer, e.g. "Price for orders of 10+ packs".' },
    },
  ],
}
