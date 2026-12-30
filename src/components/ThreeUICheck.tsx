'use client'

// ThreeUI ships without 'use client', so its components must be imported from a client component.
import '@designcodeio/threeui/style.css'
import { PredictiveArcCanvas } from '@designcodeio/threeui/components/PredictiveArcCanvas'

export function ThreeUICheck() {
  return (
    <div style={{ height: 480 }}>
      <PredictiveArcCanvas />
    </div>
  )
}
