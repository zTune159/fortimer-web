import cuts from './cuts.json'

/** Names, sizes and label positions of the drawings in public/cuts.svg (see scripts/draw_cuts.py). */
export type LabelAt = [x: number, y: number, size?: number]
export type Drawing = {
  viewBox: number[]
  layers: string[]
  parts: Record<string, LabelAt>
  /** Where to write "whole", on drawings of animals that are also sold whole. */
  whole?: LabelAt
  /** Where to write the name of a cut that is on the legs, once for each leg. */
  legs?: Record<string, LabelAt[]>
}
export type DrawingKey = keyof typeof cuts.drawings

export const DRAWINGS = cuts.drawings as unknown as Record<DrawingKey, Drawing>
export const cutsHref = (id: string) => `/cuts.svg?v=${cuts.version}#${id}`

/** Each category has its own colours, set in styles.css as .tone-<name>. First match wins. */
const TONES: [RegExp, string][] = [
  [/duck|turkey|goose|poultry/, 'poultry'],
  [/game|rabbit|venison/, 'game'],
  [/sauce|\boils?\b|canned/, 'sauces'],
  [/noodle|fries|frozen foods/, 'noodles'],
  [/\broe\b|caviar/, 'roe'],
  [/pork/, 'pork'],
  [/beef|veal/, 'beef'],
  [/lamb|mutton/, 'lamb'],
  [/chicken/, 'chicken'],
  [/chilled|fresh/, 'chilled'],
  [/seafood|shellfish|shrimp/, 'seafood'],
  [/sushi/, 'sushi'],
  [/fish/, 'frozen'],
]
export const categoryTone = (category = '') =>
  TONES.find(([re]) => re.test(category.toLowerCase()))?.[1] ?? 'other'

const BY_TONE: Record<string, DrawingKey> = {
  pork: 'pig',
  beef: 'cow',
  lamb: 'lamb',
  chicken: 'chicken',
  poultry: 'duck',
  game: 'deer',
  frozen: 'cod',
  chilled: 'salmon',
  seafood: 'shrimp',
  roe: 'ikura',
  sushi: 'nori',
  sauces: 'soy',
  noodles: 'noodles',
}
// A mixed shelf, where a product with no drawing of its own should get a plain box.
const MIXED = ['sushi', 'noodles']
export const categoryDrawing = (category = ''): DrawingKey =>
  BY_TONE[categoryTone(category)] ?? 'box'

// First match wins: prepared foods, then sea, then land.
const BY_NAME: [RegExp, DrawingKey][] = [
  [/chunks in/, 'tin'],
  [
    /ice cream|chopstick|rolling mat|powder|\bmix\b|breadcrumb|panko|sesame seeds|hondashi|dashinomoto|tofu|cheese/,
    'box',
  ],
  [/mayonnaise/, 'mayo'],
  [/dressing|citrus seasoning/, 'dressing'],
  [/vinegar|mirin/, 'vinegar'],
  [/\boil\b/, 'oil'],
  [/chilli sauce|kimchi/, 'chilli'],
  [/miso|bean and garlic sauce/, 'miso'],
  [/soy sauce/, 'soy'],
  [/sauce|soup base/, 'sauce'],
  [/\bink\b/, 'bottle'],
  [/gyoza|dumpling|samosa/, 'dumpling'],
  [/fries/, 'fries'],
  [/noodle/, 'noodles'],
  [/edamame/, 'edamame'],
  [/mushroom/, 'mushroom'],
  [/nori|soy sheet/, 'nori'],
  [/wakame|konbu|kaiso|seaweed/, 'seaweed'],
  [/ginger/, 'ginger'],
  [/\brice\b/, 'rice'],
  [/masago/, 'masago'],
  [/ikura|(salmon|trout) roe/, 'ikura'],
  [/tobiko|\broe\b|caviar/, 'tobiko'],
  [/lobster|langoustine|crayfish/, 'lobster'],
  [/crab/, 'crab'],
  [/oyster(?! blade)/, 'oyster'],
  [/mussel/, 'mussel'],
  [/scallop|clam|cockle/, 'scallop'],
  [/shrimp|prawn|gamba|\bebi\b/, 'shrimp'],
  [/squid|calamari|cuttlefish/, 'squid'],
  [/octopus/, 'octopus'],
  [/\beel\b|unagi/, 'eel'],
  [/halibut|flounder|\bsole\b|turbot|plaice/, 'flatfish'],
  [/herring|sardine|smelt|mackerel|milkfish/, 'herring'],
  [/tuna|hamachi|yellowtail|shark|butterfish/, 'tuna'],
  [/bream|sea bass|tilapia|dorad|redfish|mullet|pangasius/, 'bream'],
  [/perch|zander|\bpike\b|ruffe/, 'zander'],
  [/salmon|trout|\bchar\b|whitefish/, 'salmon'],
  [/\bcod\b|pollock|haddock|hake|saithe|burbot/, 'cod'],
  [/pork|\bham\b|bacon|boar/, 'pig'],
  [/lamb|mutton/, 'lamb'],
  [/beef|veal|wagyu|t-bone/, 'cow'],
  [/venison|deer/, 'deer'],
  [/rabbit|\bhare\b/, 'rabbit'],
  [/duck|goose|foie gras/, 'duck'],
  [/chicken|turkey|guinea|grouse|partridge|pigeon/, 'chicken'],
  [/snail|frog/, 'box'],
]

