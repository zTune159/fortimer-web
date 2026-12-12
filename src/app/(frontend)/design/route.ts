import { NextResponse, type NextRequest } from 'next/server'
import { isDesign } from '@/lib/design'

/** /design?d=market switches the preview design and returns to the page you came from. */
export async function GET(req: NextRequest) {
  const d = req.nextUrl.searchParams.get('d')
  let target = '/'
  const referer = req.headers.get('referer')
  if (referer) {
    try {
      const url = new URL(referer)
      if (url.host === req.headers.get('host')) target = url.pathname + url.search
    } catch {}
  }
  const res = new NextResponse(null, { status: 303, headers: { Location: target } })
  if (isDesign(d)) {
    res.cookies.set('design', d, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' })
  }
  return res
}
