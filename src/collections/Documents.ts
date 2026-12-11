import type { CollectionConfig } from 'payload'
import { anyone, staffOnly } from '../access'

export const Documents: CollectionConfig = {
  slug: 'documents',
  admin: { group: 'Catalogue' },
  access: { read: anyone, create: staffOnly, update: staffOnly, delete: staffOnly },
  fields: [{ name: 'title', type: 'text', required: true }],
  upload: { staticDir: 'uploads/documents', mimeTypes: ['application/pdf'] },
}
