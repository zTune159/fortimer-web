/**
 * Sample data for local development: categories and products from fortimer.ee, a staff user,
 * a demo client with its own price list. Run with: npm run seed
 * Prices are made up for testing only.
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const CATEGORIES = [
  'Pork',
  'Beef',
  'Lamb',
  'Chicken',
  'Frozen fish',
  'Chilled fish',
  'Seafood',
  'Sushi ingredients',
]

// [sku, name, category, packSize, unit, basePrice, badge?]
const PRODUCTS: [string, string, string, string, string, number, ('new' | 'offer')?][] = [
  ['P-101', 'Pork loin, boneless', 'Pork', 'approx. 3 kg', 'kg', 5.9],
  ['P-102', 'Pork shoulder, boneless', 'Pork', 'approx. 4 kg', 'kg', 4.6],
  ['P-103', 'Pork tenderloin', 'Pork', '10 kg box', 'kg', 7.8, 'offer'],
  ['B-201', 'Beef tenderloin', 'Beef', 'approx. 2 kg', 'kg', 34.5],
  ['B-202', 'Beef entrecôte', 'Beef', 'approx. 4 kg', 'kg', 24.9, 'new'],
  ['B-203', 'Beef rump', 'Beef', 'approx. 5 kg', 'kg', 13.4],
  ['L-301', 'Lamb rack, frenched', 'Lamb', 'approx. 0.8 kg', 'kg', 29.0],
  ['L-302', 'Lamb leg, boneless', 'Lamb', 'approx. 2 kg', 'kg', 15.5],
  ['C-401', 'Chicken breast fillet', 'Chicken', '2 kg', 'pack', 9.8],
  ['C-402', 'Chicken wings', 'Chicken', '2.5 kg', 'pack', 6.4],
  ['C-403', 'Whole chicken', 'Chicken', 'approx. 1.4 kg', 'pcs', 4.2],
  ['F-501', 'Cod fillet, skinless', 'Frozen fish', '5 kg box', 'kg', 11.9],
  ['F-502', 'Pollock fillet', 'Frozen fish', '6.8 kg box', 'kg', 5.6],
  ['F-503', 'Tuna loin, saku', 'Frozen fish', 'approx. 1 kg', 'kg', 22.0, 'new'],
  ['F-601', 'Salmon fillet, fresh', 'Chilled fish', 'approx. 1.5 kg', 'kg', 12.9],
  ['F-602', 'Gilthead sea bream, whole', 'Chilled fish', '300–400 g', 'kg', 9.5],
  ['F-603', 'Zander fillet', 'Chilled fish', 'approx. 1 kg', 'kg', 16.8],
  ['S-701', 'Vannamei shrimp ASC 16/20 easy peel', 'Seafood', '750 g net / 1 kg gross', 'pack', 7.5, 'offer'],
  ['S-702', 'Cooked Vannamei shrimp ASC 26/30', 'Seafood', '750 g net', 'pack', 8.5],
  ['S-703', 'Squid tubes', 'Seafood', '1 kg', 'pack', 6.9],
  ['S-704', 'Octopus, whole', 'Seafood', '1–2 kg', 'kg', 14.9],
  ['U-801', 'Nori sheets, gold', 'Sushi ingredients', '100 sheets', 'pack', 8.9],
  ['U-802', 'Sushi rice', 'Sushi ingredients', '10 kg', 'pack', 21.0],
  ['U-803', 'Pickled ginger, pink', 'Sushi ingredients', '1.5 kg', 'pack', 4.9],
  ['U-804', 'Orange masago', 'Sushi ingredients', '500 g', 'pack', 5.1],
  ['U-805', 'Orange tobiko', 'Sushi ingredients', '500 g', 'pack', 14.4, 'new'],
]

const payload = await getPayload({ config })

const catIds = new Map<string, number>()
for (const [i, name] of CATEGORIES.entries()) {
  const existing = await payload.find({ collection: 'categories', where: { name: { equals: name } }, limit: 1 })
  const doc =
    existing.docs[0] ??
    (await payload.create({ collection: 'categories', data: { name, sortOrder: i } }))
  catIds.set(name, doc.id)
}

const productIds = new Map<string, number>()
for (const [sku, name, cat, packSize, unit, basePrice, badge] of PRODUCTS) {
  const existing = await payload.find({ collection: 'products', where: { sku: { equals: sku } }, limit: 1 })
  const data = {
    sku,
    name,
    category: catIds.get(cat)!,
    packSize,
    unit: unit as 'pack' | 'kg' | 'box' | 'pcs',
    basePrice,
    badge: badge ?? null,
    published: true,
    available: sku !== 'F-603',
  }
  const doc = existing.docs[0]
    ? await payload.update({ collection: 'products', id: existing.docs[0].id, data })
    : await payload.create({ collection: 'products', data })
  productIds.set(sku, doc.id)
}

const staffEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@fortimer.test'
const staffPassword = process.env.SEED_ADMIN_PASSWORD ?? 'change-me-admin'
if (!(await payload.find({ collection: 'users', where: { email: { equals: staffEmail } } })).docs.length) {
  await payload.create({ collection: 'users', data: { email: staffEmail, password: staffPassword, name: 'Admin' } })
}

let priceList = (await payload.find({ collection: 'price-lists', where: { name: { equals: 'Demo restaurant' } } })).docs[0]
priceList ??= await payload.create({ collection: 'price-lists', data: { name: 'Demo restaurant' } })
for (const [sku, price] of [
  ['S-701', 6.9],
  ['C-401', 8.9],
  ['F-601', 11.5],
] as const) {
  const product = productIds.get(sku)!
  const existing = await payload.find({
    collection: 'prices',
    where: { priceList: { equals: priceList.id }, product: { equals: product } },
  })
  if (!existing.docs.length) {
    await payload.create({ collection: 'prices', data: { priceList: priceList.id, product, price } })
  }
}

const clientEmail = 'chef@demo-restaurant.test'
if (!(await payload.find({ collection: 'customers', where: { email: { equals: clientEmail } } })).docs.length) {
  await payload.create({
    collection: 'customers',
    data: {
      email: clientEmail,
      password: 'demo-client',
      company: 'Demo Restaurant OÜ',
      contactName: 'Chef Demo',
      approved: true,
      priceList: priceList.id,
    },
  })
}

// Sample invoices for the demo client (minimal placeholder PDFs).
const demoClient = (await payload.find({ collection: 'customers', where: { email: { equals: clientEmail } } })).docs[0]
const samplePdf = (title: string) => {
  const text = `BT /F1 18 Tf 72 720 Td (${title}) Tj ET`
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${text.length} >>\nstream\n${text}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
  let body = '%PDF-1.4\n'
  const offsets: number[] = []
  objs.forEach((o, i) => {
    offsets.push(body.length)
    body += `${i + 1} 0 obj\n${o}\nendobj\n`
  })
  const xref = body.length
  body += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`
  body += offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')
  body += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(body)
}
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString()
const SAMPLE_INVOICES = [
  { invoiceNumber: 'DEMO-1001', type: 'invoice', invoiceDate: daysAgo(45), dueDate: daysAgo(31), amount: 412.5, paidAmount: 412.5 },
  { invoiceNumber: 'DEMO-1002', type: 'invoice', invoiceDate: daysAgo(25), dueDate: daysAgo(11), amount: 286.2, paidAmount: 0 },
  { invoiceNumber: 'DEMO-1003', type: 'credit', invoiceDate: daysAgo(20), dueDate: null, amount: 24.9, paidAmount: 0 },
  { invoiceNumber: 'DEMO-1004', type: 'invoice', invoiceDate: daysAgo(5), dueDate: daysAgo(-9), amount: 530.75, paidAmount: 0 },
] as const
for (const inv of SAMPLE_INVOICES) {
  if ((await payload.find({ collection: 'invoices', where: { invoiceNumber: { equals: inv.invoiceNumber } } })).docs.length) continue
  const data = samplePdf(`Sample invoice ${inv.invoiceNumber}`)
  await payload.create({
    collection: 'invoices',
    data: { ...inv, customer: demoClient.id },
    file: { data, mimetype: 'application/pdf', name: `${inv.invoiceNumber}.pdf`, size: data.length },
  })
}

payload.logger.info(`Seeded. Admin: ${staffEmail} / ${staffPassword}. Client: ${clientEmail} / demo-client`)
process.exit(0)
