import { cutsHref, DRAWINGS, type DrawingKey } from '@/lib/drawings'

/** An animal or product with the given parts picked out in the strong colour. */
export function CutDrawing({
  drawing,
  parts,
  label,
  className = '',
}: {
  drawing: DrawingKey
  parts?: string[]
  label?: string
  className?: string
}) {
  const d = DRAWINGS[drawing]
  const names = Object.keys(d.parts)
  const on = parts ?? names
  const whole = on.length === names.length
  return (
    <svg
      viewBox={d.viewBox.join(' ')}
      className={`cut-drawing ${whole ? 'whole' : ''} ${className}`}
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
