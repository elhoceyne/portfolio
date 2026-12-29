'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAtomValue } from 'jotai'
import { ArrowLeft, Plus, Save, Trash2, UserCog } from 'lucide-react'
import { isAuthenticatedAtom, userAtom } from '@/lib/auth-atoms'
import { profileApi, type PortfolioProfileData, type ProfileCustomLink } from '@/lib/api'
import { INITIAL_PROFILE } from '@/lib/portfolio-data'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

export default function AdminProfilePage() {
  const user = useAtomValue(userAtom)
  const isAuthenticated = useAtomValue(isAuthenticatedAtom)
  const router = useRouter()

  const [form, setForm] = useState<PortfolioProfileData>(INITIAL_PROFILE)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login')
      return
    }
    profileApi
      .get()
      .then((res) => {
        if (res.data?.profile) {
          setForm({
            ...INITIAL_PROFILE,
            ...res.data.profile,
            custom_links: res.data.profile.custom_links ?? [],
          })
        }
      })
      .finally(() => setLoading(false))
  }, [isAuthenticated, router])

  if (!isAuthenticated || !user) return null

  const setField = <K extends keyof PortfolioProfileData>(key: K, value: PortfolioProfileData[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const updateCustomLink = (index: number, patch: Partial<ProfileCustomLink>) => {
    setForm((prev) => {
      const next = [...(prev.custom_links ?? [])]
      next[index] = { ...next[index], ...patch }
      return { ...prev, custom_links: next }
    })
  }

  const addCustomLink = () => {
    setForm((prev) => ({
      ...prev,
      custom_links: [...(prev.custom_links ?? []), { label: '', url: '' }],
    }))
  }

  const removeCustomLink = (index: number) => {
    setForm((prev) => ({
      ...prev,
      custom_links: (prev.custom_links ?? []).filter((_, i) => i !== index),
    }))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setStatus(null)
    const cleanedLinks = (form.custom_links ?? []).filter(
      (item) => item.label.trim() && item.url.trim(),
    )
    const payload: Partial<PortfolioProfileData> = {
      ...form,
      subheadline: form.subheadline?.trim() || null,
      phone: form.phone?.trim() || null,
      website_url: form.website_url?.trim() || null,
      github_url: form.github_url?.trim() || null,
      linkedin_url: form.linkedin_url?.trim() || null,
      scholar_url: form.scholar_url?.trim() || null,
      researchgate_url: form.researchgate_url?.trim() || null,
      orcid_url: form.orcid_url?.trim() || null,
      twitter_url: form.twitter_url?.trim() || null,
      bmc_url: form.bmc_url?.trim() || null,
      bmc_button_text: form.bmc_button_text?.trim() || 'Buy me a book',
      bmc_emoji: form.bmc_emoji?.trim() || '📖',
      bmc_message: form.bmc_message?.trim() || 'Thank you. Please consider supporting me.',
      custom_links: cleanedLinks,
    }

    const res = await profileApi.update(payload)
    setSaving(false)
    if (res.error) {
      setStatus({ type: 'err', text: res.error })
      return
    }
    if (res.data?.profile) {
      setForm({ ...INITIAL_PROFILE, ...res.data.profile })
    }
    setStatus({ type: 'ok', text: 'Saved! Profile header & contact links are now live.' })
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/admin/portfolio"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Portfolio Admin
          </Link>
          <div className="flex items-center gap-2.5">
            <UserCog className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold">Profile Header &amp; Contact Links</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Updates propagate dynamically to the profile header, contact links, and Buy Me a Coffee footer across all styles.
          </p>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading live profile...</p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Header &amp; Bio</CardTitle>
              <CardDescription>Displayed at the top of the portfolio and /bio page.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="full_name">Full Name</Label>
                  <Input
                    id="full_name"
                    required
                    value={form.full_name}
                    onChange={(e) => setField('full_name', e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    value={form.location || ''}
                    onChange={(e) => setField('location', e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="headline">Header Bio Line (Main Hook)</Label>
                <Textarea
                  id="headline"
                  required
                  rows={2}
                  value={form.headline}
                  onChange={(e) => setField('headline', e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Contact &amp; Academic Links</CardTitle>
              <CardDescription>Leave any optional field blank to hide that link.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setField('email', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="website_url">Website URL</Label>
                <Input
                  id="website_url"
                  type="url"
                  value={form.website_url || ''}
                  onChange={(e) => setField('website_url', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="github_url">GitHub URL</Label>
                <Input
                  id="github_url"
                  type="url"
                  value={form.github_url || ''}
                  onChange={(e) => setField('github_url', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="linkedin_url">LinkedIn URL</Label>
                <Input
                  id="linkedin_url"
                  type="url"
                  value={form.linkedin_url || ''}
                  onChange={(e) => setField('linkedin_url', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="scholar_url">Google Scholar URL</Label>
                <Input
                  id="scholar_url"
                  type="url"
                  value={form.scholar_url || ''}
                  onChange={(e) => setField('scholar_url', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="researchgate_url">ResearchGate URL</Label>
                <Input
                  id="researchgate_url"
                  type="url"
                  value={form.researchgate_url || ''}
                  onChange={(e) => setField('researchgate_url', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="orcid_url">ORCID URL (Optional)</Label>
                <Input
                  id="orcid_url"
                  type="url"
                  value={form.orcid_url || ''}
                  onChange={(e) => setField('orcid_url', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="twitter_url">X / Twitter URL (Optional)</Label>
                <Input
                  id="twitter_url"
                  type="url"
                  value={form.twitter_url || ''}
                  onChange={(e) => setField('twitter_url', e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Buy Me a Coffee (Footer-Only Blended Support)</CardTitle>
              <CardDescription>Rendered exclusively inside the footer across every style.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="bmc_url">Buy Me a Coffee URL</Label>
                <Input
                  id="bmc_url"
                  type="url"
                  value={form.bmc_url || ''}
                  onChange={(e) => setField('bmc_url', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bmc_button_text">Button Label</Label>
                <Input
                  id="bmc_button_text"
                  value={form.bmc_button_text || ''}
                  onChange={(e) => setField('bmc_button_text', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bmc_emoji">Emoji</Label>
                <Input
                  id="bmc_emoji"
                  value={form.bmc_emoji || ''}
                  onChange={(e) => setField('bmc_emoji', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bmc_message">Support Message</Label>
                <Input
                  id="bmc_message"
                  value={form.bmc_message || ''}
                  onChange={(e) => setField('bmc_message', e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Custom Links</CardTitle>
                <CardDescription>Optional additional contact or social links.</CardDescription>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addCustomLink}>
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Link
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {(form.custom_links ?? []).length === 0 ? (
                <p className="text-xs text-muted-foreground">No custom links added.</p>
              ) : (
                (form.custom_links ?? []).map((item, idx) => (
                  <div key={idx} className="grid grid-cols-[1fr_2fr_auto] items-center gap-2">
                    <Input
                      placeholder="Label"
                      value={item.label}
                      onChange={(e) => updateCustomLink(idx, { label: e.target.value })}
                    />
                    <Input
                      type="url"
                      placeholder="https://..."
                      value={item.url}
                      onChange={(e) => updateCustomLink(idx, { url: e.target.value })}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Remove link"
                      onClick={() => removeCustomLink(idx)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {status && (
            <div
              className={`rounded-md border px-4 py-2.5 text-sm ${
                status.type === 'ok'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'border-destructive/40 bg-destructive/10 text-destructive'
              }`}
            >
              {status.text}
            </div>
          )}

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              <Save className="mr-2 h-4 w-4" />
              {saving ? 'Saving...' : 'Save Profile & Contact Links'}
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
