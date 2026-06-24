'use client'

import { useEffect, useState } from 'react'
import { api } from '@/lib/api'

interface Props {
  siteId: string
  token: string
}

export function RealTimeCounter({ siteId, token }: Props) {
  const [count, setCount] = useState<number | null>(null)

  useEffect(() => {
    const poll = async () => {
      try {
        const data = await api.stats.summary(siteId, 'today', token)
        setCount(Number(data.visitors))
      } catch { /* silent */ }
    }

    poll()
    const id = setInterval(poll, 30_000)
    return () => clearInterval(id)
  }, [siteId, token])

  return (
    <div className="flex items-center gap-2">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
      </span>
      <span className="text-sm font-medium text-gray-700">
        {count == null ? '…' : count} online today
      </span>
    </div>
  )
}
