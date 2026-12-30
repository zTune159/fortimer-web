import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ThreeUICheck } from '@/components/ThreeUICheck'

export const metadata: Metadata = { title: 'ThreeUI check' }

// Shows that ThreeUI is installed and rendering. Development only: a 404 on the live site.
export default function ThreeUICheckPage() {
  if (process.env.NODE_ENV === 'production') notFound()
  return (
    <section>
      <h1>ThreeUI check</h1>
      <ThreeUICheck />
    </section>
  )
}
