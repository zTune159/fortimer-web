'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import Link from 'next/link'
import { useRef, useState } from 'react'
import { CutDrawing } from '@/components/CutDrawing'
import { chartLabels, DRAWINGS, kindName, type ChartLabel, type DrawingKey } from '@/lib/drawings'

gsap.registerPlugin(useGSAP)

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
// These have no cuts, so they stand on a shelf and each one is a choice.
const ON_SHELF = ['sauces', 'roe', 'sushi', 'noodles', 'other']
const capital = (s: string) => s[0].toUpperCase() + s.slice(1)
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
  const shelf = ON_SHELF.includes(category.tone)
  // An animal alone in its category stands on the line itself; others have the kinds on it.
  const standing = !shelf && kinds.length === 1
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

  // The cuts close up into the animal.
  useGSAP(
    () => {
      const [x, y, w, h] = d.viewBox
      const away = (el: Element, k: number) => {
        const at = d.parts[(el as SVGElement).dataset.part ?? ''] ?? [x + w / 2, y + h / 2]
        return { x: (at[0] - x - w / 2) * k, y: (at[1] - y - h / 2) * k }
      }
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const small = gsap.utils.toArray<SVGElement>('.chart-shelf .cut-drawing')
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
        if (labels.length) gsap.from('.chart-labels, .chart-below', { autoAlpha: 0, delay: 0.7, duration: 0.25 })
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

  // Everything stands on the same line in every category, with its name below.
  const shelfOf = (items: DrawingKey[], look: 'to-scale' | 'even' | 'many' | 'kinds') => {
    const chosen = look === 'kinds' ? drawing : kind
    return (
      <div className={`chart-shelf ${look}`} role="group" aria-label="Choose a kind">
        {items.map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={k === chosen}
            onClick={() => choose(k === kind && look !== 'kinds' ? null : k)}
            style={{ '--w': DRAWINGS[k].viewBox[2], '--h': DRAWINGS[k].viewBox[3] } as React.CSSProperties}
          >
            <CutDrawing
              drawing={k}
              standing
              parts={look !== 'kinds' && chosen && k !== chosen ? [] : undefined}
              entire={k === chosen}
            />
            <span>{kindName(k, category.tone).replace('& ', '&\u00a0')}</span>
          </button>
        ))}
      </div>
    )
  }

  return (
    <section ref={root} className={`chart tone-${category.tone}`}>
      <div className="chart-words">{children}</div>

      <div className={`chart-art ${sizes.length ? 'with-sizes' : ''} ${shelf ? 'shelf-only' : ''}`}>
        {shelf ? (
          shelfOf(kinds, category.tone === 'sauces' ? 'to-scale' : kinds.length > 9 ? 'many' : 'even')
        ) : (
          <div className="chart-scroll" onClick={pickPart}>
            <CutDrawing
              drawing={drawing}
              standing={standing}
              parts={parts}
              entire={product?.entire}
              label={
                product
                  ? `${product.name}, marked on the drawing`
                  : `${kindName(drawing, category.tone)}: the cuts we sell are marked`
              }
            />
            {labels.length > 0 && (
              <svg
                viewBox={d.viewBox.join(' ')}
                preserveAspectRatio={standing ? 'xMidYMax' : undefined}
                className="chart-labels"
                style={{ '--t': labelScale } as React.CSSProperties}
                aria-hidden
              >
                {labels
                  .filter((l) => !(standing && l.below))
                  .map((l) => {
                    // "Whole" is on the head, which is only coloured when the whole animal is.
                    const light = l.entire ? !!product?.entire : l.parts.some((n) => parts.includes(n))
                    return (
                      <text
                        key={l.text}
                        data-label={l.text}
                        className={`${light ? 'on' : ''} ${isCurrent(l) ? 'current' : ''}`}
                        x={l.at[0]}
                        y={l.at[1]}
                        dy="0.35em"
                        onClick={(e) => (e.stopPropagation(), pickLabel(l))}
                      >
                        {capital(l.text)}
                      </text>
                    )
                  })}
              </svg>
            )}
            {standing &&
              labels.flatMap((l) =>
                (l.below ?? []).map((x) => (
                  <span
                    key={`${l.text} ${x}`}
                    data-label={l.text}
                    className={`chart-below ${isCurrent(l) ? 'current' : ''}`}
                    style={
                      {
                        '--x': x - d.viewBox[0] - d.viewBox[2] / 2,
                        '--w': d.viewBox[2],
                        '--h': d.viewBox[3],
                      } as React.CSSProperties
                    }
                    aria-hidden
                    onClick={(e) => (e.stopPropagation(), pickLabel(l))}
                  >
                    {capital(l.text)}
                  </span>
                )),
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
                <span>{s}</span>
              </button>
            ))}
            <p>The lower the number, the bigger the shrimp.</p>
          </div>
        )}

        {!shelf && !standing && shelfOf(kinds, 'kinds')}
        {standing && <div className="chart-ground" />}
      </div>

      <div className="chart-list">
        <h2>{kind || !(shelf || standing) ? kindName(drawing, category.tone) : category.name}</h2>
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
