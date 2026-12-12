import { cookies } from 'next/headers'

/**
 * Design preview: the site ships three structurally different directions so Fortimer can pick one.
 * The choice is kept in a cookie (set by /design?d=…). Once a design is chosen, delete the other
 * two (their components in src/components/designs and CSS blocks) and this switch.
 */
export const DESIGNS = {
  desk: { name: 'Order desk', note: 'App-style ordering, like Choco or Rekki' },
  story: { name: 'Provenance', note: 'Photo-led editorial, like premium seafood suppliers' },
  market: { name: 'Wholesale market', note: 'Search-first webshop, like METRO or Bidfood' },
} as const

export type DesignKey = keyof typeof DESIGNS

export const DEFAULT_DESIGN: DesignKey = 'desk'

export function isDesign(value: unknown): value is DesignKey {
  return typeof value === 'string' && value in DESIGNS
}

export async function getDesign(): Promise<DesignKey> {
  const value = (await cookies()).get('design')?.value
  return isDesign(value) ? value : DEFAULT_DESIGN
}
