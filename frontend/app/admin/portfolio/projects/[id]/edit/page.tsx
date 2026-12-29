'use client'

import { useAtomValue } from 'jotai'
import { userAtom, isAuthenticatedAtom } from '@/lib/auth-atoms'
import { useRouter, useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { portfolioApi, mediaApi, type MetricItem, type ProjectData, type WalkthroughStep } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { MetricsEditor } from '@/components/admin/metrics-editor'
import { WalkthroughEditor } from '@/components/admin/walkthrough-editor'

export default function EditProjectPage() {
  const user = useAtomValue(userAtom)
  const isAuthenticated = useAtomValue(isAuthenticatedAtom)
  const router = useRouter()
  const params = useParams()
  const id = Number(params?.id)

  const [loading, setLoading] = useState(true)
  const [title, setTitle] = useState('')
  const [tagline, setTagline] = useState('')
  const [category, setCategory] = useState('')
  const [pillar, setPillar] = useState('product')
  const [description, setDescription] = useState('')
  const [architectureSummary, setArchitectureSummary] = useState('')
  const [liveUrl, setLiveUrl] = useState('')
  const [repoUrl, setRepoUrl] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [posterUrl, setPosterUrl] = useState('')
  const [uploadingVideo, setUploadingVideo] = useState(false)
  const [isLive, setIsLive] = useState(false)
  const [tech, setTech] = useState('')
  const [featured, setFeatured] = useState(false)
  const [metrics, setMetrics] = useState<MetricItem[]>([])
  const [walkthroughSteps, setWalkthroughSteps] = useState<WalkthroughStep[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login')
      return
    }
    if (!id) return

    portfolioApi.showProject(id).then((res) => {
      if (res.data?.project) {
        const p = res.data.project as ProjectData
        setTitle(p.title)
        setTagline(p.tagline ?? '')
        setCategory(p.category ?? '')
        setPillar(p.pillar ?? 'product')
        setDescription(p.description ?? '')
        setArchitectureSummary(p.architecture_summary ?? '')
        setLiveUrl(p.live_url ?? p.link ?? '')
        setRepoUrl(p.repo_url ?? '')
        setVideoUrl(p.video_url ?? '')
        setPosterUrl(p.poster_url ?? '')
        setIsLive(Boolean(p.is_live))
        setTech(p.tech ? p.tech.join(', ') : '')
        setFeatured(Boolean(p.featured))
        setMetrics(p.metrics ?? [])
        setWalkthroughSteps(p.walkthrough_steps ?? [])
      }
      setLoading(false)
    })
  }, [isAuthenticated, id, router])

  if (!isAuthenticated || !user) return null
  if (loading) return <p className="p-8 text-muted-foreground">Loading project…</p>

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    const cleanMetrics = metrics.filter((m) => m.label.trim() && m.value.trim())
    const cleanSteps = walkthroughSteps.filter((s) => s.title.trim() && s.image.trim())
    const res = await portfolioApi.updateProject(id, {
      title,
      tagline: tagline || null,
      category: category || null,
      pillar,
      description: description || null,
      architecture_summary: architectureSummary || null,
      link: liveUrl || repoUrl || null,
      live_url: liveUrl || null,
      repo_url: repoUrl || null,
      video_url: videoUrl || null,
      poster_url: posterUrl || null,
      is_live: isLive,
      tech: tech ? tech.split(',').map((t) => t.trim()).filter(Boolean) : null,
      screenshots: cleanSteps.map((s) => s.image),
      walkthrough_steps: cleanSteps,
      metrics: cleanMetrics,
      featured,
    })
    setSaving(false)
    if (!res.error) router.push('/admin/portfolio/projects')
    else alert(res.error)
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-6">
        <Link href="/admin/portfolio/projects" className="text-sm text-muted-foreground hover:text-foreground">
          ← Projects
        </Link>
        <h1 className="mt-1 text-2xl font-bold">Edit Project & Telemetry</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Title</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div>
            <label className="text-sm font-medium">Category</label>
            <Input value={category} onChange={(e) => setCategory(e.target.value)} />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium">Outcome Tagline</label>
          <Input value={tagline} onChange={(e) => setTagline(e.target.value)} />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="text-sm font-medium">Pillar</label>
            <select
              value={pillar}
              onChange={(e) => setPillar(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
            >
              <option value="product">Product</option>
              <option value="enterprise">Enterprise</option>
              <option value="iot">IoT / Hardware</option>
              <option value="research">Research</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium">Live URL</label>
            <Input value={liveUrl} onChange={(e) => setLiveUrl(e.target.value)} />
          </div>
          <div>
            <label className="text-sm font-medium">Public Repo URL</label>
            <Input value={repoUrl} onChange={(e) => setRepoUrl(e.target.value)} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="text-sm font-medium">E2E Walkthrough Video URL (16:9 MP4)</label>
            <div className="mt-1 flex gap-2">
              <Input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="/videos/project.mp4 or uploaded URL" />
              <label className="inline-flex h-9 shrink-0 cursor-pointer items-center rounded-md border border-input px-3 text-xs font-medium hover:bg-secondary">
                {uploadingVideo ? 'Uploading…' : 'Upload MP4'}
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    setUploadingVideo(true)
                    const up = await mediaApi.upload(file)
                    setUploadingVideo(false)
                    if (up.data?.url) setVideoUrl(up.data.url)
                    else if (up.error) alert(up.error)
                  }}
                />
              </label>
            </div>
          </div>
          <div>
            <label className="text-sm font-medium">Video Poster Image URL (WebP)</label>
            <Input className="mt-1" value={posterUrl} onChange={(e) => setPosterUrl(e.target.value)} placeholder="/videos/project-poster.webp" />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium">Description</label>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
        </div>

        <div>
          <label className="text-sm font-medium">System Architecture Summary</label>
          <Textarea value={architectureSummary} onChange={(e) => setArchitectureSummary(e.target.value)} rows={2} />
        </div>

        <div>
          <label className="text-sm font-medium">Stack Spec (comma separated)</label>
          <Input value={tech} onChange={(e) => setTech(e.target.value)} />
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
            Featured Flagship Case Study
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isLive} onChange={(e) => setIsLive(e.target.checked)} />
            Live Production Deployment
          </label>
        </div>

        <MetricsEditor metrics={metrics} onChange={setMetrics} />
        <WalkthroughEditor steps={walkthroughSteps} onChange={setWalkthroughSteps} />

        <div className="flex gap-2 pt-2">
          <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Update Project'}</Button>
          <Link href="/admin/portfolio/projects">
            <Button type="button" variant="outline">Cancel</Button>
          </Link>
        </div>
      </form>
    </div>
  )
}
