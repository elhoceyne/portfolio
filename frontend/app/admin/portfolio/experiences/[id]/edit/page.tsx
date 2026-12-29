'use client'

import { useAtomValue } from 'jotai'
import { userAtom, isAuthenticatedAtom } from '@/lib/auth-atoms'
import { useRouter, useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { portfolioApi, type ExperienceData, type MetricItem } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { MetricsEditor } from '@/components/admin/metrics-editor'

export default function EditExperiencePage() {
  const user = useAtomValue(userAtom)
  const isAuthenticated = useAtomValue(isAuthenticatedAtom)
  const router = useRouter()
  const params = useParams()
  const id = Number(params?.id)

  const [loading, setLoading] = useState(true)
  const [title, setTitle] = useState('')
  const [company, setCompany] = useState('')
  const [location, setLocation] = useState('')
  const [employmentType, setEmploymentType] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [highlight, setHighlight] = useState('')
  const [description, setDescription] = useState('')
  const [impactText, setImpactText] = useState('')
  const [tech, setTech] = useState('')
  const [metrics, setMetrics] = useState<MetricItem[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login')
      return
    }
    if (!id) return

    portfolioApi.showExperience(id).then((res) => {
      if (res.data?.experience) {
        const e = res.data.experience as ExperienceData
        setTitle(e.title)
        setCompany(e.company)
        setLocation(e.location ?? '')
        setEmploymentType(e.employment_type ?? '')
        setStart(e.start)
        setEnd(e.end ?? '')
        setHighlight(e.highlight ?? '')
        setDescription(e.description ?? '')
        setImpactText((e.impact_bullets ?? []).join('\n'))
        setTech(e.tech ? e.tech.join(', ') : '')
        setMetrics(e.metrics ?? [])
      }
      setLoading(false)
    })
  }, [isAuthenticated, id, router])

  if (!isAuthenticated || !user) return null
  if (loading) return <p className="p-8 text-muted-foreground">Loading experience…</p>

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    const impact_bullets = impactText.split('\n').map((l) => l.trim()).filter(Boolean)
    const cleanMetrics = metrics.filter((m) => m.label.trim() && m.value.trim())

    const res = await portfolioApi.updateExperience(id, {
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
        <h1 className="mt-1 text-2xl font-bold">Edit Experience & Metrics</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Role Title</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div>
            <label className="text-sm font-medium">Company</label>
            <Input value={company} onChange={(e) => setCompany(e.target.value)} required />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Location</label>
            <Input value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>
          <div>
            <label className="text-sm font-medium">Employment Type</label>
            <Input value={employmentType} onChange={(e) => setEmploymentType(e.target.value)} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium">Start</label>
            <Input value={start} onChange={(e) => setStart(e.target.value)} />
          </div>
          <div>
            <label className="text-sm font-medium">End</label>
            <Input value={end} onChange={(e) => setEnd(e.target.value)} placeholder="Leave blank if current" />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium">Highlight</label>
          <Input value={highlight} onChange={(e) => setHighlight(e.target.value)} />
        </div>

        <div>
          <label className="text-sm font-medium">Description</label>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
        </div>

        <div>
          <label className="text-sm font-medium">Impact Bullets (one per line)</label>
          <Textarea value={impactText} onChange={(e) => setImpactText(e.target.value)} rows={4} />
        </div>

        <MetricsEditor
          metrics={metrics}
          onChange={setMetrics}
          title="Experience Impact Metrics"
          description="Edit or add measurable outcomes for this role."
        />

        <div>
          <label className="text-sm font-medium">Technologies (comma separated)</label>
          <Input value={tech} onChange={(e) => setTech(e.target.value)} />
        </div>

        <div className="flex gap-2 pt-2">
          <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Update Experience'}</Button>
          <Link href="/admin/portfolio/experiences">
            <Button type="button" variant="outline">Cancel</Button>
          </Link>
        </div>
      </form>
    </div>
  )
}
