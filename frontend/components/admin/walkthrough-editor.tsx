'use client'

import { useState } from 'react'
import { Plus, Trash2, Upload, Crosshair } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { mediaApi, type WalkthroughStep } from '@/lib/api'

interface WalkthroughEditorProps {
  steps: WalkthroughStep[]
  onChange: (next: WalkthroughStep[]) => void
}

export function WalkthroughEditor({ steps, onChange }: WalkthroughEditorProps) {
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null)

  const addStep = () => {
    onChange([
      ...steps,
      {
        title: '',
        caption: '',
        image: '',
        cursorX: 50,
        cursorY: 50,
        durationMs: 4800,
      },
    ])
  }

  const updateStep = (index: number, patch: Partial<WalkthroughStep>) => {
    onChange(steps.map((s, idx) => (idx === index ? { ...s, ...patch } : s)))
  }

  const removeStep = (index: number) => {
    onChange(steps.filter((_, idx) => idx !== index))
  }

  const handleUpload = async (index: number, file: File | undefined) => {
    if (!file) return
    setUploadingIdx(index)
    const res = await mediaApi.upload(file)
    setUploadingIdx(null)
    if (res.data?.url) {
      updateStep(index, { image: res.data.url })
    } else if (res.error) {
      alert(res.error)
    }
  }

  const handlePreviewClick = (index: number, e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100)
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100)
    updateStep(index, {
      cursorX: Math.max(4, Math.min(96, x)),
      cursorY: Math.max(4, Math.min(96, y)),
    })
  }

  return (
    <div className="space-y-4 rounded-xl border border-border bg-card/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-foreground">16:9 Human-Pace Walkthrough Steps</h3>
          <p className="text-xs text-muted-foreground">
            Upload or paste 1920×1080 capture URLs, then click directly on the 16:9 preview to place the guided cursor hotspot.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={addStep}>
          <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Step
        </Button>
      </div>

      {steps.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
          No walkthrough steps configured yet.
        </p>
      ) : (
        <div className="space-y-5">
          {steps.map((step, idx) => (
            <div key={idx} className="space-y-3 rounded-lg border border-border bg-background/70 p-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-primary">Step {idx + 1}</span>
                <Button type="button" variant="ghost" size="sm" onClick={() => removeStep(idx)}>
                  <Trash2 className="mr-1 h-3.5 w-3.5 text-destructive" /> Remove
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-muted-foreground">Chapter Title</label>
                  <Input
                    value={step.title}
                    onChange={(e) => updateStep(idx, { title: e.target.value })}
                    placeholder="Real-Time Kitchen Queue"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-muted-foreground">Pace Duration (ms)</label>
                  <Input
                    type="number"
                    min={2000}
                    max={15000}
                    step={200}
                    value={step.durationMs ?? 4800}
                    onChange={(e) => updateStep(idx, { durationMs: Number(e.target.value) || 4800 })}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-muted-foreground">Outcome Caption</label>
                <Textarea
                  rows={2}
                  value={step.caption}
                  onChange={(e) => updateStep(idx, { caption: e.target.value })}
                  placeholder="Describe the concrete user or business outcome shown on this screen."
                />
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  value={step.image}
                  onChange={(e) => updateStep(idx, { image: e.target.value })}
                  placeholder="/captures/servos/step-1.webp"
                />
                <label className="inline-flex cursor-pointer items-center justify-center rounded-md border border-border bg-secondary px-3 py-2 text-xs font-medium hover:bg-secondary/80">
                  <Upload className="mr-1.5 h-3.5 w-3.5" />
                  {uploadingIdx === idx ? 'Uploading…' : 'Upload 16:9'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleUpload(idx, e.target.files?.[0])}
                  />
                </label>
              </div>

              {step.image && !step.image.startsWith('blueprint:') && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Crosshair className="h-3.5 w-3.5 text-primary" />
                      Click anywhere on the 16:9 frame to move the human cursor hotspot
                    </span>
                    <span className="font-mono">
                      X: {step.cursorX}% · Y: {step.cursorY}%
                    </span>
                  </div>
                  <div
                    onClick={(e) => handlePreviewClick(idx, e)}
                    className="relative aspect-video w-full cursor-crosshair overflow-hidden rounded-lg border border-border bg-black"
                  >
                    <img
                      src={step.image}
                      alt={step.title || `Step ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <span
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-primary/90 p-1.5 shadow-lg"
                      style={{ left: `${step.cursorX}%`, top: `${step.cursorY}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
