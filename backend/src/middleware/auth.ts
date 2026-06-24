import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'

declare global {
  namespace Express {
    interface Request {
      user?: { sub: string; [key: string]: unknown }
    }
  }
}

const JWT_SECRET = process.env.JWT_SECRET
if (JWT_SECRET && JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters')
}

export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization
  const token =
    authHeader?.startsWith('Bearer ') ? authHeader.slice(7) :
    (req.query.token as string | undefined)

  if (!token) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }

  if (!JWT_SECRET) {
    res.status(500).json({ error: 'JWT_SECRET not configured' })
    return
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET) as { sub: string; [key: string]: unknown }
    req.user = payload
    next()
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' })
  }
}

export function generateToken(userId: string): string {
  if (!JWT_SECRET) throw new Error('JWT_SECRET not configured')
  return jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: '30d' })
}
