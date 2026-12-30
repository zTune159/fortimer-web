'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useRef } from 'react'

gsap.registerPlugin(useGSAP, ScrollTrigger)

/** Walks the drawings inside into place while their block scrolls into view. */
export function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null)
  useGSAP(
    () => {
      gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
        for (const el of gsap.utils.toArray<SVGElement>('.cut-drawing')) {
          gsap.from(el, {
            xPercent: 22,
            ease: 'none',
            scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'top 35%', scrub: 0.4 },
          })
        }
      })
    },
    { scope: root },
  )
  return (
    <div ref={root} className={className}>
      {children}
    </div>
  )
}
