const express = require('express')
const path = require('path')

const app = express()
app.use(express.json())

app.get('/', (_req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Tracker Test Page</title>
</head>
<body>
  <h1>Test Page</h1>
  <p>This page hosts the analytics tracker for end-to-end testing.</p>
  <script
    data-site-id="test-site-id"
    data-endpoint="http://localhost:4444/api/collect"
    src="/tracker.js"
  ></script>
</body>
</html>`)
})

app.get('/tracker.js', (_req, res) => {
  res.setHeader('Content-Type', 'application/javascript')
  res.sendFile(path.resolve(__dirname, '../tracker/tracker.js'))
})

app.post('/api/collect', (_req, res) => {
  res.sendStatus(204)
})

const PORT = 4444
app.listen(PORT, () => {
  console.log(`Fixture server running on http://localhost:${PORT}`)
})
