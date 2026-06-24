import { Router } from 'express'
import { query } from '../db/client'

const router = Router()

router.get('/', async (_req, res) => {
  try {
    const { rows } = await query(
      'SELECT id, domain, name, created_at FROM sites ORDER BY created_at DESC'
    )
    res.json(rows)
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' })
  }
})

router.post('/', async (req, res) => {
  const { domain, name } = req.body
  if (!domain || !name) {
    res.status(400).json({ error: 'domain and name are required' })
    return
  }

  try {
    new URL(`https://${domain}`)
  } catch {
    res.status(400).json({ error: 'Invalid domain' })
    return
  }

  const clean = domain.replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase()

  try {
    const { rows } = await query(
      'INSERT INTO sites (domain, name) VALUES ($1, $2) RETURNING *',
      [clean, name]
    )
    res.status(201).json(rows[0])
  } catch (err: unknown) {
    const pg = err as { code?: string }
    if (pg.code === '23505') {
      res.status(409).json({ error: 'Domain already exists' })
    } else {
      res.status(500).json({ error: 'Internal server error' })
    }
  }
})

router.get('/:siteId', async (req, res) => {
  const { rows } = await query(
    'SELECT id, domain, name, created_at FROM sites WHERE id = $1',
    [req.params.siteId]
  )
  if (!rows.length) {
    res.status(404).json({ error: 'Site not found' })
    return
  }
  res.json(rows[0])
})

router.delete('/:siteId', async (req, res) => {
  const { rowCount } = await query('DELETE FROM sites WHERE id = $1', [req.params.siteId])
  if (!rowCount) {
    res.status(404).json({ error: 'Site not found' })
    return
  }
  res.sendStatus(204)
})

export default router
