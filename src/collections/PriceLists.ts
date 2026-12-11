import type { CollectionConfig } from 'payload'
import { staffOnly } from '../access'

export const PriceLists: CollectionConfig = {
  slug: 'price-lists',
  admin: {
    useAsTitle: 'name',
    group: 'Prices',
    description:
      'A price list can belong to one client or be shared by several. Fill it by importing an Excel file under "Price imports".',
  },
  access: { read: staffOnly, create: staffOnly, update: staffOnly, delete: staffOnly },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'notes', type: 'textarea' },
    {
      name: 'prices',
      type: 'join',
      collection: 'prices',
      on: 'priceList',
      admin: { defaultColumns: ['product', 'price'] },
    },
  ],
}
