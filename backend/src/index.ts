import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import path from 'path'
import { initGeoIp } from './middleware/geoip'
import { runMigrations } from './db/client'
import { authenticate } from './middleware/auth'
import { apiLimiter } from './middleware/rateLimit'
import collectRouter from './routes/collect'
import sitesRouter from './routes/sites'
import statsRouter from './routes/stats'
import authRouter from './routes/auth'

const app = express()

app.set('trust proxy', 1)

app.use(helmet())
app.use(compression() as express.RequestHandler)
app.use(
  cors({
    origin: process.env.DASHBOARD_ORIGIN ?? '*',
    credentials: true,
  })
)
app.use(express.json({ limit: '10kb' }))
app.use(apiLimiter)

app.get('/tracker.js', (_req, res) => {
  res.setHeader('Content-Type', 'application/javascript')
  res.setHeader('Cache-Control', 'public, max-age=86400')
  res.sendFile(path.resolve(__dirname, '../../tracker/tracker.js'))
})

app.use('/api/collect', collectRouter)
app.use('/api/auth', authRouter)
app.use('/api/sites', authenticate, sitesRouter)
app.use('/api/stats', statsRouter)

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', ts: new Date().toISOString() })
})

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' })
})

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err)
  res.status(500).json({ error: err.message })
})

async function start(): Promise<void> {
  await initGeoIp()
  await runMigrations()
  const port = Number(process.env.PORT ?? 3001)
  app.listen(port, () => console.log(`[server] listening on :${port}`))
}

start().catch((err) => {
  console.error('[startup] fatal:', err)
  process.exit(1)
})
