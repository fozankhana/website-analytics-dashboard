import { Router } from 'express'
import { query } from '../db/client'
import { authenticate } from '../middleware/auth'

const router = Router()
router.use(authenticate)

function subDays(date: Date, days: number): Date {
  const d = new Date(date)
  d.setDate(d.getDate() - days)
  return d
}

function startOfDay(date: Date): Date {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

function endOfDay(date: Date): Date {
  const d = new Date(date)
  d.setHours(23, 59, 59, 999)
  return d
}

function resolvePeriod(period: string): [Date, Date] {
  const now = new Date()
  switch (period) {
    case 'today': return [startOfDay(now), endOfDay(now)]
    case '7d':    return [subDays(now, 7), now]
    case '90d':   return [subDays(now, 90), now]
    case '30d':
    default:      return [subDays(now, 30), now]
  }
}

router.get('/:siteId/summary', async (req, res) => {
  const { siteId } = req.params
  const period = (req.query.period as string) ?? '30d'
  const [start, end] = resolvePeriod(period)
  const intervalMs = end.getTime() - start.getTime()
  const prevStart = new Date(start.getTime() - intervalMs)

  try {
    const [curr, prev] = await Promise.all([
      query(
        `SELECT
           COUNT(*)                                                            AS pageviews,
           COUNT(DISTINCT session_id)                                          AS sessions,
           COUNT(DISTINCT CASE WHEN event_type = 'pageview' THEN session_id END) AS visitors,
           ROUND(AVG(CASE WHEN duration IS NOT NULL THEN duration END))        AS avg_duration,
           ROUND(
             100.0 * COUNT(DISTINCT CASE WHEN is_b.is_bounce THEN e.session_id END)
             / NULLIF(COUNT(DISTINCT e.session_id), 0)
           , 1)                                                                AS bounce_rate
         FROM events e
         LEFT JOIN LATERAL (
           SELECT is_bounce FROM sessions s
           WHERE s.id = e.session_id AND s.site_id = e.site_id LIMIT 1
         ) is_b ON TRUE
         WHERE e.site_id = $1
           AND e.event_type = 'pageview'
           AND e.created_at BETWEEN $2 AND $3`,
        [siteId, start, end]
      ),
      query(
        `SELECT COUNT(DISTINCT session_id) AS visitors
         FROM events
         WHERE site_id = $1 AND event_type = 'pageview'
           AND created_at BETWEEN $2 AND $3`,
        [siteId, prevStart, start]
      ),
    ])

    const current = Number(curr.rows[0]?.visitors ?? 0)
    const previous = Number(prev.rows[0]?.visitors ?? 0)
    const visitorChange =
      previous > 0 ? (current - previous) / previous : null

    res.json({ ...curr.rows[0], visitorChange })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

router.get('/:siteId/timeseries', async (req, res) => {
  const { siteId } = req.params
  const period = (req.query.period as string) ?? '30d'
  const [start, end] = resolvePeriod(period)
  const granularity = period === 'today' ? 'hour' : 'day'

  try {
    const { rows } = await query(
      `SELECT
         date_trunc($1, created_at)  AS date,
         COUNT(*)                    AS pageviews,
         COUNT(DISTINCT session_id)  AS visitors
       FROM events
       WHERE site_id = $2
         AND event_type = 'pageview'
         AND created_at BETWEEN $3 AND $4
       GROUP BY date
       ORDER BY date ASC`,
      [granularity, siteId, start, end]
    )
    res.json(rows)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

router.get('/:siteId/pages', async (req, res) => {
  const { siteId } = req.params
  const period = (req.query.period as string) ?? '30d'
  const [start, end] = resolvePeriod(period)

  try {
    const { rows } = await query(
      `SELECT
         pathname,
         COUNT(*)                     AS pageviews,
         COUNT(DISTINCT session_id)   AS visitors,
         ROUND(AVG(duration))         AS avg_duration
       FROM events
       WHERE site_id = $1
         AND event_type = 'pageview'
         AND created_at BETWEEN $2 AND $3
       GROUP BY pathname
       ORDER BY pageviews DESC
       LIMIT 20`,
      [siteId, start, end]
    )
    res.json(rows)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

router.get('/:siteId/sources', async (req, res) => {
  const { siteId } = req.params
  const period = (req.query.period as string) ?? '30d'
  const [start, end] = resolvePeriod(period)

  try {
    const { rows } = await query(
      `SELECT
         COALESCE(referrer_source, 'Direct / None') AS source,
         COUNT(*)                                    AS pageviews,
         COUNT(DISTINCT session_id)                  AS visitors
       FROM events
       WHERE site_id = $1
         AND event_type = 'pageview'
         AND created_at BETWEEN $2 AND $3
       GROUP BY referrer_source
       ORDER BY visitors DESC
       LIMIT 20`,
      [siteId, start, end]
    )
    res.json(rows)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

router.get('/:siteId/devices', async (req, res) => {
  const { siteId } = req.params
  const period = (req.query.period as string) ?? '30d'
  const [start, end] = resolvePeriod(period)

  try {
    const [devices, browsers, os] = await Promise.all([
      query(
        `SELECT device_type, COUNT(DISTINCT session_id) AS visitors
         FROM events WHERE site_id=$1 AND event_type='pageview'
           AND created_at BETWEEN $2 AND $3
         GROUP BY device_type ORDER BY visitors DESC`,
        [siteId, start, end]
      ),
      query(
        `SELECT browser, COUNT(DISTINCT session_id) AS visitors
         FROM events WHERE site_id=$1 AND event_type='pageview'
           AND created_at BETWEEN $2 AND $3
         GROUP BY browser ORDER BY visitors DESC LIMIT 10`,
        [siteId, start, end]
      ),
      query(
        `SELECT os, COUNT(DISTINCT session_id) AS visitors
         FROM events WHERE site_id=$1 AND event_type='pageview'
           AND created_at BETWEEN $2 AND $3
         GROUP BY os ORDER BY visitors DESC LIMIT 10`,
        [siteId, start, end]
      ),
    ])
    res.json({ devices: devices.rows, browsers: browsers.rows, os: os.rows })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

router.get('/:siteId/countries', async (req, res) => {
  const { siteId } = req.params
  const period = (req.query.period as string) ?? '30d'
  const [start, end] = resolvePeriod(period)

  try {
    const { rows } = await query(
      `SELECT
         country,
         COUNT(DISTINCT session_id) AS visitors,
         COUNT(*)                   AS pageviews
       FROM events
       WHERE site_id = $1
         AND event_type = 'pageview'
         AND country IS NOT NULL
         AND created_at BETWEEN $2 AND $3
       GROUP BY country
       ORDER BY visitors DESC
       LIMIT 50`,
      [siteId, start, end]
    )
    res.json(rows)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

router.get('/:siteId/utm', async (req, res) => {
  const { siteId } = req.params
  const period = (req.query.period as string) ?? '30d'
  const [start, end] = resolvePeriod(period)

  try {
    const { rows } = await query(
      `SELECT
         utm_source,
         utm_medium,
         utm_campaign,
         COUNT(DISTINCT session_id) AS visitors,
         COUNT(*)                   AS pageviews
       FROM events
       WHERE site_id = $1
         AND event_type = 'pageview'
         AND utm_source IS NOT NULL
         AND created_at BETWEEN $2 AND $3
       GROUP BY utm_source, utm_medium, utm_campaign
       ORDER BY visitors DESC
       LIMIT 50`,
      [siteId, start, end]
    )
    res.json(rows)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

function buildFunnelQuery(
  siteId: string,
  steps: string[]
): { sql: string; params: unknown[] } {
  const params: unknown[] = [siteId]
  const ctes: string[] = []

  for (let i = 0; i < steps.length; i++) {
    params.push(steps[i])
    const pStep = `$${params.length}`

    if (i === 0) {
      ctes.push(`step0 AS (
        SELECT DISTINCT session_id
        FROM events
        WHERE site_id = $1
          AND pathname = ${pStep}
          AND event_type = 'pageview'
      )`)
    } else {
      params.push(steps[i - 1])
      const pPrev = `$${params.length}`

      ctes.push(`step${i} AS (
        SELECT DISTINCT e.session_id
        FROM events e
        JOIN step${i - 1} s ON e.session_id = s.session_id
        WHERE e.site_id = $1
          AND e.pathname = ${pStep}
          AND e.event_type = 'pageview'
          AND e.created_at > (
            SELECT MIN(created_at)
            FROM events
            WHERE session_id = e.session_id
              AND site_id = $1
              AND pathname = ${pPrev}
          )
      )`)
    }
  }

  const selects = steps.map((_, i) => `(SELECT COUNT(*) FROM step${i}) AS s${i}`).join(', ')
  const sql = `WITH ${ctes.join(',\n')} SELECT ${selects}`
  return { sql, params }
}

router.get('/:siteId/funnel', async (req, res) => {
  const { siteId } = req.params
  const raw = req.query.steps as string
  if (!raw) {
    res.status(400).json({ error: 'steps query param required (comma-separated pathnames)' })
    return
  }

  const steps = raw.split(',').map((s) => s.trim()).filter(Boolean)
  if (steps.length < 2) {
    res.status(400).json({ error: 'at least 2 steps required' })
    return
  }

  try {
    const { sql, params } = buildFunnelQuery(siteId, steps)
    const { rows } = await query(sql, params)
    const row = rows[0] as Record<string, string>

    const counts = steps.map((_, i) => Number(row[`s${i}`] ?? 0))
    const result = steps.map((step, i) => ({
      step,
      users: counts[i],
      dropOffPct:
        i === 0
          ? 0
          : counts[i - 1] === 0
          ? 100
          : Math.round(((counts[i - 1] - counts[i]) / counts[i - 1]) * 1000) / 10,
    }))

    res.json(result)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

router.get('/:siteId/live', async (req, res) => {
  const { siteId } = req.params

  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')
  res.setHeader('X-Accel-Buffering', 'no')
  res.flushHeaders()

  const emit = (data: object) => {
    res.write(`data: ${JSON.stringify(data)}\n\n`)
  }

  const poll = async () => {
    try {
      const { rows } = await query(
        `SELECT pathname, country, referrer_source, created_at
         FROM events
         WHERE site_id = $1
           AND event_type = 'pageview'
           AND created_at > NOW() - INTERVAL '5 minutes'
         ORDER BY created_at DESC
         LIMIT 20`,
        [siteId]
      )
      emit({ events: rows, timestamp: new Date().toISOString() })
    } catch (err) {
      console.error('[sse] poll error:', err)
    }
  }

  await poll()
  const pollId = setInterval(poll, 5_000)
  const keepId = setInterval(() => res.write(': keepalive\n\n'), 30_000)

  req.on('close', () => {
    clearInterval(pollId)
    clearInterval(keepId)
    res.end()
  })
})

export default router
