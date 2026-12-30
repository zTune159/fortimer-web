'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Link from 'next/link'
import { useRef, useState } from 'react'
import { CutDrawing } from '@/components/CutDrawing'
import { cutName, DRAWINGS, type DrawingKey } from '@/lib/drawings'

gsap.registerPlugin(useGSAP, ScrollTrigger)

export type ChartProduct = {
  id: number
  slug: string
  name: string
  packSize: string
  drawing: DrawingKey
  parts: string[]
  entire: boolean
}
export type ChartCategory = {
  slug: string
  name: string
  tone: string
  drawing: DrawingKey
  /** One product for each cut or kind, the most common first. The list shows the first six. */
  products: ChartProduct[]
}

/** The home page opening: a cut chart per category, with the products picked out on the animal. */
export function CutChart({
  categories,
  children,
}: {
  categories: ChartCategory[]
  children: React.ReactNode
}) {
  const root = useRef<HTMLElement>(null)
  const [active, setActive] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const category = categories[active]
  const product = category.products.find((p) => p.id === picked)
  const drawing = product?.drawing ?? category.drawing
  const listed = category.products.filter((p, i) => i < 6 || p.id === picked)
  const onChart = category.products.filter((p) => p.drawing === drawing)
  const d = DRAWINGS[drawing]
  const names = Object.keys(d.parts)
  // Mince or liver is drawn as the entire animal, so it doesn't mean that we sell each cut.
  const single = onChart.filter((p) => p.parts.length < names.length)
  const cuts = single.length ? single : onChart
  const sold = [...new Set(cuts.flatMap((p) => p.parts))]
  const parts = product ? product.parts : sold

  // The cuts close up into the animal, then come apart again as the page scrolls on.
  useGSAP(
    () => {
      const [x, y, w, h] = d.viewBox
      const away = (el: Element, k: number) => {
        const at = d.parts[(el as SVGElement).dataset.part ?? ''] ?? [x + w / 2, y + h / 2]
        return { x: (at[0] - x - w / 2) * k, y: (at[1] - y - h / 2) * k }
      }
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const pieces = gsap.utils.toArray<SVGElement>('.chart-art .d-part')
        gsap.from(pieces, {
          x: (_, el) => away(el, 0.16).x,
          y: (_, el) => away(el, 0.3).y,
          duration: 0.7,
          ease: 'power3.out',
          stagger: 0.02,
        })
        // The names wait until the cuts are in place, or they sit half off them.
        gsap.from('.chart-labels', { autoAlpha: 0, delay: 0.7, duration: 0.25 })
        gsap.to('.chart-art .chart-scroll', {
          yPercent: 8,
          ease: 'none',
          scrollTrigger: {
            trigger: root.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        })
      })
    },
    { scope: root, dependencies: [drawing], revertOnUpdate: true },
  )

  // Pressing a cut on the drawing picks the product cut from it.
  const pickPart = (e: React.MouseEvent) => {
    const part = (e.target as SVGElement).dataset?.part
    const hit = part && cuts.find((p) => p.parts.includes(part))
    if (hit) setPicked(hit.id === picked ? null : hit.id)
  }

  return (
    <section ref={root} className={`chart tone-${category.tone}`}>
      <div className="chart-words">{children}</div>

      <div className="chart-art" onClick={pickPart}>
        <div className="chart-scroll">
          <CutDrawing
            drawing={drawing}
            parts={parts}
            entire={product?.entire}
            label={
              product
                ? `${product.name}, marked on the drawing`
                : `${category.name}: the cuts we sell are marked`
            }
          />
          {names.length > 4 && (
            <svg viewBox={d.viewBox.join(' ')} className={`chart-labels ${product ? 'picked' : ''}`} aria-hidden>
              {names
                .filter((n) => sold.includes(n))
                .map((n) => (
                  <text
                    key={n}
                    className={parts.includes(n) ? 'on' : undefined}
                    data-label={n}
                    x={d.parts[n][0]}
                    y={d.parts[n][1]}
                    dy="0.35em"
                  >
                    {cutName(drawing, n)}
                  </text>
                ))}
            </svg>
          )}
        </div>
      </div>

      <div className="chart-list">
        <h2>{category.name}</h2>
        <ul>
          {listed.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                aria-pressed={p.id === picked}
                onClick={() => setPicked(p.id === picked ? null : p.id)}
              >
                {p.name}
              </button>
              {p.id === picked && (
                <span className="chart-pick">
                  {p.packSize} <Link href={`/products/${p.slug}`}>See product</Link>
                </span>
              )}
            </li>
          ))}
        </ul>
        <Link href={`/catalog?category=${category.slug}`}>All {category.name.toLowerCase()}</Link>
      </div>

      <div className="chart-tabs" role="group" aria-label="Choose a category">
        {categories.map((c, i) => (
          <button
            key={c.slug}
            type="button"
            className={`tone-${c.tone}`}
            aria-pressed={i === active}
            onClick={() => {
              setActive(i)
              setPicked(null)
            }}
          >
            <CutDrawing drawing={c.drawing} />
            {c.name}
          </button>
        ))}
      </div>
    </section>
  )
}
