import type { CollectionConfig } from 'payload'
import { staffOnly } from '../access'

export const Prices: CollectionConfig = {
  slug: 'prices',
  admin: { group: 'Prices', defaultColumns: ['priceList', 'product', 'price', 'updatedAt'] },
  access: { read: staffOnly, create: staffOnly, update: staffOnly, delete: staffOnly },
  indexes: [{ fields: ['priceList', 'product'], unique: true }],
  fields: [
    { name: 'priceList', type: 'relationship', relationTo: 'price-lists', required: true, index: true },
    { name: 'product', type: 'relationship', relationTo: 'products', required: true, index: true },
    { name: 'price', label: 'Price (€, excl. VAT)', type: 'number', required: true, min: 0 },
  ],
}
