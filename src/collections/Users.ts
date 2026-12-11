import type { CollectionConfig } from 'payload'
import { staffOnly } from '../access'

/** Fortimer staff who use the admin panel. */
export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Staff member', plural: 'Staff' },
  admin: { useAsTitle: 'email', group: 'Settings' },
  auth: true,
  access: {
    read: staffOnly,
    create: staffOnly,
    update: staffOnly,
    delete: staffOnly,
  },
  fields: [{ name: 'name', type: 'text' }],
}
