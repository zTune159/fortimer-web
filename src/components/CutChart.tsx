'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Link from 'next/link'
import { useRef, useState } from 'react'
import { CutDrawing } from '@/components/CutDrawing'
import { chartLabels, DRAWINGS, kindName, type ChartLabel, type DrawingKey } from '@/lib/drawings'

gsap.registerPlugin(useGSAP, ScrollTrigger)

export type ChartProduct = {
  id: number
  slug: string
  name: string
  packSize: string
  drawing: DrawingKey
  parts: string[]
  entire: boolean
  size?: string
}
export type ChartCategory = {
  slug: string
  name: string
  tone: string
  drawing: DrawingKey
  /** Grouped by drawing, the main one first; in each group, one product for each cut comes first. */
  products: ChartProduct[]
}

const LISTED = 6
const sameParts = (a: string[], b: string[]) => a.length === b.length && a.every((n) => b.includes(n))
/** 16/20 means 16 to 20 pieces, so the middle of it says how small they are. */
const pieces = (size: string) => size.split('/').reduce((n, x) => n + Number(x), 0) / 2

/** The home page opening: a chart per category, with the products picked out on the drawing. */
export function CutChart({
  categories,
  children,
}: {
  categories: ChartCategory[]
  children: React.ReactNode
}) {
  const root = useRef<HTMLElement>(null)
  const [active, setActive] = useState(0)
  const [kind, setKind] = useState<DrawingKey | null>(null)
  const [size, setSize] = useState<string | null>(null)
  const [picked, setPicked] = useState<number | null>(null)
  const category = categories[active]
  const kinds = [...new Set(category.products.map((p) => p.drawing))]
  // Bottles have no cuts, so sauces stand on a shelf and each bottle is a choice.
  const shelf = category.tone === 'sauces'
  const drawing = kind ?? kinds[0] ?? category.drawing
  const ofKind = category.products.filter((p) => p.drawing === drawing)
  const product = category.products.find((p) => p.id === picked)
  const sizes = [...new Set(ofKind.flatMap((p) => p.size ?? []))].sort((a, b) => pieces(a) - pieces(b))
  const matching = shelf && !kind ? firstOfEach(category.products, kinds) : size ? ofKind.filter((p) => p.size === size) : ofKind
  const listed = matching.filter((p, i) => i < LISTED || p.id === picked)

  const d = DRAWINGS[drawing]
  const names = Object.keys(d.parts)
  const found = chartLabels(drawing, ofKind)
  const labels = found.some((l) => !l.entire) ? found : []
  // Mince or liver is drawn as the entire animal, so it doesn't mean that we sell each cut.
  const sold = labels.length ? [...new Set(labels.filter((l) => !l.entire).flatMap((l) => l.parts))] : names
  const parts = product ? product.parts : sold
  // Tall drawings, and those above a row of kinds, are shown smaller, so their names are larger.
  const labelScale = Math.min(1.35, Math.max(1, (d.viewBox[3] / 560) * (kinds.length > 1 ? 1.25 : 1)))
  const isCurrent = (l: ChartLabel) =>
    !!product && product.entire === l.entire && (l.entire || sameParts(l.parts, product.parts))

  const choose = (next: DrawingKey | null) => {
    setKind(next)
    setSize(null)
    setPicked(null)
  }
  const pickLabel = (l: ChartLabel) => {
    const hit = ofKind.find((p) => (l.entire ? p.entire : !p.entire && sameParts(p.parts, l.parts)))
    if (!hit) return
    setSize(null)
    setPicked(hit.id === picked ? null : hit.id)
  }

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
        const small = gsap.utils.toArray<SVGElement>('.chart-shelf button, .chart-sizes button')
        if (small.length) gsap.from(small, { y: 24, autoAlpha: 0, duration: 0.45, ease: 'power3.out', stagger: 0.03 })
        const parted = gsap.utils.toArray<SVGElement>('.chart-scroll .d-part')
        if (!parted.length) return
        gsap.from(parted, {
          x: (_, el) => away(el, 0.16).x,
          y: (_, el) => away(el, 0.3).y,
          duration: 0.7,
          ease: 'power3.out',
          stagger: 0.02,
        })
        // The names wait until the cuts are in place, or they sit half off them.
        if (labels.length) gsap.from('.chart-labels', { autoAlpha: 0, delay: 0.7, duration: 0.25 })
        gsap.to('.chart-art .chart-scroll', {
          yPercent: 8,
          ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
        })
      })
    },
    { scope: root, dependencies: [shelf ? 'shelf' : drawing, active], revertOnUpdate: true },
  )

  // Pressing the drawing picks the smallest cut or form there: the head stands for the whole animal.
  const pickPart = (e: React.MouseEvent) => {
    const el = e.target as SVGElement
    const part = el.dataset?.part
    const hit = part
      ? labels.filter((l) => l.parts.includes(part)).sort((a, b) => a.parts.length - b.parts.length)[0]
      : el.closest?.('.d-back, .d-rest') && labels.find((l) => l.entire)
    if (hit) pickLabel(hit)
  }

  return (
    <section ref={root} className={`chart tone-${category.tone}`}>
      <div className="chart-words">{children}</div>

      <div className={`chart-art ${sizes.length ? 'with-sizes' : ''}`}>
        {shelf ? (
          <div className="chart-shelf" role="group" aria-label="Choose a kind">
            {kinds.map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={k === kind}
                onClick={() => choose(k === kind ? null : k)}
                style={{ '--w': DRAWINGS[k].viewBox[2], '--h': DRAWINGS[k].viewBox[3] } as React.CSSProperties}
              >
                <CutDrawing drawing={k} parts={kind && k !== kind ? [] : undefined} entire={k === kind} />
                <span>{kindName(k, category.tone).replace('& ', '&\u00a0')}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="chart-scroll" onClick={pickPart}>
            <CutDrawing
              drawing={drawing}
              parts={parts}
              entire={product?.entire}
              label={
                product
                  ? `${product.name}, marked on the drawing`
                  : `${kindName(drawing, category.tone)}: the cuts we sell are marked`
              }
            />
            {labels.length > 0 && (
              <svg viewBox={d.viewBox.join(' ')} className="chart-labels" style={{ '--t': labelScale } as React.CSSProperties} aria-hidden>
                {labels.map((l) => {
                  const [x, y, anchor, lineTo] = l.at
                  // A name on the head is on a part that is only coloured when the whole animal is.
                  const light = !anchor && (l.entire ? !!product?.entire : l.parts.some((n) => parts.includes(n)))
                  return (
                    <g key={l.text} data-label={l.text} className={`${light ? 'on' : ''} ${isCurrent(l) ? 'current' : ''}`}>
                      {anchor && <path d={`M${x + (anchor === 'end' ? 8 : -8)} ${y}H${lineTo}`} />}
                      <text x={x} y={y} dy="0.35em" textAnchor={anchor ?? 'middle'} onClick={(e) => (e.stopPropagation(), pickLabel(l))}>
                        {l.text}
                      </text>
                    </g>
                  )
                })}
              </svg>
            )}
          </div>
        )}

        {sizes.length > 0 && (
          <div className="chart-sizes" role="group" aria-label="Choose a size">
            {sizes.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={s === size}
                onClick={() => {
                  setSize(s === size ? null : s)
                  setPicked(null)
                }}
                style={{ '--k': Math.cbrt(pieces(sizes[0]) / pieces(s)) } as React.CSSProperties}
              >
                <CutDrawing drawing={drawing} parts={size && s !== size ? [] : undefined} entire={s === size} />
                {s}
              </button>
            ))}
            <p>The lower the number, the bigger the shrimp.</p>
          </div>
        )}

        {!shelf && kinds.length > 1 && (
          <div className="chart-kinds" role="group" aria-label="Choose a kind">
            {kinds.map((k) => (
              <button key={k} type="button" aria-pressed={k === drawing} onClick={() => choose(k)}>
                <CutDrawing drawing={k} />
                {kindName(k, category.tone)}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="chart-list">
        <h2>{kind || (kinds.length > 1 && !shelf) ? kindName(drawing, category.tone) : category.name}</h2>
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
              choose(null)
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

function firstOfEach(products: ChartProduct[], kinds: DrawingKey[]) {
  return kinds.map((k) => products.find((p) => p.drawing === k)!)
}
