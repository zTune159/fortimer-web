import { APIError, type CollectionConfig } from 'payload'
import { staffOnly } from '../access'
import { parsePriceSheet } from '../lib/parsePriceSheet'

/**
 * Upload an Excel (.xlsx) or CSV price export from saf. On save, every row is matched to a
 * product by SKU and written into the chosen price list (or into the products' base prices).
 */
export const PriceImports: CollectionConfig = {
  slug: 'price-imports',
  labels: { singular: 'Price import', plural: 'Price imports' },
  admin: {
    group: 'Prices',
    useAsTitle: 'filename',
    defaultColumns: ['filename', 'priceList', 'summary', 'createdAt'],
    description:
      'Upload an Excel file with a "SKU" (or "Code") column and a "Price" column. Leave the price list empty to update base prices.',
  },
  access: { read: staffOnly, create: staffOnly, update: () => false, delete: staffOnly },
  upload: {
    staticDir: 'uploads/price-imports',
    mimeTypes: [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/csv',
      'application/vnd.ms-excel',
    ],
  },
  hooks: {
    beforeChange: [
      async ({ data, req, operation }) => {
        if (operation !== 'create') return data
        const file = req.file
        if (!file?.data) throw new APIError('Please choose a file to import.', 400, null, true)

        const { rows, errors } = await parsePriceSheet(file.data, file.name)
        if (!rows.length) {
          throw new APIError(errors[0] ?? 'No price rows found in the file.', 400, null, true)
        }

        const priceListId =
          typeof data.priceList === 'object' && data.priceList ? data.priceList.id : data.priceList

        const skus = [...new Set(rows.map((r) => r.sku))]
        const { docs: products } = await req.payload.find({
          collection: 'products',
          where: { sku: { in: skus } },
          limit: skus.length,
          depth: 0,
          req,
          overrideAccess: true,
          select: { sku: true },
        })
        const bySku = new Map(products.map((p) => [p.sku, p.id]))

        const unknown: string[] = []
        let created = 0
        let updated = 0
        for (const { sku, price } of rows) {
          const productId = bySku.get(sku)
          if (!productId) {
            unknown.push(sku)
            continue
          }
          if (!priceListId) {
            await req.payload.update({
              collection: 'products',
              id: productId,
              data: { basePrice: price },
              req,
              overrideAccess: true,
            })
            updated++
            continue
          }
          const existing = await req.payload.find({
            collection: 'prices',
            where: { priceList: { equals: priceListId }, product: { equals: productId } },
            limit: 1,
            depth: 0,
            req,
            overrideAccess: true,
          })
          if (existing.docs[0]) {
            await req.payload.update({
              collection: 'prices',
              id: existing.docs[0].id,
              data: { price },
              req,
              overrideAccess: true,
            })
            updated++
          } else {
            await req.payload.create({
              collection: 'prices',
              data: { priceList: priceListId, product: productId, price },
              req,
              overrideAccess: true,
            })
            created++
          }
        }

        data.summary = `${created + updated} prices saved (${created} new, ${updated} updated), ${unknown.length} unknown codes, ${errors.length} bad rows.`
        const details: string[] = []
        if (unknown.length) details.push(`Product codes not found in the catalogue:\n${unknown.join(', ')}`)
        if (errors.length) details.push(`Rows skipped:\n${errors.join('\n')}`)
        data.details = details.join('\n\n')
        return data
      },
    ],
  },
  fields: [
    {
      name: 'priceList',
      type: 'relationship',
      relationTo: 'price-lists',
      admin: { description: 'Leave empty to update the base price of each product.' },
    },
    { name: 'summary', type: 'text', admin: { readOnly: true } },
    { name: 'details', type: 'textarea', admin: { readOnly: true } },
  ],
}
