import type { CollectionConfig } from 'payload'
import { staffOnly } from '../access'

/** "Become a customer" requests from the website. */
export const Leads: CollectionConfig = {
  slug: 'leads',
  labels: { singular: 'Client application', plural: 'Client applications' },
  admin: {
    useAsTitle: 'company',
    group: 'Sales',
    defaultColumns: ['company', 'contactName', 'email', 'phone', 'status', 'createdAt'],
  },
  defaultSort: '-createdAt',
  access: { read: staffOnly, create: staffOnly, update: staffOnly, delete: staffOnly },
  fields: [
    { name: 'company', type: 'text', required: true },
    { name: 'regCode', label: 'Registry code', type: 'text' },
    { name: 'contactName', type: 'text', required: true },
    { name: 'email', type: 'email', required: true },
    { name: 'phone', type: 'text' },
    { name: 'city', type: 'text' },
    { name: 'message', type: 'textarea' },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'new',
      options: [
        { label: 'New', value: 'new' },
        { label: 'Contacted', value: 'contacted' },
        { label: 'Became a client', value: 'converted' },
        { label: 'Rejected', value: 'rejected' },
      ],
      admin: { position: 'sidebar' },
    },
  ],
}
