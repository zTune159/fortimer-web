import 'server-only'
import { cookies } from 'next/headers'

/** The cart lives in a cookie: { [productId]: quantity }. */
export type Cart = Record<string, number>
const COOKIE = 'fortimer-cart'

export async function readCart(): Promise<Cart> {
  const raw = (await cookies()).get(COOKIE)?.value
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw) as Cart
    const clean: Cart = {}
    for (const [id, qty] of Object.entries(parsed)) {
      const n = Number(qty)
      if (/^\d+$/.test(id) && Number.isFinite(n) && n > 0) clean[id] = Math.min(n, 9999)
    }
    return clean
  } catch {
    return {}
  }
}

export async function writeCart(cart: Cart) {
  ;(await cookies()).set(COOKIE, JSON.stringify(cart), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  })
}

export const cartCount = (cart: Cart) => Object.keys(cart).length
