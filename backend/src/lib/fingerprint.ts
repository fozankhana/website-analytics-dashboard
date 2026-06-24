import { createHash } from 'crypto'

export function generateSessionId(
  ip: string,
  userAgent: string,
  siteId: string,
  date: string
): string {
  return createHash('sha256')
    .update(`${ip}:${userAgent}:${siteId}:${date}`)
    .digest('hex')
    .slice(0, 32)
}
