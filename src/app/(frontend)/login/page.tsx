import Link from 'next/link'
import { redirect } from 'next/navigation'
import { LoginForm } from '@/components/Forms'
import { getCustomer } from '@/lib/payload'

export const metadata = { title: 'Customer account' }
export const dynamic = 'force-dynamic'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next } = await searchParams
  if (await getCustomer()) redirect('/account')
  return (
    <section>
      <div className="panel narrow login-panel">
        <h1 style={{ marginTop: 0 }}>Customer account</h1>
        <p className="muted">Log in to see your prices and send orders.</p>
        <LoginForm next={next} />
        <p className="muted">
          No account yet? <Link href="/#join"><u>Become a customer</u></Link>. Forgot your password?
          Contact your Fortimer sales manager.
        </p>
      </div>
    </section>
  )
}
