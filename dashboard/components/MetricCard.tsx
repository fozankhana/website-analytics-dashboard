import { clsx } from 'clsx'

interface Props {
  label: string
  value: string | number
  change?: number | null
  sub?: string
}

export function MetricCard({ label, value, change, sub }: Props) {
  const positive = change != null && change >= 0
  const negative = change != null && change < 0

  return (
    <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-gray-900">{value}</p>
      {change != null && (
        <p
          className={clsx('mt-1 text-sm font-medium', {
            'text-green-600': positive,
            'text-red-500': negative,
          })}
        >
          {positive ? '↑' : '↓'} {Math.abs(change * 100).toFixed(1)}% vs last period
        </p>
      )}
      {sub && <p className="mt-1 text-xs text-gray-400">{sub}</p>}
    </div>
  )
}
