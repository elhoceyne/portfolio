function getApiUrl(): string {
  if (typeof window !== 'undefined') {
    return '/backend-api';
  }
  return process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api';
}

export interface ApiResponse<T = unknown> {
  data?: T
  error?: string
}

export interface MetricItem {
  label: string;
  value: string;
  unit?: string;
  detail?: string;
  verified?: boolean;
}

export interface WalkthroughStep {
  title: string;
  caption: string;
  image: string;
  cursorX: number;
  cursorY: number;
  durationMs?: number;
}

export interface BlogData {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  cover_image: string | null;
  content_json: unknown;
  content_markdown: string | null;
  author_id: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  author: {
    id: number;
    name: string;
    email: string;
  };
  tags: Array<{
    id: number;
    name: string;
    slug: string;
  }>;
}

export interface TagData {
  id: number;
  name: string;
  slug: string;
  blogs_count: number;
}

export interface ExperienceData {
  id: number;
  slug?: string | null;
  title: string;
  company: string;
  location?: string | null;
  employment_type?: string | null;
  start: string;
  end: string | null;
  description: string | null;
  highlight: string | null;
  impact_bullets?: string[] | null;
  metrics?: MetricItem[] | null;
  tech: string[] | null;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface ProjectData {
  id: number;
  slug?: string | null;
  title: string;
  tagline?: string | null;
  category: string | null;
  pillar?: 'product' | 'enterprise' | 'iot' | 'research' | string | null;
  description: string | null;
  architecture_summary?: string | null;
  link: string | null;
  live_url?: string | null;
  repo_url?: string | null;
  video_url?: string | null;
  poster_url?: string | null;
  is_live?: boolean;
  tech: string[] | null;
  screenshots?: string[] | null;
  walkthrough_steps?: WalkthroughStep[] | null;
  metrics?: MetricItem[] | null;
  featured: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface EducationData {
  id: number;
  title: string;
  institution: string;
  start: string;
  end: string;
  thesis: string | null;
  details: string | null;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface PublicationData {
  id: number;
  slug?: string | null;
  title: string;
  category?: 'paper' | 'oss_pr' | 'benchmark' | 'thesis' | 'certification' | string | null;
  status?: string | null;
  authors: string | null;
  publication: string | null;
  link: string | null;
  metrics?: MetricItem[] | null;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

import type { LiveAppTelemetry } from '@/lib/portfolio-data'

export interface ProfileCustomLink {
  label: string;
  url: string;
}

export interface PortfolioProfileData {
  id?: number;
  full_name: string;
  headline: string;
  subheadline?: string | null;
  location: string;
  availability_text?: string | null;
  email: string;
  phone?: string | null;
  website_url?: string | null;
  github_url?: string | null;
  linkedin_url?: string | null;
  scholar_url?: string | null;
  researchgate_url?: string | null;
  orcid_url?: string | null;
  twitter_url?: string | null;
  bmc_url?: string | null;
  bmc_button_text?: string | null;
  bmc_emoji?: string | null;
  bmc_message?: string | null;
  custom_links?: ProfileCustomLink[];
  updated_at?: string | null;
}

export interface PortfolioOverviewData {
  projects: ProjectData[];
  experiences: ExperienceData[];
  educations: EducationData[];
  publications: PublicationData[];
  benchmarks?: LiveAppTelemetry[];
}

async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  try {
    const token = typeof window !== 'undefined'
      ? localStorage.getItem('auth_token')
      : null

    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers as Record<string, string> || {}),
    }

    const res = await fetch(`${getApiUrl()}${endpoint}`, {
      ...options,
      headers,
    })

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({ error: 'Request failed' }))
      return { error: errorData.error || errorData.message || `HTTP ${res.status}` }
    }

    const data = await res.json()
    return { data }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Network error' }
  }
}

export const mediaApi = {
  async upload(file: File) {
    const formData = new FormData()
    formData.append('file', file)
    return fetchApi<{ url: string; path: string; id: number; name: string; size: number; mime_type: string }>('/upload', {
      method: 'POST',
      body: formData,
    })
  },

  async list() {
    return fetchApi<{ media: Array<{ id: number; url: string; name: string; size: number; mime_type: string; created_at: string }> }>('/media')
  },

  async delete(mediaId: number) {
    return fetchApi<{ message: string }>(`/media/${mediaId}`, {
      method: 'DELETE',
    })
  },
}

