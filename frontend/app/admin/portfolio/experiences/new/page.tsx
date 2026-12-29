'use client'

import { useAtomValue } from 'jotai'
import { userAtom, isAuthenticatedAtom } from '@/lib/auth-atoms'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { portfolioApi, type MetricItem } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { MetricsEditor } from '@/components/admin/metrics-editor'

export default function NewExperiencePage() {
  const user = useAtomValue(userAtom)
  const isAuthenticated = useAtomValue(isAuthenticatedAtom)
  const router = useRouter()

  const [title, setTitle] = useState('')
  const [company, setCompany] = useState('')
  const [location, setLocation] = useState('')
  const [employmentType, setEmploymentType] = useState('Full-time')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [highlight, setHighlight] = useState('')
  const [description, setDescription] = useState('')
  const [impactText, setImpactText] = useState('')
  const [tech, setTech] = useState('')
  const [metrics, setMetrics] = useState<MetricItem[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!isAuthenticated) router.push('/login')
  }, [isAuthenticated, router])

  if (!isAuthenticated || !user) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    const impact_bullets = impactText.split('\n').map((l) => l.trim()).filter(Boolean)
    const cleanMetrics = metrics.filter((m) => m.label.trim() && m.value.trim())

    const res = await portfolioApi.storeExperience({
      title,
      company,
      location: location || null,
      employment_type: employmentType || null,
      start,
      end: end || null,
      description: description || null,
      highlight: highlight || null,
      impact_bullets,
      metrics: cleanMetrics,
      tech: tech ? tech.split(',').map((t) => t.trim()).filter(Boolean) : null,
      sort_order: 0,
    })
    setSaving(false)
    if (!res.error) router.push('/admin/portfolio/experiences')
    else alert(res.error)
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-6">
        <Link href="/admin/portfolio/experiences" className="text-sm text-muted-foreground hover:text-foreground">
          ← Experiences
        </Link>
        <h1 className="mt-1 text-2xl font-bold">New Professional Experience</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Role Title</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div>
            <label className="text-sm font-medium">Company / Organization</label>
            <Input value={company} onChange={(e) => setCompany(e.target.value)} required />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Location</label>
            <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Algiers · On-site / Remote" />
          </div>
          <div>
            <label className="text-sm font-medium">Employment Type</label>
            <Input value={employmentType} onChange={(e) => setEmploymentType(e.target.value)} placeholder="Full-time / Co-Founder / Freelance" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium">Start (YYYY-MM)</label>
            <Input value={start} onChange={(e) => setStart(e.target.value)} placeholder="2026-11" required />
          </div>
          <div>
            <label className="text-sm font-medium">End (blank if Present)</label>
            <Input value={end} onChange={(e) => setEnd(e.target.value)} placeholder="Leave blank if current" />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium">Key Highlight</label>
          <Input value={highlight} onChange={(e) => setHighlight(e.target.value)} />
        </div>

        <div>
          <label className="text-sm font-medium">Summary</label>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
        </div>

        <div>
          <label className="text-sm font-medium">Impact Bullets (one per line)</label>
          <Textarea value={impactText} onChange={(e) => setImpactText(e.target.value)} rows={4} placeholder="Engineered atomic reservation ledger..." />
        </div>

        <MetricsEditor
          metrics={metrics}
          onChange={setMetrics}
          title="Experience Impact Metrics"
          description="Add quantified role outcomes (e.g., Tested Scale: 1M Users, Avg API Latency: 185 ms, Commits: 140+)."
        />

        <div>
          <label className="text-sm font-medium">Technologies (comma separated)</label>
          <Input value={tech} onChange={(e) => setTech(e.target.value)} />
        </div>

        <div className="flex gap-2 pt-2">
          <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Create Experience'}</Button>
          <Link href="/admin/portfolio/experiences">
            <Button type="button" variant="outline">Cancel</Button>
          </Link>
        </div>
      </form>
    </div>
  )
}
