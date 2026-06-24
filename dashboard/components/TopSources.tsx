import type { SourceRow } from '@/lib/api'

interface Props {
  sources: SourceRow[]
}

export function TopSources({ sources }: Props) {
  const max = sources.reduce((m, s) => Math.max(m, Number(s.visitors)), 1)

  return (
    <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
      <h3 className="mb-4 text-sm font-semibold text-gray-700">Traffic Sources</h3>

      {sources.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-400">No data yet</p>
      ) : (
        <div className="space-y-3">
          {sources.map((s) => (
            <div key={s.source}>
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-gray-800">{s.source}</span>
                <span className="tabular-nums text-gray-500">
                  {Number(s.visitors).toLocaleString()} visitors
                </span>
              </div>
              <div className="mt-1 h-1 rounded bg-gray-100">
                <div
                  className="h-1 rounded bg-brand-400 transition-all"
                  style={{ width: `${(Number(s.visitors) / max) * 100}%`, backgroundColor: '#38bdf8' }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
