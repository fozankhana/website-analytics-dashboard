export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return n.toString()
}

export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds) return '0s'
  const s = Math.round(seconds)
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  const rem = s % 60
  return rem > 0 ? `${m}m ${rem}s` : `${m}m`
}

export function formatPercent(value: number | null | undefined): string {
  if (value == null) return '—'
  return `${Number(value).toFixed(1)}%`
}

export function formatChange(change: number | null | undefined): string {
  if (change == null) return '—'
  const pct = (change * 100).toFixed(1)
  return change >= 0 ? `+${pct}%` : `${pct}%`
}

export function formatDate(iso: string, granularity: 'day' | 'hour' = 'day'): string {
  const d = new Date(iso)
  if (granularity === 'hour') {
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', hour12: false })
  }
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
