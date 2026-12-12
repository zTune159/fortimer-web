import Link from 'next/link'

export function Logo({ href = '/' }: { href?: string | null }) {
  const inner = (
    <>
      <span className="logo-mark">FORTIMER</span>
      <small>FOOD FOR PROFESSIONALS</small>
    </>
  )
  if (href === null) return <div className="logo">{inner}</div>
  return (
    <Link href={href} className="logo" aria-label="Fortimer home">
      {inner}
    </Link>
  )
}
