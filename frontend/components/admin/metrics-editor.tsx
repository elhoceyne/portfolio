'use client'

import { Plus, Trash2, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { MetricItem } from '@/lib/api'

interface MetricsEditorProps {
  metrics: MetricItem[]
  onChange: (next: MetricItem[]) => void
  title?: string
  description?: string
}

export function MetricsEditor({
  metrics,
  onChange,
  title = 'Verified Performance & Impact Metrics',
  description = 'Add measurable stats such as load-tested users, response latency (ms), throughput (RPS), or active tenants.',
}: MetricsEditorProps) {
  const addMetric = () => {
    onChange([...metrics, { label: '', value: '', unit: '', detail: '', verified: true }])
  }

  const updateRow = (index: number, patch: Partial<MetricItem>) => {
    const next = metrics.map((row, idx) => (idx === index ? { ...row, ...patch } : row))
    onChange(next)
  }

  const removeRow = (index: number) => {
    onChange(metrics.filter((_, idx) => idx !== index))
  }

  return (
    <div className="space-y-4 rounded-xl border border-border bg-card/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={addMetric}>
          <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Metric
        </Button>
      </div>

      {metrics.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
          No metrics added yet. Click &ldquo;Add Metric&rdquo; to attach measurable stats (e.g. Avg Response: 185 ms).
        </p>
      ) : (
        <div className="space-y-3">
          {metrics.map((metric, idx) => (
            <div key={idx} className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-background/70 p-3 md:grid-cols-12">
              <div className="md:col-span-3">
                <label className="mb-1 block text-[11px] font-medium text-muted-foreground">Label</label>
                <Input
                  value={metric.label}
                  onChange={(e) => updateRow(idx, { label: e.target.value })}
                  placeholder="Avg Response"
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-[11px] font-medium text-muted-foreground">Value</label>
                <Input
                  value={metric.value}
                  onChange={(e) => updateRow(idx, { value: e.target.value })}
                  placeholder="185"
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-[11px] font-medium text-muted-foreground">Unit</label>
                <Input
                  value={metric.unit ?? ''}
                  onChange={(e) => updateRow(idx, { unit: e.target.value })}
                  placeholder="ms / users"
                />
              </div>
              <div className="md:col-span-3">
                <label className="mb-1 block text-[11px] font-medium text-muted-foreground">Context / Source</label>
                <Input
                  value={metric.detail ?? ''}
                  onChange={(e) => updateRow(idx, { detail: e.target.value })}
                  placeholder="k6 1M-user benchmark"
                />
              </div>
              <div className="flex items-end justify-between gap-2 md:col-span-2">
                <label className="flex cursor-pointer items-center gap-1.5 pb-2 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={metric.verified ?? true}
                    onChange={(e) => updateRow(idx, { verified: e.target.checked })}
                  />
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  Verified
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeRow(idx)}
                  aria-label="Remove metric"
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
