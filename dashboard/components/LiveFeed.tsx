'use client'

import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import type { LiveEvent } from '@/lib/api'

interface Props {
  siteId: string
  token: string
}

function countryFlag(code: string | null): string {
  if (!code || code.length !== 2) return '🌐'
  return code
    .toUpperCase()
    .replace(/./g, (ch) => String.fromCodePoint(127397 + ch.charCodeAt(0)))
}

export function LiveFeed({ siteId, token }: Props) {
  const [events, setEvents] = useState<LiveEvent[]>([])
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    const es = api.createLiveFeed(siteId, token)

    es.onopen = () => setConnected(true)

    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data)
        if (Array.isArray(data.events)) {
          setEvents(data.events.slice(0, 10))
        }
      } catch { /* ignore malformed */ }
    }

    es.onerror = () => {
      setConnected(false)
      es.close()
    }

    return () => es.close()
  }, [siteId, token])

  return (
    <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-700">Live Feed</h3>
        <span className="flex items-center gap-1.5 text-xs text-gray-400">
          <span
            className={`h-1.5 w-1.5 rounded-full ${connected ? 'bg-green-500' : 'bg-gray-300'}`}
          />
          {connected ? 'live' : 'connecting…'}
        </span>
      </div>

      {events.length === 0 ? (
        <p className="py-4 text-center text-sm text-gray-400">No recent activity</p>
      ) : (
        <ul className="space-y-2">
          {events.map((ev, i) => (
            <li key={i} className="flex items-center gap-2 text-sm">
              <span className="text-base leading-none">{countryFlag(ev.country)}</span>
              <span className="flex-1 truncate font-mono text-gray-700" title={ev.pathname}>
                {ev.pathname}
              </span>
              {ev.referrer_source && (
                <span className="flex-shrink-0 rounded bg-gray-50 px-1.5 py-0.5 text-xs text-gray-400">
                  {ev.referrer_source}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
