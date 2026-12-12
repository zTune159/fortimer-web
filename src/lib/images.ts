import type { CSSProperties } from 'react'

/**
 * Placeholder stock photos (Unsplash licence) until Fortimer's own photos are uploaded.
 * Used as CSS backgrounds so a blocked or missing image simply falls back to colour.
 */
const unsplash = (id: string, w = 1200) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`

export const PHOTOS = {
  fishMarket: '1507991426709-5bbee2c6a189',
  fishOnIce: '1634932515818-7f9292c4e149',
  salmon: '1559058789-672da06263d8',
  salmonBoard: '1499125562588-29fb8a56b5d5',
  shrimpIce: '1548587468-971ebe4c8c3b',
  shrimpPlatter: '1559737558-2f5a35f4523b',
  beef: '1603048297172-c92544798d5a',
  meatBoard: '1607623814075-e51df1bdc82f',
  steaks: '1690983330536-3b0089d07cf9',
  pork: '1628268909376-e8c44bb3153f',
  lamb: '1602470520998-f4a52199a3d6',
  chicken: '1587593810167-a84920ea0781',
  sushi: '1553621042-f6e147245754',
  chef: '1600565193348-f74bd3c7ccdf',
  kitchen: '1577219491135-ce391730fb2c',
  truck: '1616432043562-3671ea2e5242',
} as const

export type PhotoKey = keyof typeof PHOTOS

export function photoUrl(key: PhotoKey, w = 1200): string {
  return unsplash(PHOTOS[key], w)
}

/** CSS background for a photo, with a colour underneath in case it doesn't load. */
export function photoBg(key: PhotoKey, w = 1200, tint = '#1d3a3f'): CSSProperties {
  return { backgroundImage: `url("${photoUrl(key, w)}")`, backgroundColor: tint }
}

export function categoryPhoto(category = '', name = ''): PhotoKey {
  const s = `${category} ${name}`.toLowerCase()
  if (/shrimp|prawn|squid|octopus|seafood|mussel/.test(s)) return 'shrimpIce'
  if (/sushi|nori|masago|tobiko|wasabi|ginger|rice/.test(s)) return 'sushi'
  if (/frozen fish|cod|pollock|tuna/.test(s)) return 'fishOnIce'
  if (/fish|salmon|bream|zander|pike/.test(s)) return 'salmon'
  if (/chicken|poultry|duck|turkey/.test(s)) return 'chicken'
  if (/lamb/.test(s)) return 'lamb'
  if (/pork/.test(s)) return 'pork'
  if (/beef|veal|meat/.test(s)) return 'beef'
  return 'meatBoard'
}
