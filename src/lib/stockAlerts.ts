import type { CollectionAfterChangeHook } from 'payload'
import type { Product } from '@/payload-types'

/** When a product goes from out of stock to in stock, email every client waiting for it. */
export const sendBackInStockAlerts: CollectionAfterChangeHook<Product> = async ({
  doc,
  previousDoc,
  operation,
  req,
}) => {
  if (operation !== 'update' || previousDoc?.available !== false || doc.available !== true) return doc
  const { docs: alerts } = await req.payload.find({
    collection: 'stock-alerts',
    where: { product: { equals: doc.id }, notifiedAt: { exists: false } },
    depth: 1,
    limit: 1000,
    req,
    overrideAccess: true,
  })
  const site = process.env.NEXT_PUBLIC_SERVER_URL || ''
  for (const alert of alerts) {
    const customer = typeof alert.customer === 'object' ? alert.customer : null
    if (customer?.email) {
      try {
        await req.payload.sendEmail({
          to: customer.email,
          subject: `Back in stock: ${doc.name}`,
          text: `Hello,\n\n${doc.name} (${doc.sku}) is back in stock at Fortimer.\n\nOrder it here: ${site}/products/${doc.slug}\n\nFortimer · Food for professionals`,
        })
      } catch (err) {
        req.payload.logger.error({ err, msg: `Back-in-stock email failed for ${customer.email}` })
      }
    }
    await req.payload.update({
      collection: 'stock-alerts',
      id: alert.id,
      data: { notifiedAt: new Date().toISOString() },
      req,
      overrideAccess: true,
    })
  }
  return doc
}