// Longer names first, so "tenderloin" is not read as "loin". For each word, the parts that can
// answer it: the first one the drawing has, or all of them when `every` is set.
const CUTS: { word: RegExp; parts: string[]; every?: boolean }[] = [
  { word: /t-bone/, parts: ['striploin', 'tenderloin'], every: true },
  { word: /chuck|oyster blade/, parts: ['chuck'] },
  { word: /tenderloin/, parts: ['tenderloin', 'loin'] },
  { word: /striploin|sirloin/, parts: ['striploin', 'loin'] },
  { word: /entrec|rib-?eye/, parts: ['ribeye', 'loin'] },
  { word: /shoulder/, parts: ['shoulder', 'chuck'] },
  { word: /neck/, parts: ['neck'] },
  { word: /rack|cutlet/, parts: ['rack', 'loin'] },
  { word: /brisket/, parts: ['brisket'] },
  { word: /breast|supreme/, parts: ['breast'] },
  { word: /flank/, parts: ['flank', 'belly'] },
  { word: /belly|skirt|\bribs\b/, parts: ['belly', 'plate', 'breast'] },
  { word: /shank|knuckle|ossobuco/, parts: ['shank', 'knuckle'] },
  { word: /drumstick/, parts: ['drumstick'] },
  { word: /thigh/, parts: ['thigh', 'leg'] },
  { word: /wing/, parts: ['wing'] },
  { word: /rump|picanha|tri-tip/, parts: ['rump', 'leg'] },
  { word: /topside|round|outside flat|hind leg/, parts: ['round', 'leg', 'ham'] },
  { word: /\blegs?\b/, parts: ['leg', 'ham', 'round', 'thigh', 'drumstick'] },
  { word: /tube|ring/, parts: ['tube'] },
  { word: /tails?\b/, parts: ['tail'] },
  { word: /saku|loin/, parts: ['loin'] },
  { word: /fillet/, parts: ['loin', 'belly', 'body'], every: true },
]

// Trade names, where they differ from the part's key: the words the product names use.
const CUT_NAMES: Partial<Record<DrawingKey, Record<string, string>>> = {
  cow: { round: 'hind leg' },
  pig: { ham: 'leg', knuckle: 'shank' },
  bream: { body: 'fillet' },
  shrimp: { tail: 'tails' },
  crab: { leg: 'legs' },
  squid: { tube: 'tubes' },
}

export type Piece = { parts: string[]; entire: boolean }
export type ChartLabel = Piece & { text: string; at: LabelAt; legs?: LabelAt[] }

/** The names to write on a drawing: the cuts and forms that the given products come in. */
export function chartLabels(drawing: DrawingKey, products: Piece[]): ChartLabel[] {
  const d = DRAWINGS[drawing]
  const all = Object.keys(d.parts)
  const labels: ChartLabel[] = []
  for (const part of all) {
    // A whole crab or a pack of octopus says nothing about its parts.
    if (all.length < 2 || !products.some((p) => p.parts.length === 1 && p.parts[0] === part)) continue
    labels.push({
      text: CUT_NAMES[drawing]?.[part] ?? part,
      at: d.parts[part],
      legs: d.legs?.[part],
      parts: [part],
      entire: false,
    })
  }
  // A fish fillet is the loin and the belly in one piece.
  const fillet = ['loin', 'belly']
  if (products.some((p) => p.parts.length === 2 && fillet.every((n) => p.parts.includes(n))) && all.includes('belly'))
    labels.push({ text: 'fillet', at: d.parts.belly, parts: fillet, entire: false })
  const tail = drawing === 'shrimp' && products.some((p) => !p.entire)
  if (tail) labels.push({ text: 'tails', at: d.parts.tail, parts: ['tail'], entire: false })
  if (d.whole && products.some((p) => p.entire))
    labels.push({ text: 'whole', at: d.whole, parts: all, entire: true })
  return labels
}

