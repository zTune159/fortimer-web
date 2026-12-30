import cuts from './cuts.json'

/** Names, sizes and label positions of the drawings in public/cuts.svg (see scripts/draw_cuts.py). */
export type Drawing = { viewBox: number[]; layers: string[]; parts: Record<string, number[]> }
export type DrawingKey = keyof typeof cuts.drawings

export const DRAWINGS = cuts.drawings as unknown as Record<DrawingKey, Drawing>
export const cutsHref = (id: string) => `/cuts.svg?v=${cuts.version}#${id}`

/** Each category has its own colours, set in styles.css as .tone-<name>. */
export function categoryTone(category = ''): string {
  const s = category.toLowerCase()
  if (/pork/.test(s)) return 'pork'
  if (/beef|veal/.test(s)) return 'beef'
  if (/lamb|mutton/.test(s)) return 'lamb'
  if (/chicken|poultry|duck|turkey/.test(s)) return 'chicken'
  if (/chilled|fresh/.test(s)) return 'chilled'
  if (/seafood|shellfish|shrimp/.test(s)) return 'seafood'
  if (/sushi/.test(s)) return 'sushi'
  if (/fish/.test(s)) return 'frozen'
  return 'other'
}

// First match wins, product name before category.
const BY_NAME: [RegExp, DrawingKey][] = [
  [/masago/, 'masago'],
  [/tobiko|\broe\b|caviar/, 'tobiko'],
  [/nori/, 'nori'],
  [/ginger/, 'ginger'],
  [/\brice\b/, 'rice'],
  [/shrimp|prawn|langoustine/, 'shrimp'],
  [/squid|calamari/, 'squid'],
  [/octopus/, 'octopus'],
  [/salmon|trout/, 'salmon'],
  [/\bcod\b|pollock|haddock|hake/, 'cod'],
  [/tuna/, 'tuna'],
  [/bream|sea bass|tilapia|dorado/, 'bream'],
  [/zander|perch|pike/, 'zander'],
  [/pork|\bham\b|bacon/, 'pig'],
  [/beef|veal/, 'cow'],
  [/lamb|mutton/, 'lamb'],
  [/chicken/, 'chicken'],
]
const BY_TONE: Record<string, DrawingKey> = {
  pork: 'pig',
  beef: 'cow',
  lamb: 'lamb',
  chicken: 'chicken',
  frozen: 'cod',
  chilled: 'salmon',
  seafood: 'shrimp',
  sushi: 'nori',
}
export const categoryDrawing = (category = ''): DrawingKey => BY_TONE[categoryTone(category)] ?? 'box'

// Longer names first, so "tenderloin" is not read as "loin".
const CUTS: [RegExp, string[]][] = [
  [/tenderloin/, ['tenderloin']],
  [/striploin|sirloin/, ['striploin', 'loin']],
  [/entrec|rib-?eye/, ['ribeye', 'loin']],
  [/rack|cutlet/, ['rack']],
  [/shoulder|chuck/, ['shoulder', 'chuck']],
  [/brisket|breast/, ['brisket', 'breast']],
  [/belly|flank/, ['belly', 'flank']],
  [/shank|knuckle/, ['shank', 'knuckle']],
  [/drumstick/, ['drumstick']],
  [/\bleg\b|\bham\b|topside|round/, ['leg', 'ham', 'round', 'thigh']],
  [/thigh/, ['thigh']],
  [/wing/, ['wing']],
  [/rump/, ['rump']],
  [/neck/, ['neck']],
  [/tail/, ['tail']],
  [/tube/, ['tube']],
  [/saku|loin/, ['loin']],
  [/fillet/, ['loin', 'belly', 'body']],
]

/** The drawing for a product, and which parts of it the product is. */
export function productDrawing(name = '', category = ''): { drawing: DrawingKey; parts: string[] } {
  const n = name.toLowerCase()
  const drawing = BY_NAME.find(([re]) => re.test(n))?.[1] ?? categoryDrawing(category)
  const available = Object.keys(DRAWINGS[drawing].parts)
  for (const [re, names] of CUTS) {
    if (!re.test(n)) continue
    const parts = names.filter((p) => available.includes(p))
    // A fillet is both sides of the fish; any other word means one cut.
    if (parts.length) return { drawing, parts: names.includes('body') ? parts : parts.slice(0, 1) }
  }
  return { drawing, parts: available }
}

export const PART_LABEL: Record<string, string> = { ribeye: 'entrecôte' }
