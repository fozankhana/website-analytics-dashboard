'use client'

import { useState } from 'react'
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from 'chart.js'
import { Bar } from 'react-chartjs-2'
import type { UTMRow } from '@/lib/api'

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend)

const PALETTE = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4']

interface Props {
  data: UTMRow[]
  period: string
  onPeriodChange: (p: string) => void
  isLoading?: boolean
}

export function UTMComparisonChart({ data, period, onPeriodChange, isLoading }: Props) {
  const sources = Array.from(new Set(data.map((d) => d.utm_source).filter(Boolean)))
  const mediums = Array.from(new Set(data.map((d) => d.utm_medium).filter(Boolean))) as string[]

  const datasets =
    mediums.length > 0
      ? mediums.map((medium, i) => ({
          label: medium,
          data: sources.map((source) => {
            const row = data.find((d) => d.utm_source === source && d.utm_medium === medium)
            return Number(row?.visitors ?? 0)
          }),
          backgroundColor: PALETTE[i % PALETTE.length],
          borderRadius: 4,
          borderSkipped: false,
        }))
      : [
          {
            label: 'Visitors',
            data: sources.map((source) =>
              data.filter((d) => d.utm_source === source).reduce((s, d) => s + Number(d.visitors), 0)
            ),
            backgroundColor: PALETTE[0],
            borderRadius: 4,
            borderSkipped: false,
          },
        ]

  return (
    <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-700">UTM Campaign Performance</h3>
        <select
          value={period}
          onChange={(e) => onPeriodChange(e.target.value)}
          className="rounded-lg border border-gray-200 px-2 py-1 text-xs text-gray-600 focus:outline-none focus:ring-2 focus:ring-brand-400"
        >
          <option value="today">Today</option>
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
          <option value="90d">Last 90 days</option>
        </select>
      </div>

      {isLoading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-200 border-t-brand-500" style={{ borderTopColor: '#0ea5e9' }} />
        </div>
      ) : sources.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-400">No UTM data for this period</p>
      ) : (
        <div className="relative h-56">
          <Bar
            data={{ labels: sources, datasets }}
            options={{
              indexAxis: 'y',
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: { display: mediums.length > 1, position: 'top', align: 'end' },
                tooltip: { mode: 'index', intersect: false },
              },
              scales: {
                x: { beginAtZero: true, stacked: false, grid: { display: true, color: '#f3f4f6' } },
                y: { stacked: false, grid: { display: false } },
              },
            }}
          />
        </div>
      )}
    </div>
  )
}
