import fs from 'node:fs/promises'
import path from 'node:path'
import { resolveEditionId, type EditionId } from '@/components/portfolio/shared/types'
import {
  INITIAL_EDUCATIONS,
  INITIAL_EXPERIENCES,
  INITIAL_PROFILE,
  INITIAL_PROJECTS,
  INITIAL_PUBLICATIONS,
} from '@/lib/portfolio-data'
import type { PortfolioOverviewData, PortfolioProfileData } from '@/lib/api'

export function resolveServerEdition(): EditionId {
  return (
    resolveEditionId(
      process.env.NEXT_PUBLIC_LOCKED_EDITION ||
        process.env.PORTFOLIO_STYLE ||
        process.env.NEXT_PUBLIC_PORTFOLIO_STYLE,
    ) ?? 'plain-minimal'
  )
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

export async function fetchLiveProfileSafe(): Promise<PortfolioProfileData> {
  const apiBase = process.env.BACKEND_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL
  if (apiBase) {
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 600)
      const res = await fetch(`${apiBase.replace(/\/$/, '')}/portfolio/profile`, {
        cache: 'no-store',
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      })
      clearTimeout(timer)
      if (res.ok) {
        const data = (await res.json()) as { profile?: PortfolioProfileData }
        if (data?.profile?.full_name) {
          return {
            ...INITIAL_PROFILE,
            ...data.profile,
          }
        }
      }
    } catch {
      // Fall back to verified static profile defaults
    }
  }

  return INITIAL_PROFILE
}

export async function fetchLiveOverviewSafe(): Promise<PortfolioOverviewData> {
  return {
    projects: INITIAL_PROJECTS,
    experiences: INITIAL_EXPERIENCES,
    educations: INITIAL_EDUCATIONS,
    publications: INITIAL_PUBLICATIONS,
    benchmarks: [],
  }
}
