import Link from 'next/link'
import { api } from '@/lib/api'
import type { Site } from '@/lib/api'

const TOKEN = process.env.NEXT_PUBLIC_DEMO_TOKEN ?? ''

async function getSites(): Promise<Site[]> {
  try {
    return await api.sites.list(TOKEN)
  } catch {
    return []
  }
}

export default async function HomePage() {
  const sites = await getSites()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Your Sites</h1>
      </div>

      {!TOKEN && (
        <div className="rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
          Set <code className="font-mono">NEXT_PUBLIC_DEMO_TOKEN</code> in{' '}
          <code className="font-mono">.env.local</code> to authenticate with the backend.
        </div>
      )}

      {sites.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-gray-200 py-16 text-center">
          <p className="text-gray-500">No sites yet.</p>
          <p className="mt-1 text-sm text-gray-400">
            Add a site via the API: <code className="font-mono">POST /api/sites</code>
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sites.map((site) => (
            <Link
              key={site.id}
              href={`/${site.id}`}
              className="block rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition hover:border-indigo-200 hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-gray-900">{site.name}</p>
                  <p className="mt-0.5 text-sm text-gray-500">{site.domain}</p>
                </div>
                <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">
                  active
                </span>
              </div>
              <p className="mt-4 text-xs text-gray-400">
                Added {new Date(site.created_at).toLocaleDateString()}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
