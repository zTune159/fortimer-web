import 'server-only'
import type { Payload } from 'payload'

/**
 * Emails the Fortimer team. Until an email provider is configured, Payload prints the message
 * to the server log instead of sending it.
 */
export async function notifyStaff(payload: Payload, subject: string, text: string) {
  const to = process.env.STAFF_NOTIFY_EMAIL
  if (!to) {
    payload.logger.info(`[notify] ${subject}\n${text}`)
    return
  }
  try {
    await payload.sendEmail({ to, subject, text })
  } catch (err) {
    payload.logger.error({ err, msg: `Could not send notification: ${subject}` })
  }
}