export const blogApi = {
  async list(params?: { published?: boolean; tag?: string; per_page?: number }) {
    const query = new URLSearchParams();
    if (params?.published) query.set('published', 'true');
    if (params?.tag) query.set('tag', params.tag);
    if (params?.per_page) query.set('per_page', String(params.per_page));
    const qs = query.toString();
    return fetchApi<{ data: BlogData[]; meta: Record<string, unknown> }>(`/blogs${qs ? `?${qs}` : ''}`);
  },

  async show(slug: string) {
    return fetchApi<{ blog: BlogData }>(`/blogs/${slug}`);
  },

  async store(data: {
    title: string;
    description?: string;
    cover_image?: string;
    content_json?: unknown;
    content_markdown?: string;
    tags?: string[];
    published?: boolean;
  }) {
    return fetchApi<{ blog: BlogData }>('/blogs', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async update(slug: string, data: Partial<{
    title: string;
    description: string;
    cover_image: string;
    content_json: unknown;
    content_markdown: string;
    tags: string[];
    published: boolean;
  }>) {
    return fetchApi<{ blog: BlogData }>(`/blogs/${slug}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async destroy(slug: string) {
    return fetchApi<{ message: string }>(`/blogs/${slug}`, {
      method: 'DELETE',
    });
  },
}

export const tagApi = {
  async list() {
    return fetchApi<{ tags: TagData[] }>('/tags');
  },
}

export const profileApi = {
  async get() {
    return fetchApi<{ profile: PortfolioProfileData }>('/portfolio/profile', {
      cache: 'no-store',
    });
  },

  async update(data: Partial<PortfolioProfileData>) {
    return fetchApi<{ profile: PortfolioProfileData; message?: string }>('/portfolio/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
}

export const portfolioApi = {
  async overview() {
    return fetchApi<PortfolioOverviewData>('/portfolio/overview');
  },

  async experiences() {
    return fetchApi<{ experiences: ExperienceData[] }>('/portfolio/experiences');
  },

  async showExperience(id: number) {
    return fetchApi<{ experience: ExperienceData }>(`/portfolio/experiences/${id}`);
  },

  async storeExperience(data: Partial<ExperienceData> & { title: string; company: string; start: string }) {
    return fetchApi<{ experience: ExperienceData }>('/portfolio/experiences', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateExperience(id: number, data: Partial<ExperienceData>) {
    return fetchApi<{ experience: ExperienceData }>(`/portfolio/experiences/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async destroyExperience(id: number) {
    return fetchApi<{ message: string }>(`/portfolio/experiences/${id}`, {
      method: 'DELETE',
    });
  },

  async projects() {
    return fetchApi<{ projects: ProjectData[] }>('/portfolio/projects');
  },

  async showProject(id: number) {
    return fetchApi<{ project: ProjectData }>(`/portfolio/projects/${id}`);
  },

  async storeProject(data: Partial<ProjectData> & { title: string }) {
    return fetchApi<{ project: ProjectData }>('/portfolio/projects', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateProject(id: number, data: Partial<ProjectData>) {
    return fetchApi<{ project: ProjectData }>(`/portfolio/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async destroyProject(id: number) {
    return fetchApi<{ message: string }>(`/portfolio/projects/${id}`, {
      method: 'DELETE',
    });
  },

  async educations() {
    return fetchApi<{ educations: EducationData[] }>('/portfolio/educations');
  },

  async showEducation(id: number) {
    return fetchApi<{ education: EducationData }>(`/portfolio/educations/${id}`);
  },

  async storeEducation(data: Partial<EducationData> & { title: string; institution: string }) {
    return fetchApi<{ education: EducationData }>('/portfolio/educations', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateEducation(id: number, data: Partial<EducationData>) {
    return fetchApi<{ education: EducationData }>(`/portfolio/educations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async destroyEducation(id: number) {
    return fetchApi<{ message: string }>(`/portfolio/educations/${id}`, {
      method: 'DELETE',
    });
  },

  async publications() {
    return fetchApi<{ publications: PublicationData[] }>('/portfolio/publications');
  },

  async showPublication(id: number) {
    return fetchApi<{ publication: PublicationData }>(`/portfolio/publications/${id}`);
  },

  async storePublication(data: Partial<PublicationData> & { title: string }) {
    return fetchApi<{ publication: PublicationData }>('/portfolio/publications', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updatePublication(id: number, data: Partial<PublicationData>) {
    return fetchApi<{ publication: PublicationData }>(`/portfolio/publications/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async destroyPublication(id: number) {
    return fetchApi<{ message: string }>(`/portfolio/publications/${id}`, {
      method: 'DELETE',
    });
  },
}
