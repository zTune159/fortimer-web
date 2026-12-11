import type { CollectionConfig } from 'payload'
import { anyone, staffOnly } from '../access'
import { slugify } from '../lib/slugify'

export const Categories: CollectionConfig = {
  slug: 'categories',
  admin: { useAsTitle: 'name', group: 'Catalogue', defaultColumns: ['name', 'sortOrder'] },
  defaultSort: 'sortOrder',
  access: { read: anyone, create: staffOnly, update: staffOnly, delete: staffOnly },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      unique: true,
      index: true,
      admin: { position: 'sidebar', description: 'Filled in from the name if left empty.' },
      hooks: {
        beforeValidate: [({ value, data }) => value || (data?.name ? slugify(data.name) : value)],
      },
    },
    { name: 'sortOrder', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
  ],
}
