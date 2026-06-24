'use client'

import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js'
import { Doughnut } from 'react-chartjs-2'
import type { DevicesData } from '@/lib/api'

ChartJS.register(ArcElement, Tooltip, Legend)

const DEVICE_COLORS: Record<string, string> = {
  desktop: '#0ea5e9',
  mobile:  '#f59e0b',
  tablet:  '#10b981',
  bot:     '#6b7280',
}

interface Props {
  data: DevicesData | null
}

export function DeviceBreakdown({ data }: Props) {
  const devices = data?.devices ?? []
  const labels = devices.map((d) => d.device_type ?? 'unknown')
  const values = devices.map((d) => Number(d.visitors))
  const colors = labels.map((l) => DEVICE_COLORS[l] ?? '#d1d5db')

  return (
    <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
      <h3 className="mb-4 text-sm font-semibold text-gray-700">Devices</h3>

      {devices.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-400">No data yet</p>
      ) : (
        <div className="relative h-48">
          <Doughnut
            data={{
              labels,
              datasets: [
                {
                  data: values,
                  backgroundColor: colors,
                  borderWidth: 2,
                  borderColor: '#fff',
                },
              ],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              cutout: '65%',
              plugins: {
                legend: { position: 'right', labels: { boxWidth: 12, font: { size: 12 } } },
              },
            }}
          />
        </div>
      )}
    </div>
  )
}
