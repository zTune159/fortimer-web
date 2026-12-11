import type { CollectionConfig } from 'payload'
import { isStaff, staffOnly } from '../access'
import { slugify } from '../lib/slugify'
import { sendBackInStockAlerts } from '../lib/stockAlerts'

export const Products: CollectionConfig = {
  slug: 'products',
  admin: {
    useAsTitle: 'name',
    group: 'Catalogue',
    defaultColumns: ['sku', 'name', 'category', 'packSize', 'available', 'badge'],
    listSearchableFields: ['sku', 'name'],
  },
  defaultSort: 'name',
  hooks: { afterChange: [sendBackInStockAlerts] },
  access: {
    // Hidden (unpublished) products are visible to staff only.
    read: ({ req }) => (isStaff(req) ? true : { published: { equals: true } }),
    create: staffOnly,
    update: staffOnly,
    delete: staffOnly,
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'sku',
          label: 'SKU / product code',
          type: 'text',
          required: true,
          unique: true,
          index: true,
          admin: { description: 'Must match the code in the saf price export.' },
        },
        { name: 'name', type: 'text', required: true },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'category', type: 'relationship', relationTo: 'categories', required: true },
        {
          name: 'packSize',
          type: 'text',
          admin: { description: 'For example "750 g net / 1 kg gross" or "2 kg".' },
        },
        {
          name: 'unit',
          type: 'select',
          defaultValue: 'pack',
          options: [
            { label: 'Pack', value: 'pack' },
            { label: 'kg', value: 'kg' },
            { label: 'Box', value: 'box' },
            { label: 'Piece', value: 'pcs' },
          ],
        },
      ],
    },
    { name: 'description', type: 'textarea' },
    { name: 'image', type: 'upload', relationTo: 'media' },
    {
      name: 'specSheet',
      label: 'Spec sheet (PDF)',
      type: 'upload',
      relationTo: 'documents',
    },
    {
      name: 'slug',
      type: 'text',
      unique: true,
      index: true,
      admin: { position: 'sidebar', description: 'Filled in from the name if left empty.' },
      hooks: {
        beforeValidate: [
          ({ value, data }) =>
            value || (data?.name ? slugify(`${data.name}-${data.sku ?? ''}`) : value),
        ],
      },
    },
    {
      name: 'published',
      type: 'checkbox',
      defaultValue: true,
      admin: { position: 'sidebar', description: 'Show this product on the website.' },
    },
    {
      name: 'available',
      label: 'In stock',
      type: 'checkbox',
      defaultValue: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'badge',
      type: 'select',
      admin: { position: 'sidebar' },
      options: [
        { label: 'New', value: 'new' },
        { label: 'Special offer', value: 'offer' },
      ],
    },
    {
      name: 'basePrice',
      label: 'Base price (€, excl. VAT)',
      type: 'number',
      min: 0,
      admin: {
        position: 'sidebar',
        description:
          'Used for clients without their own price for this product. Never shown to guests.',
      },
      access: { read: ({ req }) => isStaff(req) },
    },
  ],
}
