import { test, expect, Page, Route } from '@playwright/test'

interface CollectPayload {
  siteId: string
  event: string
  url: string
  referrer: string | null
  screenWidth: number
  duration?: number
  utmSource?: string | null
  utmMedium?: string | null
  utmCampaign?: string | null
}

async function interceptCollect(page: Page): Promise<CollectPayload[]> {
  const captured: CollectPayload[] = []

  await page.route('**/api/collect', async (route: Route) => {
    const body = route.request().postData()
    if (body) {
      try {
        captured.push(JSON.parse(body) as CollectPayload)
      } catch { /* ignore */ }
    }
    await route.fulfill({ status: 204 })
  })

  return captured
}

test('fires a pageview on initial page load', async ({ page }) => {
  const events = await interceptCollect(page)

  await page.goto('/')
  await page.waitForTimeout(300)

  const pageviews = events.filter((e) => e.event === 'pageview')
  expect(pageviews.length).toBeGreaterThanOrEqual(1)
  expect(pageviews[0].siteId).toBe('test-site-id')
  expect(pageviews[0].url).toContain('localhost:4444')
})

test('fires a pageview on pushState SPA navigation', async ({ page }) => {
  const events = await interceptCollect(page)

  await page.goto('/')
  await page.waitForTimeout(300)

  await page.evaluate(() => history.pushState({}, '', '/about'))
  await page.waitForTimeout(300)

  const pageviews = events.filter((e) => e.event === 'pageview')
  expect(pageviews.length).toBeGreaterThanOrEqual(2)

  const lastView = pageviews[pageviews.length - 1]
  expect(lastView.url).toContain('/about')
})

test('sends pageleave with duration when navigating away', async ({ page }) => {
  const events = await interceptCollect(page)

  await page.goto('/')
  await page.waitForTimeout(500)

  await page.evaluate(() => history.pushState({}, '', '/next-page'))
  await page.waitForTimeout(300)

  const leaves = events.filter((e) => e.event === 'pageleave')
  expect(leaves.length).toBeGreaterThanOrEqual(1)

  const leave = leaves[0]
  expect(typeof leave.duration).toBe('number')
  expect(leave.duration).toBeGreaterThan(0)
})

test('does not double-fire pageview when path does not change', async ({ page }) => {
  const events = await interceptCollect(page)

  await page.goto('/')
  await page.waitForTimeout(300)

  const countBefore = events.filter((e) => e.event === 'pageview').length

  await page.evaluate(() => history.pushState({}, '', '/'))
  await page.waitForTimeout(300)

  const countAfter = events.filter((e) => e.event === 'pageview').length
  expect(countAfter).toBe(countBefore)
})

test('sends correct siteId and url in payload', async ({ page }) => {
  const events = await interceptCollect(page)

  await page.goto('/')
  await page.waitForTimeout(300)

  const pv = events.find((e) => e.event === 'pageview')
  expect(pv).toBeDefined()
  expect(pv!.siteId).toBe('test-site-id')
  expect(typeof pv!.screenWidth).toBe('number')
  expect(pv!.screenWidth).toBeGreaterThan(0)
})