// What the drawings are called where a category has more than one of them.
const KIND_NAMES: Partial<Record<DrawingKey, string>> = {
  cow: 'Beef',
  pig: 'Pork',
  lamb: 'Lamb',
  chicken: 'Chicken',
  duck: 'Duck & goose',
  deer: 'Venison',
  rabbit: 'Rabbit',
  salmon: 'Salmon & trout',
  cod: 'Cod & hake',
  tuna: 'Tuna',
  bream: 'Sea bass & bream',
  zander: 'Pike-perch',
  flatfish: 'Halibut & sole',
  herring: 'Herring & sardines',
  eel: 'Eel',
  shrimp: 'Shrimp',
  squid: 'Squid & cuttlefish',
  octopus: 'Octopus',
  crab: 'Crab',
  lobster: 'Lobster & crayfish',
  scallop: 'Scallops & clams',
  mussel: 'Mussels',
  oyster: 'Oysters',
  tobiko: 'Tobiko & whitefish roe',
  masago: 'Masago roe',
  ikura: 'Salmon & trout roe',
  nori: 'Nori',
  rice: 'Rice',
  ginger: 'Ginger',
  seaweed: 'Seaweed',
  edamame: 'Edamame',
  mushroom: 'Mushrooms',
  noodles: 'Noodles',
  fries: 'Fries',
  dumpling: 'Dumplings',
  soy: 'Soy sauce',
  sauce: 'Cooking sauces',
  chilli: 'Chilli & kimchi',
  mayo: 'Mayonnaise',
  dressing: 'Dressings',
  vinegar: 'Vinegar & mirin',
  oil: 'Oils',
  miso: 'Miso & pastes',
  tin: 'Canned tuna',
  bottle: 'Squid ink',
  box: 'Other',
}
// One drawing stands for several species, and which ones depends on the category.
const KINDS_IN: Record<string, Partial<Record<DrawingKey, string>>> = {
  poultry: { chicken: 'Turkey & guinea fowl' },
  game: { chicken: 'Game birds', duck: 'Wild duck', pig: 'Wild boar' },
  frozen: {
    cod: 'Cod & hake',
    tuna: 'Tuna & butterfish',
    bream: 'Sea bass & tilapia',
    zander: 'Perch & pike',
  },
  chilled: { cod: 'Cod & burbot', herring: 'Sardines' },
  sushi: { bream: 'Tilapia & sea bass', herring: 'Mackerel', scallop: 'Surf clams' },
}
export const kindName = (drawing: DrawingKey, tone: string) =>
  KINDS_IN[tone]?.[drawing] ?? KIND_NAMES[drawing] ?? drawing

/** The drawing for a product, which parts of it the product is, and whether that is the entire animal. */
export function productDrawing(
  name = '',
  category = '',
): { drawing: DrawingKey; parts: string[]; entire: boolean } {
  const n = name.toLowerCase()
  const tone = categoryTone(category)
  const drawing =
    BY_NAME.find(([re]) => re.test(n))?.[1] ??
    (MIXED.includes(tone) ? 'box' : categoryDrawing(category))
  const available = Object.keys(DRAWINGS[drawing].parts)
  for (const { word, parts, every } of CUTS) {
    if (!word.test(n)) continue
    const found = parts.filter((p) => available.includes(p))
    if (!found.length) continue
    // Whole chicken legs are thigh and drumstick together.
    const all = every || (found[0] === 'thigh' && found.includes('drumstick'))
    return { drawing, parts: all ? found : found.slice(0, 1), entire: false }
  }
  return {
    drawing,
    parts: available,
    entire: /\bwhole\b|\blive\b|gutted/.test(n) && !/headless|shell/.test(n),
  }
}
