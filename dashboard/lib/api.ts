export interface Site {
  id: string
  domain: string
  name: string
  api_key?: string
  created_at: string
}

export interface Summary {
  pageviews: string
  sessions: string
  visitors: string
  avg_duration: string | null
  bounce_rate: string | null
  visitorChange: number | null
}

export interface TimeseriesPoint {
  date: string
  pageviews: string
  visitors: string
}

export interface PageRow {
  pathname: string
  pageviews: string
  visitors: string
  avg_duration: string | null
}

export interface SourceRow {
  source: string
  pageviews: string
  visitors: string
}

export interface DeviceRow {
  device_type: string
  visitors: string
}

export interface BrowserRow {
  browser: string
  visitors: string
}

export interface OsRow {
  os: string
  visitors: string
}

export interface DevicesData {
  devices: DeviceRow[]
  browsers: BrowserRow[]
  os: OsRow[]
}

export interface CountryRow {
  country: string
  visitors: string
  pageviews: string
}

export interface UTMRow {
  utm_source: string
  utm_medium: string | null
  utm_campaign: string | null
  visitors: string
  pageviews: string
}

export interface FunnelStep {
  step: string
  users: number
  dropOffPct: number
}

export interface LiveEvent {
  pathname: string
  country: string | null
  referrer_source: string | null
  created_at: string
}

export interface LivePayload {
  events: LiveEvent[]
  timestamp: string
}

function resolveBase(): string {
  if (typeof window === 'undefined') {
    return process.env.BACKEND_URL ?? 'http://localhost:3001'
  }
  return ''
}

async function apiFetch<T>(path: string, token: string): Promise<T> {
  const base = resolveBase()
  const res = await fetch(`${base}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(`API ${res.status}: ${path}`)
  return res.json() as Promise<T>
}

export const api = {
  sites: {
    list: (token: string) => apiFetch<Site[]>('/api/sites', token),
    get: (id: string, token: string) => apiFetch<Site>(`/api/sites/${id}`, token),
    create: (domain: string, name: string, token: string) =>
      fetch('/api/sites', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ domain, name }),
      }).then((r) => r.json() as Promise<Site>),
    delete: (id: string, token: string) =>
      fetch(`/api/sites/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }),
  },

  stats: {
    summary: (siteId: string, period: string, token: string) =>
      apiFetch<Summary>(`/api/stats/${siteId}/summary?period=${period}`, token),

    timeseries: (siteId: string, period: string, token: string) =>
      apiFetch<TimeseriesPoint[]>(`/api/stats/${siteId}/timeseries?period=${period}`, token),

    pages: (siteId: string, period: string, token: string) =>
      apiFetch<PageRow[]>(`/api/stats/${siteId}/pages?period=${period}`, token),

    sources: (siteId: string, period: string, token: string) =>
      apiFetch<SourceRow[]>(`/api/stats/${siteId}/sources?period=${period}`, token),

    devices: (siteId: string, period: string, token: string) =>
      apiFetch<DevicesData>(`/api/stats/${siteId}/devices?period=${period}`, token),

    countries: (siteId: string, period: string, token: string) =>
      apiFetch<CountryRow[]>(`/api/stats/${siteId}/countries?period=${period}`, token),

    utm: (siteId: string, period: string, token: string) =>
      apiFetch<UTMRow[]>(`/api/stats/${siteId}/utm?period=${period}`, token),

    funnel: (siteId: string, steps: string[], token: string) =>
      apiFetch<FunnelStep[]>(
        `/api/stats/${siteId}/funnel?steps=${encodeURIComponent(steps.join(','))}`,
        token
      ),
  },

  createLiveFeed: (siteId: string, token: string): EventSource => {
    return new EventSource(`/api/stats/${siteId}/live?token=${encodeURIComponent(token)}`)
  },
}
