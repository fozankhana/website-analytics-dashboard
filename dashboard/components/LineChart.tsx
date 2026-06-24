'use client'

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler,
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import type { TimeseriesPoint } from '@/lib/api'
import { formatDate } from '@/lib/formatters'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler)

interface Props {
  data: TimeseriesPoint[]
  granularity?: 'day' | 'hour'
}

export function LineChart({ data, granularity = 'day' }: Props) {
  const labels = data.map((d) => formatDate(d.date, granularity))

  return (
    <Line
      data={{
        labels,
        datasets: [
          {
            label: 'Visitors',
            data: data.map((d) => Number(d.visitors)),
            borderColor: '#6366f1',
            backgroundColor: 'rgba(99,102,241,0.08)',
            fill: true,
            tension: 0.4,
            pointRadius: 0,
            borderWidth: 2,
          },
          {
            label: 'Pageviews',
            data: data.map((d) => Number(d.pageviews)),
            borderColor: '#10b981',
            backgroundColor: 'rgba(16,185,129,0.06)',
            fill: true,
            tension: 0.4,
            pointRadius: 0,
            borderWidth: 2,
          },
        ],
      }}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: true, position: 'top', align: 'end' },
          tooltip: { mode: 'index', intersect: false },
        },
        scales: {
          x: { grid: { display: false }, ticks: { maxTicksLimit: 8 } },
          y: { beginAtZero: true, grid: { color: '#f3f4f6' } },
        },
      }}
    />
  )
}
