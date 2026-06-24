import { Router } from 'express'
import { query } from '../db/client'
import { generateSessionId } from '../lib/fingerprint'
import { parseUserAgent } from '../lib/parse'
import { parseReferrer } from '../lib/referrer'
import { lookupGeo } from '../middleware/geoip'
import { collectLimiter } from '../middleware/rateLimit'

const router = Router()

router.post('/', collectLimiter, async (req, res) => {
  res.sendStatus(202)

  try {
    const {
      siteId,
      event,
      url,
      referrer,
      screenWidth,
      duration,
      utmSource,
      utmMedium,
      utmCampaign,
      utmContent,
      utmTerm,
    } = req.body

    if (!siteId || !event || !url) return

    const { rows } = await query('SELECT id, domain FROM sites WHERE id = $1', [siteId])
    if (!rows.length) return
    const site = rows[0] as { id: string; domain: string }

    const forwarded = req.headers['x-forwarded-for'] as string | undefined
    const ip = forwarded ? forwarded.split(',')[0].trim() : (req.socket.remoteAddress ?? '0.0.0.0')
    const ua = req.headers['user-agent'] ?? ''
    const today = new Date().toISOString().slice(0, 10)

    const sessionId = generateSessionId(ip, ua, siteId, today)
    const { browser, browserVersion, os, deviceType } = parseUserAgent(ua)
    const { country, region, city } = lookupGeo(ip)
    const referrerSource = parseReferrer(referrer, site.domain)

    let pathname = '/'
    try {
      pathname = new URL(url).pathname
    } catch { /* keep default */ }

    if (event === 'pageview') {
      await query(
        `INSERT INTO events
          (site_id, session_id, event_type, pathname,
           referrer, referrer_source,
           utm_source, utm_medium, utm_campaign, utm_content, utm_term,
           country, region, city,
           browser, browser_version, os, device_type, screen_width)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`,
        [
          siteId, sessionId, 'pageview', pathname,
          referrer ?? null, referrerSource,
          utmSource ?? null, utmMedium ?? null, utmCampaign ?? null, utmContent ?? null, utmTerm ?? null,
          country, region, city,
          browser, browserVersion, os, deviceType, screenWidth ?? null,
        ]
      )

      await query(
        `INSERT INTO sessions (id, site_id, entry_page, exit_page)
         VALUES ($1, $2, $3, $3)
         ON CONFLICT (id, site_id) DO UPDATE SET
           last_seen  = NOW(),
           exit_page  = EXCLUDED.entry_page,
           page_count = sessions.page_count + 1,
           is_bounce  = FALSE`,
        [sessionId, siteId, pathname]
      )
    } else if (event === 'pageleave' && duration != null) {
      await query(
        `UPDATE events SET duration = $1
         WHERE id = (
           SELECT id FROM events
           WHERE site_id = $2 AND session_id = $3 AND event_type = 'pageview'
           ORDER BY created_at DESC
           LIMIT 1
         )`,
        [Math.min(Number(duration), 3600), siteId, sessionId]
      )
    }
  } catch (err) {
    console.error('[collect] error:', err)
  }
})

export default router
