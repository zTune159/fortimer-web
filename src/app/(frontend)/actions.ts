'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { getCustomer, getPayloadClient } from '@/lib/payload'
import { readCart, writeCart } from '@/lib/cart'
import { getClientPrices } from '@/lib/pricing'
import { notifyStaff } from '@/lib/notify'

export type FormState = { ok?: boolean; error?: string; message?: string }

const str = (fd: FormData, key: string, max = 500) =>
  String(fd.get(key) ?? '')
    .trim()
    .slice(0, max)

/* ---------- Become a customer ---------- */

export async function applyAction(_prev: FormState, fd: FormData): Promise<FormState> {
  if (str(fd, 'website')) return { ok: true, message: 'Thank you!' } // honeypot
  const data = {
    company: str(fd, 'company', 200),
    regCode: str(fd, 'regCode', 50),
    contactName: str(fd, 'contactName', 200),
    email: str(fd, 'email', 200),
    phone: str(fd, 'phone', 50),
    city: str(fd, 'city', 100),
    message: str(fd, 'message', 3000),
  }
  if (!data.company || !data.contactName || !/^\S+@\S+\.\S+$/.test(data.email)) {
    return { error: 'Please fill in company, contact name and a valid email.' }
  }
  const payload = await getPayloadClient()
  await payload.create({ collection: 'leads', data, overrideAccess: true })
  await notifyStaff(
    payload,
    `New client application: ${data.company}`,
    Object.entries(data)
      .map(([k, v]) => `${k}: ${v}`)
      .join('\n'),
  )
  return { ok: true, message: 'Thank you! Our sales team will contact you shortly.' }
}

/* ---------- Login / logout ---------- */

export async function loginAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, 'email', 200)
  const password = String(fd.get('password') ?? '')
  const next = str(fd, 'next', 200)
  const payload = await getPayloadClient()
  let token: string | undefined
  let exp: number | undefined
  try {
    const result = await payload.login({ collection: 'customers', data: { email, password } })
    token = result.token
    exp = result.exp
  } catch (err) {
    const msg = err instanceof Error ? err.message : ''
    return {
      error: msg.includes('approval')
        ? msg
        : 'Email or password is incorrect. Contact us if you need help.',
    }
  }
  if (!token) return { error: 'Could not log in.' }
  ;(await cookies()).set(`${payload.config.cookiePrefix}-token`, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: exp ? new Date(exp * 1000) : undefined,
  })
  redirect(next.startsWith('/') && !next.startsWith('//') ? next : '/account')
}

export async function logoutAction() {
  const payload = await getPayloadClient()
  ;(await cookies()).delete(`${payload.config.cookiePrefix}-token`)
  redirect('/')
}

/* ---------- Cart ---------- */

export async function addToCartAction(fd: FormData) {
  const id = str(fd, 'productId', 20)
  const qty = Math.max(1, Math.min(9999, Number(fd.get('quantity') ?? 1) || 1))
  if (!/^\d+$/.test(id)) return
  const cart = await readCart()
  cart[id] = Math.min(9999, (cart[id] ?? 0) + qty)
  await writeCart(cart)
  revalidatePath('/', 'layout')
}

export async function updateCartAction(fd: FormData) {
  const cart = await readCart()
  for (const [key, value] of fd.entries()) {
    const m = key.match(/^qty-(\d+)$/)
    if (!m) continue
    const n = Number(value)
    if (!Number.isFinite(n) || n <= 0) delete cart[m[1]]
    else cart[m[1]] = Math.min(9999, n)
  }
  const remove = str(fd, 'remove', 20)
  if (remove) delete cart[remove]
  await writeCart(cart)
  revalidatePath('/cart')
}

export async function placeOrderAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const customer = await getCustomer()
  if (!customer) redirect('/login?next=/cart')

  const cart = await readCart()
  const ids = Object.keys(cart).map(Number)
  if (!ids.length) return { error: 'Your cart is empty.' }

  const deliveryDate = str(fd, 'deliveryDate', 10)
  const today = new Date().toISOString().slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deliveryDate) || deliveryDate < today) {
    return { error: 'Please choose a delivery date from today onwards.' }
  }

  const payload = await getPayloadClient()
  const { docs: products } = await payload.find({
    collection: 'products',
    where: { id: { in: ids }, published: { equals: true } },
    limit: ids.length,
    depth: 0,
    overrideAccess: true,
  })
  if (!products.length) return { error: 'The products in your cart are no longer available.' }
  const prices = await getClientPrices(customer, products.map((p) => p.id))

  const order = await payload.create({
    collection: 'orders',
    overrideAccess: true,
    data: {
      customer: customer.id,
      status: 'requested',
      deliveryDate,
      comment: str(fd, 'comment', 2000),
      items: products.map((p) => ({
        product: p.id,
        sku: p.sku,
        name: p.name,
        packSize: p.packSize ?? '',
        unit: p.unit ?? 'pack',
        quantity: cart[String(p.id)],
        unitPrice: prices.get(p.id) ?? null,
      })),
    },
  })
  await writeCart({})
  await notifyStaff(
    payload,
    `New order request ${order.orderNumber} from ${customer.company}`,
    [
      `Client: ${customer.company} (${customer.email})`,
      `Delivery date: ${deliveryDate}`,
      `Comment: ${order.comment || '-'}`,
      '',
      ...order.items.map((i) => `${i.quantity} × ${i.sku} ${i.name} ${i.packSize ?? ''}`),
      '',
      `Total excl. VAT: €${order.total ?? 0}${order.hasUnpricedItems ? ' (some items have no price)' : ''}`,
    ].join('\n'),
  )
  redirect(`/account?placed=${encodeURIComponent(order.orderNumber ?? '')}`)
}
