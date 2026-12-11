import type { CollectionConfig } from 'payload'
import { anyone, staffOnly } from '../access'

export const Media: CollectionConfig = {
  slug: 'media',
  admin: { group: 'Catalogue' },
  access: { read: anyone, create: staffOnly, update: staffOnly, delete: staffOnly },
  fields: [{ name: 'alt', type: 'text', required: true }],
  upload: {
    staticDir: 'uploads/media',
    mimeTypes: ['image/*'],
    imageSizes: [{ name: 'card', width: 600, height: 400, position: 'centre' }],
  },
}
