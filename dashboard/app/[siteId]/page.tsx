'use client'

import { useEffect, useState, useCallback } from 'react'
import { MetricCard } from '@/components/MetricCard'
import { LineChart } from '@/components/LineChart'
import { TopPages } from '@/components/TopPages'
import { TopSources } from '@/components/TopSources'
import { DeviceBreakdown } from '@/components/DeviceBreakdown'
import { RealTimeCounter } from '@/components/RealTimeCounter'
import { LiveFeed } from '@/components/LiveFeed'
import { UTMComparisonChart } from '@/components/UTMComparisonChart'
import { api } from '@/lib/api'
import type {
  Summary,
  TimeseriesPoint,
  PageRow,
  SourceRow,
  DevicesData,
  CountryRow,
  UTMRow,
} from '@/lib/api'
import { formatNumber, formatDuration, formatPercent } from '@/lib/formatters'

const TOKEN = process.env.NEXT_PUBLIC_DEMO_TOKEN ?? ''

type Period = 'today' | '7d' | '30d' | '90d'

interface Props {
  params: { siteId: string }
}

export default function SiteDashboard({ params }: Props) {
  const { siteId } = params

  const [period, setPeriod] = useState<Period>('7d')
  const [utmPeriod, setUtmPeriod] = useState<Period>('7d')

  const [summary, setSummary] = useState<Summary | null>(null)
  const [timeseries, setTimeseries] = useState<TimeseriesPoint[]>([])
  const [pages, setPages] = useState<PageRow[]>([])
  const [sources, setSources] = useState<SourceRow[]>([])
  const [devices, setDevices] = useState<DevicesData | null>(null)
  const [countries, setCountries] = useState<CountryRow[]>([])
  const [utmData, setUtmData] = useState<UTMRow[]>([])
  const [loading, setLoading] = useState(true)
  const [utmLoading, setUtmLoading] = useState(false)

  const loadData = useCallback(async (p: Period) => {
    setLoading(true)
    try {
      const [sum, ts, pgs, srcs, devs, ctrs] = await Promise.all([
        api.stats.summary(siteId, p, TOKEN),
        api.stats.timeseries(siteId, p, TOKEN),
        api.stats.pages(siteId, p, TOKEN),
        api.stats.sources(siteId, p, TOKEN),
        api.stats.devices(siteId, p, TOKEN),
        api.stats.countries(siteId, p, TOKEN),
      ])
      setSummary(sum)
      setTimeseries(ts)
      setPages(pgs)
      setSources(srcs)
      setDevices(devs)
      setCountries(ctrs)
    } catch (err) {
      console.error('Failed to load analytics:', err)
    } finally {
      setLoading(false)
    }
  }, [siteId])

  const loadUtm = useCallback(async (p: Period) => {
    setUtmLoading(true)
    try {
      const data = await api.stats.utm(siteId, p, TOKEN)
      setUtmData(data)
    } catch { /* silent */ } finally {
      setUtmLoading(false)
    }
  }, [siteId])

  useEffect(() => { loadData(period) }, [loadData, period])
  useEffect(() => { loadUtm(utmPeriod) }, [loadUtm, utmPeriod])

  const granularity = period === 'today' ? 'hour' : 'day'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 font-mono">{siteId}</p>
        </div>
        <div className="flex items-center gap-4">
          <RealTimeCounter siteId={siteId} token={TOKEN} />
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as Period)}
            className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-300"
          >
            <option value="today">Today</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
          </select>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricCard
          label="Unique Visitors"
          value={loading ? '…' : formatNumber(Number(summary?.visitors ?? 0))}
          change={summary?.visitorChange}
        />
        <MetricCard
          label="Pageviews"
          value={loading ? '…' : formatNumber(Number(summary?.pageviews ?? 0))}
        />
        <MetricCard
          label="Bounce Rate"
          value={loading ? '…' : formatPercent(Number(summary?.bounce_rate ?? 0))}
        />
        <MetricCard
          label="Avg. Duration"
          value={loading ? '…' : formatDuration(Number(summary?.avg_duration ?? 0))}
        />
      </div>

      {/* Time series */}
      <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
        <h3 className="mb-4 text-sm font-semibold text-gray-700">Visitors & Pageviews</h3>
        <div className="h-64">
          {timeseries.length > 0 ? (
            <LineChart data={timeseries} granularity={granularity} />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-gray-400">
              {loading ? 'Loading…' : 'No data for this period'}
            </div>
          )}
        </div>
      </div>

      {/* Pages + Sources */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <TopPages pages={pages} isLoading={loading} />
        </div>
        <div className="lg:col-span-2">
          <TopSources sources={sources} />
        </div>
      </div>

      {/* Devices + Countries + Live Feed */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <DeviceBreakdown data={devices} />

        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-gray-700">Top Countries</h3>
          {countries.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-400">No data yet</p>
          ) : (
            <ul className="space-y-2">
              {countries.slice(0, 8).map((c) => (
                <li key={c.country} className="flex items-center justify-between text-sm">
                  <span className="text-gray-700">{c.country}</span>
                  <span className="tabular-nums text-gray-500">
                    {Number(c.visitors).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <LiveFeed siteId={siteId} token={TOKEN} />
      </div>

      {/* UTM Campaigns */}
      <UTMComparisonChart
        data={utmData}
        period={utmPeriod}
        onPeriodChange={(p) => setUtmPeriod(p as Period)}
        isLoading={utmLoading}
      />
    </div>
  )
}
