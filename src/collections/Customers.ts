import { APIError, type CollectionConfig } from 'payload'
import { isStaff, staffOnly } from '../access'

/** Restaurant / HoReCa clients who log in on the website. */
export const Customers: CollectionConfig = {
  slug: 'customers',
  labels: { singular: 'Client', plural: 'Clients' },
  admin: {
    useAsTitle: 'company',
    group: 'Sales',
    defaultColumns: ['company', 'email', 'priceList', 'approved'],
  },
  auth: {
    tokenExpiration: 60 * 60 * 24 * 30, // 30 days
    maxLoginAttempts: 10,
    lockTime: 10 * 60 * 1000,
  },
  access: {
    // Staff see everyone; a client sees only themselves.
    read: ({ req }) => (isStaff(req) ? true : req.user ? { id: { equals: req.user.id } } : false),
    create: staffOnly,
    update: staffOnly,
    delete: staffOnly,
    admin: ({ req }) => isStaff(req),
  },
  hooks: {
    beforeLogin: [
      ({ user }) => {
        if (!user.approved) {
          throw new APIError('Your account is waiting for approval by Fortimer.', 403, null, true)
        }
        return user
      },
    ],
  },
  fields: [
    { name: 'company', type: 'text', required: true },
    {
      type: 'row',
      fields: [
        { name: 'regCode', label: 'Registry code', type: 'text' },
        { name: 'vatNumber', label: 'VAT number', type: 'text' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'contactName', type: 'text' },
        { name: 'phone', type: 'text' },
      ],
    },
    { name: 'deliveryAddress', type: 'textarea' },
    {
      name: 'approved',
      type: 'checkbox',
      defaultValue: true,
      admin: { position: 'sidebar', description: 'Only approved clients can log in.' },
    },
    {
      name: 'priceList',
      type: 'relationship',
      relationTo: 'price-lists',
      admin: {
        position: 'sidebar',
        description: 'Client-specific prices. Products not on the list use the base price.',
      },
      access: { read: ({ req }) => isStaff(req) },
    },
    {
      name: 'staffNotes',
      type: 'textarea',
      admin: { position: 'sidebar' },
      access: { read: ({ req }) => isStaff(req) },
    },
  ],
}
