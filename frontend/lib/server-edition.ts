import fs from 'node:fs/promises'
import path from 'node:path'
import { getEditionMeta, type EditionId } from '@/components/portfolio/shared/types'
import {
  INITIAL_EDUCATIONS,
  INITIAL_EXPERIENCES,
  INITIAL_PROJECTS,
  INITIAL_PUBLICATIONS,
} from '@/lib/portfolio-data'
import type { PortfolioOverviewData } from '@/lib/api'

export function resolveServerEdition(raw?: string | null): EditionId | 'hub' {
  const candidate = raw || process.env.PORTFOLIO_STYLE || 'hub'
  if (!candidate || candidate === 'hub') return 'hub'
  const meta = getEditionMeta(candidate)
  return meta ? meta.id : 'hub'
}

export async function readJsonSafe<T>(relativePath: string): Promise<T | null> {
  try {
    const fullPath = path.join(process.cwd(), relativePath)
    const raw = await fs.readFile(fullPath, 'utf8')
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export async function fetchLiveOverviewSafe(): Promise<PortfolioOverviewData> {
  const apiBase = process.env.NEXT_PUBLIC_API_URL
  if (apiBase) {
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 900)
      const res = await fetch(`${apiBase}/portfolio/overview`, {
        cache: 'no-store',
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      })
      clearTimeout(timer)
      if (res.ok) {
        const data = (await res.json()) as PortfolioOverviewData
        return {
          projects: data?.projects?.length ? data.projects : INITIAL_PROJECTS,
          experiences: data?.experiences?.length ? data.experiences : INITIAL_EXPERIENCES,
          educations: data?.educations?.length ? data.educations : INITIAL_EDUCATIONS,
          publications: data?.publications?.length ? data.publications : INITIAL_PUBLICATIONS,
        }
      }
    } catch {
      // Fallback to verified static data
    }
  }

  return {
    projects: INITIAL_PROJECTS,
    experiences: INITIAL_EXPERIENCES,
    educations: INITIAL_EDUCATIONS,
    publications: INITIAL_PUBLICATIONS,
  }
}
