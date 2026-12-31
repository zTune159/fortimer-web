import { cutsHref, DRAWINGS, type DrawingKey } from '@/lib/drawings'

/** An animal or product with the given parts picked out in the strong colour. */
export function CutDrawing({
  drawing,
  parts,
  entire = false,
  label,
  className = '',
  standing = false,
}: {
  drawing: DrawingKey
  parts?: string[]
  /** Also picks out the head and fins, for animals sold whole. */
  entire?: boolean
  label?: string
  className?: string
  /** Keeps its feet at the bottom of the space it gets. */
  standing?: boolean
}) {
  const d = DRAWINGS[drawing]
  const names = Object.keys(d.parts)
  const on = parts ?? names
  return (
    <svg
      viewBox={d.viewBox.join(' ')}
      preserveAspectRatio={standing ? 'xMidYMax' : undefined}
      className={`cut-drawing ${entire ? 'entire' : ''} ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {d.layers.includes('back') && <use className="d-back" href={cutsHref(`${drawing}-back`)} />}
      {d.layers.includes('rest') && <use className="d-rest" href={cutsHref(`${drawing}-rest`)} />}
      {names.map((n) => (
        <use key={n} className={`d-part ${on.includes(n) ? 'on' : ''}`} href={cutsHref(`${drawing}-${n}`)} data-part={n} />
      ))}
      {d.layers.includes('marks') && <use className="d-marks" href={cutsHref(`${drawing}-marks`)} />}
    </svg>
  )
}
