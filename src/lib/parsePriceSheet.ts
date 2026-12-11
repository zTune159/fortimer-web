import ExcelJS from 'exceljs'

export type PriceRow = { sku: string; price: number; row: number }
export type ParseResult = { rows: PriceRow[]; errors: string[] }

const SKU_HEADERS = ['sku', 'code', 'product code', 'item code', 'kood', 'tootekood', 'артикул', 'код']
const PRICE_HEADERS = ['price', 'hind', 'цена', 'net price', 'price excl vat', 'unit price']

const norm = (v: unknown): string =>
  String(v ?? '')
    .trim()
    .toLowerCase()
    .replace(/[.:()€%]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

const cellText = (v: ExcelJS.CellValue): string => {
  if (v == null) return ''
  if (typeof v === 'object') {
    if ('result' in v) return String(v.result ?? '')
    if ('richText' in v) return v.richText.map((r) => r.text).join('')
    if ('text' in v) return String(v.text)
  }
  return String(v)
}

export const toNumber = (raw: string): number | null => {
  const s = raw.replace(/\s|€/g, '').replace(',', '.')
  if (!s) return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

/**
 * Reads the first worksheet of an .xlsx (or a .csv) file. Finds the header row by looking for
 * a product-code column and a price column in the first 20 rows.
 */
export async function parsePriceSheet(data: Buffer, filename: string): Promise<ParseResult> {
  const wb = new ExcelJS.Workbook()
  let grid: string[][] = []
  if (/\.csv$/i.test(filename)) {
    const text = data.toString('utf8').replace(/^﻿/, '')
    const delim = (text.split('\n')[0].match(/;/g)?.length ?? 0) > 0 ? ';' : ','
    grid = text
      .split(/\r?\n/)
      .map((line) => line.split(delim).map((c) => c.replace(/^"|"$/g, '')))
  } else {
    // exceljs' types expect an older Buffer type; the runtime value is fine.
    await wb.xlsx.load(data as unknown as ArrayBuffer)
    const ws = wb.worksheets[0]
    if (!ws) return { rows: [], errors: ['The file has no worksheets.'] }
    ws.eachRow({ includeEmpty: true }, (row, rowNumber) => {
      const values = row.values as ExcelJS.CellValue[]
      grid[rowNumber - 1] = values.slice(1).map(cellText)
    })
    grid = Array.from(grid, (r) => r ?? [])
  }

  let headerIdx = -1
  let skuCol = -1
  let priceCol = -1
  for (let i = 0; i < Math.min(grid.length, 20); i++) {
    const cells = grid[i].map(norm)
    const s = cells.findIndex((c) => SKU_HEADERS.includes(c))
    const p = cells.findIndex((c) => PRICE_HEADERS.includes(c))
    if (s >= 0 && p >= 0) {
      headerIdx = i
      skuCol = s
      priceCol = p
      break
    }
  }
  if (headerIdx < 0) {
    return {
      rows: [],
      errors: [
        'Could not find the header row. The sheet needs a column named "SKU" (or "Code") and a column named "Price".',
      ],
    }
  }

  const rows: PriceRow[] = []
  const errors: string[] = []
  for (let i = headerIdx + 1; i < grid.length; i++) {
    const sku = (grid[i][skuCol] ?? '').trim()
    const rawPrice = (grid[i][priceCol] ?? '').trim()
    if (!sku && !rawPrice) continue
    const price = toNumber(rawPrice)
    if (!sku) {
      errors.push(`Row ${i + 1}: missing product code.`)
    } else if (price == null || price < 0) {
      errors.push(`Row ${i + 1} (${sku}): "${rawPrice}" is not a valid price.`)
    } else {
      rows.push({ sku, price: Math.round(price * 10000) / 10000, row: i + 1 })
    }
  }
  return { rows, errors }
}
