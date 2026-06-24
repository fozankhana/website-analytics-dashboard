'use client'

import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from 'chart.js'
import { Bar } from 'react-chartjs-2'

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend)

interface Dataset {
  label: string
  data: number[]
  color?: string
}

interface Props {
  labels: string[]
  datasets: Dataset[]
  horizontal?: boolean
}

const PALETTE = [
  '#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4',
]

export function BarChart({ labels, datasets, horizontal = false }: Props) {
  return (
    <Bar
      data={{
        labels,
        datasets: datasets.map((d, i) => ({
          label: d.label,
          data: d.data,
          backgroundColor: d.color ?? PALETTE[i % PALETTE.length],
          borderRadius: 4,
          borderSkipped: false,
        })),
      }}
      options={{
        indexAxis: horizontal ? 'y' : 'x',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: datasets.length > 1, position: 'top', align: 'end' } },
        scales: {
          x: { grid: { display: !horizontal } },
          y: { grid: { display: horizontal }, beginAtZero: true },
        },
      }}
    />
  )
}
