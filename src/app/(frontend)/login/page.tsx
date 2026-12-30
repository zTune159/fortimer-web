import Link from 'next/link'
import { redirect } from 'next/navigation'
import { CutDrawing } from '@/components/CutDrawing'
import { LoginForm } from '@/components/Forms'
import { getCustomer } from '@/lib/payload'

export const metadata = { title: 'Log in' }
export const dynamic = 'force-dynamic'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next } = await searchParams
  if (await getCustomer()) redirect('/account')
  return (
    <section className="login tone-chilled">
      <div className="login-art">
        <CutDrawing drawing="salmon" />
      </div>
      <div className="login-form">
        <h1>Log in</h1>
        <p>See your own prices, send orders and download invoices.</p>
        <LoginForm next={next} />
        <p>
          No account yet? <Link href="/#join">Become a customer</Link>. Forgot your password? Ask your Fortimer sales
          manager.
        </p>
      </div>
    </section>
  )
}
