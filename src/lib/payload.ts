import 'server-only'
import config from '@payload-config'
import { headers } from 'next/headers'
import { getPayload } from 'payload'
import type { Customer } from '@/payload-types'

export const getPayloadClient = () => getPayload({ config })

/** The logged-in client, or null. Staff logged into the admin are not treated as clients. */
export async function getCustomer(): Promise<Customer | null> {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || user.collection !== 'customers') return null
  return user as Customer & { collection: 'customers' }
}
