'use client'

import { useActionState } from 'react'
import {
  applyAction,
  loginAction,
  placeOrderAction,
  type FormState,
} from '@/app/(frontend)/actions'

const initial: FormState = {}

export function ApplyForm() {
  const [state, action, pending] = useActionState(applyAction, initial)
  if (state.ok) return <p className="notice">{state.message}</p>
  return (
    <form action={action} className="form">
      {state.error && <p className="error">{state.error}</p>}
      <div className="form-grid">
        <label>
          Company name *
          <input name="company" required autoComplete="organization" />
        </label>
        <label>
          Company registration number
          <input name="regCode" />
        </label>
        <label>
          Contact person *
          <input name="contactName" required autoComplete="name" />
        </label>
        <label>
          Email *
          <input name="email" type="email" required autoComplete="email" />
        </label>
        <label>
          Phone
          <input name="phone" type="tel" autoComplete="tel" />
        </label>
        <label>
          City
          <input name="city" />
        </label>
      </div>
      <label>
        Which products are you interested in?
        <textarea name="message" rows={4} />
      </label>
      <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden />
      <div>
        <button type="submit" disabled={pending}>
          {pending ? 'Sending…' : 'Send request'}
        </button>
      </div>
    </form>
  )
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(loginAction, initial)
  return (
    <form action={action} className="form">
      {state.error && <p className="error">{state.error}</p>}
      <input type="hidden" name="next" value={next ?? ''} />
      <label>
        Email
        <input name="email" type="email" required autoComplete="username" />
      </label>
      <label>
        Password
        <input name="password" type="password" required autoComplete="current-password" />
      </label>
      <button type="submit" disabled={pending}>
        {pending ? 'Logging in…' : 'Log in'}
      </button>
    </form>
  )
}

export function CheckoutForm({ minDate }: { minDate: string }) {
  const [state, action, pending] = useActionState(placeOrderAction, initial)
  return (
    <form action={action} className="form">
      {state.error && <p className="error">{state.error}</p>}
      <div className="form-grid">
        <label>
          Delivery date *
          <input name="deliveryDate" type="date" min={minDate} defaultValue={minDate} required />
        </label>
      </div>
      <label>
        Comment for Fortimer
        <textarea name="comment" rows={3} placeholder="Delivery time, substitutions, etc." />
      </label>
      <p className="muted">
        This sends an order request. Fortimer staff will confirm it, and you&apos;ll see the status
        in your account.
      </p>
      <div>
        <button type="submit" disabled={pending}>
          {pending ? 'Sending…' : 'Send order request'}
        </button>
      </div>
    </form>
  )
}
