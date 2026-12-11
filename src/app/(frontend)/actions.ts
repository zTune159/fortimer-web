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

/* ---------- Favourites ---------- */

export async function toggleFavouriteAction(fd: FormData) {
  const id = Number(str(fd, 'productId', 20))
  const back = str(fd, 'back', 300)
  const customer = await getCustomer()
  if (!customer) redirect(`/login?next=${encodeURIComponent(back.startsWith('/') ? back : '/catalog')}`)
  if (!Number.isInteger(id) || id <= 0) return
  const payload = await getPayloadClient()
  const existing = await payload.find({
    collection: 'favourites',
    where: { customer: { equals: customer.id }, product: { equals: id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  if (existing.docs[0]) {
    await payload.delete({ collection: 'favourites', id: existing.docs[0].id, overrideAccess: true })
  } else {
    const product = await payload.find({
      collection: 'products',
      where: { id: { equals: id }, published: { equals: true } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    if (!product.docs[0]) return
    await payload.create({
      collection: 'favourites',
      data: { customer: customer.id, product: id, status: 'new' },
      overrideAccess: true,
    })
  }
  revalidatePath('/', 'layout')
}

/* ---------- Back-in-stock alerts ---------- */

export async function toggleStockAlertAction(fd: FormData) {
  const id = Number(str(fd, 'productId', 20))
  const back = str(fd, 'back', 300)
  const customer = await getCustomer()
  if (!customer) redirect(`/login?next=${encodeURIComponent(back.startsWith('/') ? back : '/catalog')}`)
  if (!Number.isInteger(id) || id <= 0) return
  const payload = await getPayloadClient()
  const existing = await payload.find({
    collection: 'stock-alerts',
    where: { customer: { equals: customer.id }, product: { equals: id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const alert = existing.docs[0]
  if (alert && !alert.notifiedAt) {
    await payload.delete({ collection: 'stock-alerts', id: alert.id, overrideAccess: true })
  } else if (alert) {
    // Already notified once: re-arm it for the next time the product runs out.
    await payload.update({
      collection: 'stock-alerts',
      id: alert.id,
      data: { notifiedAt: null },
      overrideAccess: true,
    })
  } else {
    await payload.create({
      collection: 'stock-alerts',
      data: { customer: customer.id, product: id },
      overrideAccess: true,
    })
  }
  revalidatePath('/', 'layout')
}

/* ---------- Reorder ---------- */

export async function reorderAction(fd: FormData) {
  const customer = await getCustomer()
  if (!customer) redirect('/login?next=/account')
  const orderId = Number(str(fd, 'orderId', 20))
  if (!Number.isInteger(orderId) || orderId <= 0) return
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'orders',
    where: { id: { equals: orderId }, customer: { equals: customer.id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const order = docs[0]
  if (!order) return
  const ids = order.items
    .map((i) => (typeof i.product === 'object' ? i.product?.id : i.product))
    .filter((id): id is number => typeof id === 'number')
  const { docs: live } = await payload.find({
    collection: 'products',
    where: { id: { in: ids }, published: { equals: true } },
    limit: ids.length,
    depth: 0,
    overrideAccess: true,
    select: { available: true },
  })
  const orderable = new Set(live.filter((p) => p.available !== false).map((p) => p.id))
  const cart = await readCart()
  let skipped = 0
  for (const item of order.items) {
    const pid = typeof item.product === 'object' ? item.product?.id : item.product
    if (!pid || !orderable.has(pid)) {
      skipped++
      continue
    }
    cart[String(pid)] = Math.min(9999, (cart[String(pid)] ?? 0) + (item.quantity ?? 1))
  }
  await writeCart(cart)
  redirect(`/cart?reordered=${encodeURIComponent(order.orderNumber ?? '')}&skipped=${skipped}`)
}
