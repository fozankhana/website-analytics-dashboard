import { Router } from 'express'
import { generateToken } from '../middleware/auth'

const router = Router()

router.post('/token', (req, res) => {
  const { userId, secret } = req.body

  if (!userId) {
    res.status(400).json({ error: 'userId is required' })
    return
  }

  const adminSecret = process.env.ADMIN_SECRET
  if (adminSecret && secret !== adminSecret) {
    res.status(403).json({ error: 'Forbidden' })
    return
  }

  try {
    const token = generateToken(String(userId))
    res.json({ token })
  } catch (err) {
    res.status(500).json({ error: 'Token generation failed' })
  }
})

export default router
