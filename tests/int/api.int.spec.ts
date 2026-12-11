import ExcelJS from 'exceljs'
import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { parsePriceSheet } from '@/lib/parsePriceSheet'

import { describe, it, beforeAll, afterAll, expect } from 'vitest'

let payload: Payload

async function makeXlsx(rows: (string | number)[][]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet('Prices')
  rows.forEach((r) => ws.addRow(r))
  return Buffer.from(await wb.xlsx.writeBuffer())
}

describe('price sheet parser', () => {
  it('finds the header row below a title and reads comma decimals', async () => {
    const file = await makeXlsx([
      ['Fortimer price list 2026'],
      [],
      ['Code', 'Product', 'Price'],
      ['S-701', 'Shrimp', '6,40'],
      ['S-702', 'Shrimp cooked', 8.1],
      ['', '', ''],
      ['X-1', 'Bad', 'abc'],
    ])
    const { rows, errors } = await parsePriceSheet(file, 'prices.xlsx')
    expect(rows).toEqual([
      { sku: 'S-701', price: 6.4, row: 4 },
      { sku: 'S-702', price: 8.1, row: 5 },
    ])
    expect(errors).toHaveLength(1)
  })

  it('reads semicolon CSV', async () => {
    const csv = Buffer.from('SKU;Price\nC-401;9,10\n')
    const { rows } = await parsePriceSheet(csv, 'prices.csv')
    expect(rows).toEqual([{ sku: 'C-401', price: 9.1, row: 2 }])
  })

  it('explains a missing header', async () => {
    const { rows, errors } = await parsePriceSheet(await makeXlsx([['a', 'b']]), 'x.xlsx')
    expect(rows).toHaveLength(0)
    expect(errors[0]).toMatch(/SKU/)
  })
})

describe('price import', () => {
  let priceListId: number
  let productId: number

  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    const cat = await payload.create({ collection: 'categories', data: { name: 'Test import cat' } })
    const product = await payload.create({
      collection: 'products',
      data: { sku: 'TEST-IMP-1', name: 'Import test product', category: cat.id, basePrice: 1 },
    })
    productId = product.id
    const list = await payload.create({ collection: 'price-lists', data: { name: 'Import test list' } })
    priceListId = list.id
  })

  afterAll(async () => {
    await payload.delete({ collection: 'prices', where: { priceList: { equals: priceListId } } })
    await payload.delete({ collection: 'price-imports', where: { priceList: { equals: priceListId } } })
    await payload.delete({ collection: 'price-lists', id: priceListId })
    await payload.delete({ collection: 'products', id: productId })
    await payload.delete({ collection: 'categories', where: { name: { equals: 'Test import cat' } } })
  })

  it('writes client prices and reports unknown codes', async () => {
    const data = await makeXlsx([
      ['SKU', 'Price'],
      ['TEST-IMP-1', 4.25],
      ['NOPE-999', 3],
    ])
    const mimetype = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    const doc = await payload.create({
      overrideAccess: true,
      collection: 'price-imports',
      data: { priceList: priceListId },
      file: { data, mimetype, name: 'test-import.xlsx', size: data.length },
    })
    expect(doc.summary).toMatch(/^1 prices saved \(1 new, 0 updated\), 1 unknown codes/)
    expect(doc.details).toContain('NOPE-999')

    const { docs } = await payload.find({
      collection: 'prices',
      where: { priceList: { equals: priceListId } },
      depth: 0,
    })
    expect(docs.map((d) => d.price)).toEqual([4.25])

    // A second import updates instead of duplicating.
    const again = await makeXlsx([
      ['SKU', 'Price'],
      ['TEST-IMP-1', 4.5],
    ])
    const doc2 = await payload.create({
      collection: 'price-imports',
      data: { priceList: priceListId },
      file: { data: again, mimetype, name: 'test-import-2.xlsx', size: again.length },
    })
    expect(doc2.summary).toMatch(/1 updated/)
  })
})
