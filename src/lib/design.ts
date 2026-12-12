import { cookies } from 'next/headers'

/**
 * Design preview: the site ships three visual directions so Fortimer can pick one.
 * The choice is kept in a cookie (set by /design?d=…). Once a design is chosen,
 * the other two and this switch can be deleted.
 */
export const DESIGNS = {
  harbour: { name: 'Harbour', note: 'Clean and modern' },
  market: { name: 'Market', note: 'Warm and editorial' },
  coldchain: { name: 'Cold chain', note: 'Compact trade tool' },
} as const

export type DesignKey = keyof typeof DESIGNS

export const DEFAULT_DESIGN: DesignKey = 'harbour'

export function isDesign(value: unknown): value is DesignKey {
  return typeof value === 'string' && value in DESIGNS
}

export async function getDesign(): Promise<DesignKey> {
  const value = (await cookies()).get('design')?.value
  return isDesign(value) ? value : DEFAULT_DESIGN
}
