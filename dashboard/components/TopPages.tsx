import type { PageRow } from '@/lib/api'
import { formatDuration } from '@/lib/formatters'

interface Props {
  pages: PageRow[]
  isLoading?: boolean
}

export function TopPages({ pages, isLoading }: Props) {
  const max = pages.reduce((m, p) => Math.max(m, Number(p.pageviews)), 1)

  return (
    <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
      <h3 className="mb-4 text-sm font-semibold text-gray-700">Top Pages</h3>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-6 animate-pulse rounded bg-gray-100" />
          ))}
        </div>
      ) : pages.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-400">No data yet</p>
      ) : (
        <div className="space-y-2">
          {pages.map((p) => (
            <div key={p.pathname}>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span
                  className="max-w-xs truncate font-mono text-gray-800"
                  title={p.pathname}
                >
                  {p.pathname}
                </span>
                <span className="flex-shrink-0 tabular-nums text-gray-500">
                  {Number(p.pageviews).toLocaleString()}
                </span>
              </div>
              <div className="mt-1 h-1 rounded bg-gray-100">
                <div
                  className="h-1 rounded bg-indigo-400 transition-all"
                  style={{ width: `${(Number(p.pageviews) / max) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && pages.length > 0 && (
        <table className="mt-4 w-full text-xs text-gray-500">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="pb-1 text-left font-medium">Page</th>
              <th className="pb-1 text-right font-medium">Views</th>
              <th className="pb-1 text-right font-medium">Visitors</th>
              <th className="pb-1 text-right font-medium">Avg time</th>
            </tr>
          </thead>
          <tbody>
            {pages.map((p) => (
              <tr key={`row-${p.pathname}`} className="border-b border-gray-50 last:border-0">
                <td className="py-1 font-mono truncate max-w-[200px]">{p.pathname}</td>
                <td className="py-1 text-right tabular-nums">{Number(p.pageviews).toLocaleString()}</td>
                <td className="py-1 text-right tabular-nums">{Number(p.visitors).toLocaleString()}</td>
                <td className="py-1 text-right">{formatDuration(Number(p.avg_duration))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
