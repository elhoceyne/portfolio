'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { format } from 'date-fns'
import {
  Calendar,
  Tag,
  ArrowRight,
  ArrowLeft,
  Search,
  BookOpen,
  User,
  Clock,
  Compass,
  Cpu,
} from 'lucide-react'
import {
  blogApi,
  tagApi,
  type BlogData,
  type PortfolioProfileData,
  type TagData,
} from '@/lib/api'
import { withStyleQuery, type EditionId } from '@/components/portfolio/shared/types'
import {
  EDITION_PAGE_PRESETS,
  EditionPageFrame,
} from '@/components/portfolio/editions/edition-page-frame'
import { RichTextViewer } from '@/components/rich-text-viewer'
import { cn } from '@/lib/utils'

interface BlogsEditionViewProps {
  activeStyle: EditionId | 'hub'
  styleQuery?: string | null
  initialProfile?: PortfolioProfileData | null
}

function BlueprintCrosshairs() {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 left-2 font-mono text-[11px] leading-none text-[#38BDF8]/75"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 right-2 font-mono text-[11px] leading-none text-[#38BDF8]/75"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1.5 left-2 font-mono text-[11px] leading-none text-[#38BDF8]/75"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-2 bottom-1.5 font-mono text-[11px] leading-none text-[#38BDF8]/75"
      >
        +
      </span>
    </>
  )
}

function VoxelStuds() {
  return (
    <span className="inline-flex items-center gap-1" aria-hidden="true">
      <span className="h-2 w-2 border border-[#1B5E20]/40 bg-[#7BC950]" />
      <span className="h-2 w-2 border border-[#1B5E20]/40 bg-[#2E7D32]" />
      <span className="h-2 w-2 border border-[#1B5E20]/40 bg-[#F4E7C5]" />
    </span>
  )
}

export function BlogsEditionView({
  activeStyle,
  styleQuery = null,
  initialProfile = null,
}: BlogsEditionViewProps) {
  const preset = EDITION_PAGE_PRESETS[activeStyle] ?? EDITION_PAGE_PRESETS.hub
  const [blogs, setBlogs] = useState<BlogData[]>([])
  const [tags, setTags] = useState<TagData[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedTag, setSelectedTag] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    Promise.all([blogApi.list({ published: true }), tagApi.list()])
      .then(([blogsRes, tagsRes]) => {
        if (blogsRes.data?.data) setBlogs(blogsRes.data.data)
        if (tagsRes.data?.tags) setTags(tagsRes.data.tags)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const filteredBlogs = blogs.filter((blog) => {
    const matchesTag = selectedTag ? blog.tags.some((t) => t.slug === selectedTag) : true
    const matchesSearch = searchQuery
      ? blog.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        blog.description?.toLowerCase().includes(searchQuery.toLowerCase())
      : true
    return matchesTag && matchesSearch
  })

  const homeHref = withStyleQuery('/', styleQuery)
  const bioHref = withStyleQuery('/bio', styleQuery)
  const workHref = withStyleQuery('/#work', styleQuery)

  /* =====================================================================
     0. PLAIN MINIMAL — Blank-HTML Text-First Writing Index
     ===================================================================== */
  if (activeStyle === 'plain-minimal') {
    const linkClass = 'text-[#0055CC] underline underline-offset-2 hover:text-[#003388]'
    return (
      <EditionPageFrame
        activeStyle={activeStyle}
        styleQuery={styleQuery}
        initialProfile={initialProfile}
      >
        <main className="mx-auto max-w-[720px] px-5 py-10 sm:py-12">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            <Link href={homeHref} className={linkClass}>
              ← Back to portfolio
            </Link>
            <Link href={bioHref} className={linkClass}>
              Bio (/bio)
            </Link>
          </div>

          <header className="mt-5">
            <h1 className="text-2xl font-bold tracking-tight text-[#111111]">Writing</h1>
          </header>

          <div className="mt-5 space-y-3">
            <input
              type="search"
              aria-label="Search notes"
              placeholder="Filter notes by title or keyword..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full max-w-sm border border-[#D4D4D4] bg-[#FFFFFF] px-2.5 py-1.5 text-sm text-[#111111] outline-none focus:border-[#0055CC]"
            />

            {tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs">
                <span className="text-[#444444]">Topics:</span>
                <button
                  type="button"
                  onClick={() => setSelectedTag(null)}
                  className={
                    selectedTag === null
                      ? 'cursor-pointer bg-transparent p-0 font-semibold text-[#111111] underline underline-offset-2'
                      : `cursor-pointer bg-transparent p-0 ${linkClass}`
                  }
                >
                  all ({blogs.length})
                </button>
                {tags.map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => setSelectedTag(tag.slug)}
                    className={
                      selectedTag === tag.slug
                        ? 'cursor-pointer bg-transparent p-0 font-semibold text-[#111111] underline underline-offset-2'
                        : `cursor-pointer bg-transparent p-0 ${linkClass}`
                    }
                  >
                    {tag.name} ({tag.blogs_count})
                  </button>
                ))}
              </div>
            )}
          </div>

          <hr className="my-7 border-0 border-t border-[#E5E5E5]" />

          {loading ? (
            <p className="font-mono text-xs text-[#555555]">Loading notes...</p>
          ) : filteredBlogs.length === 0 ? (
            <div className="space-y-2 text-sm text-[#444444]">
              <p className="font-semibold text-[#111111]">
                {searchQuery ? 'No matching articles.' : 'No published articles yet.'}
              </p>
              <p>
                {searchQuery
                  ? 'Clear your search query to view all available engineering notes.'
                  : 'Engineering write-ups and research notes published from the portfolio CMS appear here.'}
              </p>
              <div>
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('')
                      setSelectedTag(null)
                    }}
                    className={`cursor-pointer bg-transparent p-0 text-sm ${linkClass}`}
                  >
                    Reset filters
                  </button>
                ) : (
                  <Link href={workHref} className={linkClass}>
                    Explore shipped systems →
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <ul className="space-y-6">
              {filteredBlogs.map((blog) => (
                <li key={blog.id} className="space-y-1">
                  <div className="font-mono text-xs text-[#555555]">
                    {blog.published_at ? format(new Date(blog.published_at), 'yyyy-MM-dd') : 'Draft'}{' '}
                    · {blog.author.name}
                  </div>
                  <h2 className="text-base font-semibold">
                    <Link
                      href={withStyleQuery(`/blogs/${blog.slug}`, styleQuery)}
                      className={linkClass}
                    >
                      {blog.title}
                    </Link>
                  </h2>
                  {blog.description && (
                    <p className="text-sm leading-relaxed text-[#222222]">{blog.description}</p>
                  )}
                  {blog.tags.length > 0 && (
                    <div className="font-mono text-xs text-[#555555]">
                      Tags: {blog.tags.map((t) => t.name).join(' · ')}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </main>
      </EditionPageFrame>
    )
  }

  /* =====================================================================
     1. GAMEPAD CONSOLE — SOUALA-BOY SP IPS Glass Console Bezel
     ===================================================================== */
  if (activeStyle === 'gamepad-console') {
    return (
      <EditionPageFrame
        activeStyle={activeStyle}
        styleQuery={styleQuery}
        initialProfile={initialProfile}
      >
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
          <div className="rounded-2xl border-4 border-[#0A0E14] bg-[#0B1017] p-5 text-[#F1F5F9] shadow-[0_14px_40px_rgba(0,0,0,0.55)] sm:p-7">
            {/* Top Cartridge Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#263244] pb-4 font-mono text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={homeHref}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#38F28D]/40 bg-[#38F28D]/10 px-3 py-1.5 font-semibold text-[#38F28D] transition hover:bg-[#38F28D] hover:text-[#09110D]"
                >
                  <span>[◄ RETURN TO CONSOLE]</span>
                </Link>
                <Link
                  href={bioHref}
                  className="rounded-md border border-[#2C3545] bg-[#141D2B] px-2.5 py-1.5 text-[#94A3B8] transition hover:border-[#38F28D]/50 hover:text-[#38F28D]"
                >
                  [07:BIO]
                </Link>
                <span className="rounded-md border border-[#38F28D] bg-[#38F28D]/15 px-2.5 py-1.5 font-bold text-[#38F28D]">
                  [08:BLOGS]
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-[#94A3B8]">
                <span className="h-2 w-2 rounded-full bg-[#38F28D] shadow-[0_0_8px_#38F28D]" aria-hidden="true" />
                <span>SOUALA-BOY SP · FIELD LOGS</span>
              </div>
            </div>

            <header className="mt-6 rounded-xl border border-[#263244] bg-[#101824] p-5 sm:p-6">
              <div className="font-mono text-[11px] text-[#38F28D]">
                // ENGINEERING_LOGS :: CARTRIDGE_LIBRARY
              </div>
              <h1 className="mt-1.5 font-mono text-3xl font-bold uppercase tracking-[-0.02em] text-[#F1F5F9] sm:text-4xl">
                Writing &amp; Engineering Notes
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-[#94A3B8]">
                Architecture notes, production benchmarks, open-source patches, and quantum computing research.
              </p>
              <div className="mt-4 flex flex-wrap gap-2 font-mono text-[11px]">
                <span className="rounded border border-[#38F28D]/45 bg-[#38F28D]/10 px-2.5 py-1 font-semibold text-[#38F28D]">
                  ARTICLES: {blogs.length}
                </span>
                <span className="rounded border border-[#38F28D]/45 bg-[#38F28D]/10 px-2.5 py-1 font-semibold text-[#38F28D]">
                  TOPICS: {tags.length}
                </span>
                <span className="rounded border border-[#38F28D]/45 bg-[#38F28D]/10 px-2.5 py-1 font-semibold text-[#38F28D]">
                  MODE: IPS READ
                </span>
              </div>
            </header>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[230px_minmax(0,1fr)]">
              <aside className="space-y-4 rounded-xl border border-[#263244] bg-[#101824] p-4">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#38F28D]"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    placeholder="SEARCH LOGS..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[#2C3545] bg-[#0B1017] pl-9 pr-3 font-mono text-xs text-[#F1F5F9] outline-none focus:border-[#38F28D]"
                  />
                </div>
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 lg:flex-col">
                    <button
                      type="button"
                      onClick={() => setSelectedTag(null)}
                      className={cn(
                        'rounded-md border px-3 py-1.5 text-left font-mono text-xs transition',
                        selectedTag === null
                          ? 'border-[#38F28D] bg-[#38F28D] font-bold text-[#09110D]'
                          : 'border-[#2C3545] bg-[#0B1017] text-[#94A3B8] hover:border-[#38F28D]/50',
                      )}
                    >
                      ALL LOGS ({blogs.length})
                    </button>
                    {tags.map((tag) => (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => setSelectedTag(tag.slug)}
                        className={cn(
                          'rounded-md border px-3 py-1.5 text-left font-mono text-xs transition',
                          selectedTag === tag.slug
                            ? 'border-[#38F28D] bg-[#38F28D] font-bold text-[#09110D]'
                            : 'border-[#2C3545] bg-[#0B1017] text-[#94A3B8] hover:border-[#38F28D]/50',
                        )}
                      >
                        {tag.name} ({tag.blogs_count})
                      </button>
                    ))}
                  </div>
                )}
              </aside>

              <div>
                {loading ? (
                  <div className="space-y-4">
                    {[1, 2].map((i) => (
                      <div key={i} className="h-32 animate-pulse rounded-xl border border-[#263244] bg-[#101824] p-5" />
                    ))}
                  </div>
                ) : filteredBlogs.length === 0 ? (
                  <div className="rounded-xl border border-[#263244] bg-[#101824] p-8 text-center sm:p-10">
                    <BookOpen className="mx-auto h-8 w-8 text-[#38F28D]" aria-hidden="true" />
                    <h2 className="mt-3 font-mono text-base font-bold uppercase text-[#F1F5F9]">
                      {searchQuery ? 'NO MATCHING CARTRIDGES' : 'NO PUBLISHED LOGS YET'}
                    </h2>
                    <p className="mx-auto mt-1.5 max-w-md text-xs text-[#94A3B8]">
                      {searchQuery
                        ? 'Clear your search query to view all available engineering notes.'
                        : 'Engineering write-ups and research notes published from the portfolio CMS appear here.'}
                    </p>
                    <div className="mt-5 flex justify-center">
                      {searchQuery ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('')
                            setSelectedTag(null)
                          }}
                          className="rounded-md bg-[#38F28D] px-4 py-2 font-mono text-xs font-bold text-[#09110D]"
                        >
                          RESET FILTERS [B]
                        </button>
                      ) : (
                        <Link
                          href={workHref}
                          className="inline-flex items-center gap-1.5 rounded-md bg-[#38F28D] px-4 py-2 font-mono text-xs font-bold text-[#09110D]"
                        >
                          <span>EXPLORE SHIPPED SYSTEMS</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredBlogs.map((blog) => (
                      <Link
                        key={blog.id}
                        href={withStyleQuery(`/blogs/${blog.slug}`, styleQuery)}
                        className="group flex flex-col overflow-hidden rounded-xl border border-[#263244] bg-[#101824] transition hover:border-[#38F28D] md:flex-row"
                      >
                        {blog.cover_image && (
                          <div className="relative h-44 shrink-0 overflow-hidden md:h-auto md:w-56">
                            <Image
                              src={blog.cover_image}
                              alt={blog.title}
                              fill
                              className="object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          </div>
                        )}
                        <div className="flex flex-1 flex-col justify-between p-5">
                          <div>
                            <div className="flex items-center gap-2 font-mono text-[11px] text-[#38F28D]">
                              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>
                                {blog.published_at ? format(new Date(blog.published_at), 'MMM d, yyyy') : 'Draft'}
                              </span>
                              <span>·</span>
                              <span className="text-[#94A3B8]">{blog.author.name}</span>
                            </div>
                            <h2 className="mt-2 font-mono text-base font-bold text-[#F1F5F9] group-hover:text-[#38F28D]">
                              {blog.title}
                            </h2>
                            {blog.description && (
                              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#94A3B8]">
                                {blog.description}
                              </p>
                            )}
                          </div>
                          <div className="mt-4 flex items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-1.5">
                              {blog.tags.map((tag) => (
                                <span
                                  key={tag.id}
                                  className="inline-flex items-center gap-1 rounded border border-[#38F28D]/35 bg-[#0B1017] px-2 py-0.5 font-mono text-[10px] text-[#38F28D]"
                                >
                                  <Tag className="h-2.5 w-2.5" aria-hidden="true" />
                                  {tag.name}
                                </span>
                              ))}
                            </div>
                            <ArrowRight className="h-4 w-4 shrink-0 text-[#38F28D]" aria-hidden="true" />
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </EditionPageFrame>
    )
  }

  /* =====================================================================
     2. TABLE WORKBENCH — Spreadsheet Ledger Table
     ===================================================================== */
  if (activeStyle === 'table-workbench') {
    return (
      <EditionPageFrame
        activeStyle={activeStyle}
        styleQuery={styleQuery}
        initialProfile={initialProfile}
      >
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <div className="border border-[#CBD5E1] bg-white shadow-xs">
            {/* Formula Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CBD5E1] bg-[#E9EEF5] px-3 py-2 font-mono text-xs text-[#0F172A]">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={homeHref}
                  className="inline-flex items-center gap-1 border border-[#CBD5E1] bg-white px-2 py-0.5 text-[11px] font-medium text-[#1D4ED8] hover:bg-[#EFF6FF]"
                >
                  <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                  <span>WORKBOOK</span>
                </Link>
                <span className="border border-[#CBD5E1] bg-white px-2 py-0.5 font-bold text-[#1D4ED8]">
                  A1:D{Math.max(filteredBlogs.length + 1, 2)}
                </span>
                <span className="font-bold italic text-[#475569]">fx</span>
                <span>=SHEET(&quot;NOTES&quot;)</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-[#475569]">
                <span>MATCHING: {filteredBlogs.length}</span>
                <Link href={bioHref} className="text-[#1D4ED8] hover:underline">
                  OPEN(&quot;BIO_CV&quot;)
                </Link>
              </div>
            </div>

            {/* Sheet Header + Filter Toolbar */}
            <div className="border-b border-[#CBD5E1] bg-white p-4 sm:p-5">
              <h1 className="font-mono text-2xl font-bold tracking-[-0.02em] text-[#0F172A] sm:text-3xl">
                Writing &amp; Engineering Notes
              </h1>
              <p className="mt-1 text-xs text-[#475569] sm:text-sm">
                Architecture notes, production benchmarks, open-source patches, and quantum computing research.
              </p>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full sm:max-w-xs">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    placeholder='FILTER(title, "...")'
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-8 w-full border border-[#CBD5E1] bg-[#F8FAFC] pl-8 pr-3 font-mono text-xs text-[#0F172A] outline-none focus:border-[#1D4ED8] focus:bg-white"
                  />
                </div>
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    <button
                      type="button"
                      onClick={() => setSelectedTag(null)}
                      className={cn(
                        'border px-2.5 py-1 font-mono text-[11px] transition',
                        selectedTag === null
                          ? 'border-[#1D4ED8] bg-[#1D4ED8] font-semibold text-white'
                          : 'border-[#CBD5E1] bg-[#F5F7FA] text-[#475569] hover:bg-white',
                      )}
                    >
                      ALL ({blogs.length})
                    </button>
                    {tags.map((tag) => (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => setSelectedTag(tag.slug)}
                        className={cn(
                          'border px-2.5 py-1 font-mono text-[11px] transition',
                          selectedTag === tag.slug
                            ? 'border-[#1D4ED8] bg-[#1D4ED8] font-semibold text-white'
                            : 'border-[#CBD5E1] bg-[#F5F7FA] text-[#475569] hover:bg-white',
                        )}
                      >
                        {tag.name} ({tag.blogs_count})
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Spreadsheet Table */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#CBD5E1] bg-[#F5F7FA] font-mono text-[11px] text-[#475569]">
                    <th className="w-11 border-r border-[#CBD5E1] px-2 py-2 text-center">#</th>
                    <th className="border-r border-[#CBD5E1] px-3 py-2">A · Date</th>
                    <th className="border-r border-[#CBD5E1] px-3 py-2">B · Note &amp; Summary</th>
                    <th className="border-r border-[#CBD5E1] px-3 py-2">C · Tags</th>
                    <th className="px-3 py-2 text-right">D · Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#CBD5E1]">
                  {loading ? (
                    <tr>
                      <td className="border-r border-[#CBD5E1] bg-[#F5F7FA] px-2 py-6 text-center font-mono text-[11px] text-[#64748B]">
                        01
                      </td>
                      <td colSpan={4} className="px-4 py-6 font-mono text-xs text-[#64748B]">
                        Loading ledger rows...
                      </td>
                    </tr>
                  ) : filteredBlogs.length === 0 ? (
                    <tr>
                      <td className="border-r border-[#CBD5E1] bg-[#F5F7FA] px-2 py-8 text-center font-mono text-[11px] text-[#64748B]">
                        01
                      </td>
                      <td colSpan={4} className="bg-white p-8 text-center">
                        <BookOpen className="mx-auto h-7 w-7 text-[#1D4ED8]" aria-hidden="true" />
                        <h2 className="mt-2 font-mono text-sm font-bold text-[#0F172A]">
                          {searchQuery ? '0 rows matched query' : 'No published articles yet'}
                        </h2>
                        <p className="mx-auto mt-1 max-w-md text-xs text-[#475569]">
                          {searchQuery
                            ? 'Clear your search query to view all available engineering notes.'
                            : 'Engineering write-ups and research notes published from the portfolio CMS appear here.'}
                        </p>
                        <div className="mt-4 flex justify-center">
                          {searchQuery ? (
                            <button
                              type="button"
                              onClick={() => {
                                setSearchQuery('')
                                setSelectedTag(null)
                              }}
                              className="border border-[#1D4ED8] bg-[#1D4ED8] px-3.5 py-1.5 font-mono text-xs font-semibold text-white"
                            >
                              RESET FILTER
                            </button>
                          ) : (
                            <Link
                              href={workHref}
                              className="inline-flex items-center gap-1.5 border border-[#1D4ED8] bg-[#1D4ED8] px-3.5 py-1.5 font-mono text-xs font-semibold text-white"
                            >
                              <span>OPEN SYSTEMS SHEET</span>
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredBlogs.map((blog, idx) => (
                      <tr key={blog.id} className="bg-white hover:bg-[#F8FAFC]">
                        <td className="border-r border-[#CBD5E1] bg-[#F5F7FA] px-2 py-3 text-center font-mono text-[11px] text-[#64748B]">
                          {String(idx + 1).padStart(2, '0')}
                        </td>
                        <td className="border-r border-[#CBD5E1] px-3 py-3 font-mono text-xs whitespace-nowrap text-[#475569]">
                          {blog.published_at ? format(new Date(blog.published_at), 'yyyy-MM-dd') : 'DRAFT'}
                        </td>
                        <td className="border-r border-[#CBD5E1] px-3 py-3">
                          <Link
                            href={withStyleQuery(`/blogs/${blog.slug}`, styleQuery)}
                            className="font-semibold text-[#0F172A] hover:text-[#1D4ED8] hover:underline"
                          >
                            {blog.title}
                          </Link>
                          {blog.description && (
                            <p className="mt-1 line-clamp-2 text-xs text-[#475569]">{blog.description}</p>
                          )}
                        </td>
                        <td className="border-r border-[#CBD5E1] px-3 py-3">
                          <div className="flex flex-wrap gap-1">
                            {blog.tags.map((tag) => (
                              <span
                                key={tag.id}
                                className="border border-[#CBD5E1] bg-[#F5F7FA] px-1.5 py-0.5 font-mono text-[10px] text-[#475569]"
                              >
                                {tag.name}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-xs whitespace-nowrap">
                          <Link
                            href={withStyleQuery(`/blogs/${blog.slug}`, styleQuery)}
                            className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline"
                          >
                            <span>READ</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </EditionPageFrame>
    )
  }

  /* =====================================================================
     3. FLIP-TILE WALL — Pop-Bauhaus Poster Bento Blocks
     ===================================================================== */
  if (activeStyle === 'flip-tile-wall') {
    const stripColors = ['#FFE14D', '#38D878', '#6A9BFF', '#FF9CE3']
    return (
      <EditionPageFrame
        activeStyle={activeStyle}
        styleQuery={styleQuery}
        initialProfile={initialProfile}
      >
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <Link
              href={homeHref}
              className="inline-flex items-center gap-1.5 border-2 border-[#111111] bg-white px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#111111] shadow-[4px_4px_0_#111111] transition hover:bg-[#FFE14D]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>BACK TO FLIP-TILE WALL</span>
            </Link>
            <Link
              href={bioHref}
              className="inline-flex items-center gap-1.5 border-2 border-[#111111] bg-[#38D878] px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#111111] shadow-[4px_4px_0_#111111] transition hover:bg-[#FFE14D]"
            >
              <span>BIO DOSSIER →</span>
            </Link>
          </div>

          <header className="border-2 border-[#111111] bg-white shadow-[5px_5px_0_#111111]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#111111] bg-[#FF9CE3] px-5 py-3">
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#111111]">
                PUBLICATION WALL // ENGINEERING NOTES
              </span>
              <span className="border border-[#111111] bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-[#111111]">
                {blogs.length} ARTICLES
              </span>
            </div>
            <div className="p-6 sm:p-8">
              <h1 className="font-display text-4xl font-bold uppercase leading-[0.95] tracking-[-0.04em] text-[#111111] sm:text-5xl">
                Writing &amp; Engineering Notes
              </h1>
              <p className="mt-3 max-w-2xl text-sm font-medium text-[#3F3E3A] sm:text-base">
                Architecture notes, production benchmarks, open-source patches, and quantum computing research.
              </p>
            </div>
          </header>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
            <aside className="h-fit border-2 border-[#111111] bg-white shadow-[5px_5px_0_#111111]">
              <div className="border-b-2 border-[#111111] bg-[#6A9BFF] px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#111111]">
                FILTER TILES
              </div>
              <div className="space-y-4 p-4">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#111111]"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    placeholder="SEARCH NOTES..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-10 w-full border-2 border-[#111111] bg-[#F2EFE6] pl-9 pr-3 font-mono text-xs text-[#111111] outline-none focus:bg-white"
                  />
                </div>
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 lg:flex-col">
                    <button
                      type="button"
                      onClick={() => setSelectedTag(null)}
                      className={cn(
                        'border-2 border-[#111111] px-3 py-1.5 text-left font-display text-xs font-bold uppercase transition',
                        selectedTag === null
                          ? 'bg-[#FFE14D] text-[#111111] shadow-[2px_2px_0_#111111]'
                          : 'bg-white text-[#111111] hover:bg-[#F2EFE6]',
                      )}
                    >
                      All notes ({blogs.length})
                    </button>
                    {tags.map((tag) => (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => setSelectedTag(tag.slug)}
                        className={cn(
                          'border-2 border-[#111111] px-3 py-1.5 text-left font-display text-xs font-bold uppercase transition',
                          selectedTag === tag.slug
                            ? 'bg-[#FFE14D] text-[#111111] shadow-[2px_2px_0_#111111]'
                            : 'bg-white text-[#111111] hover:bg-[#F2EFE6]',
                        )}
                      >
                        {tag.name} ({tag.blogs_count})
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </aside>

            <div>
              {loading ? (
                <div className="space-y-4">
                  {[1, 2].map((i) => (
                    <div key={i} className="h-36 animate-pulse border-2 border-[#111111] bg-white shadow-[5px_5px_0_#111111]" />
                  ))}
                </div>
              ) : filteredBlogs.length === 0 ? (
                <div className="border-2 border-[#111111] bg-white shadow-[5px_5px_0_#111111]">
                  <div className="border-b-2 border-[#111111] bg-[#FFE14D] px-5 py-2.5 font-mono text-xs font-bold uppercase text-[#111111]">
                    STATUS // EMPTY SLOT
                  </div>
                  <div className="p-8 text-center sm:p-10">
                    <BookOpen className="mx-auto h-8 w-8 text-[#111111]" aria-hidden="true" />
                    <h2 className="mt-3 font-display text-xl font-bold uppercase text-[#111111]">
                      {searchQuery ? 'No matching articles' : 'No published articles yet'}
                    </h2>
                    <p className="mx-auto mt-1.5 max-w-md text-xs text-[#3F3E3A] sm:text-sm">
                      {searchQuery
                        ? 'Clear your search query to view all available engineering notes.'
                        : 'Engineering write-ups and research notes published from the portfolio CMS appear here.'}
                    </p>
                    <div className="mt-5 flex justify-center">
                      {searchQuery ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('')
                            setSelectedTag(null)
                          }}
                          className="border-2 border-[#111111] bg-[#FF5429] px-4 py-2 font-display text-xs font-bold uppercase text-[#111111] shadow-[3px_3px_0_#111111]"
                        >
                          Reset filters
                        </button>
                      ) : (
                        <Link
                          href={workHref}
                          className="inline-flex items-center gap-1.5 border-2 border-[#111111] bg-[#38D878] px-4 py-2 font-display text-xs font-bold uppercase text-[#111111] shadow-[3px_3px_0_#111111]"
                        >
                          <span>Explore shipped systems</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  {filteredBlogs.map((blog, idx) => (
                    <Link
                      key={blog.id}
                      href={withStyleQuery(`/blogs/${blog.slug}`, styleQuery)}
                      className="group block overflow-hidden border-2 border-[#111111] bg-white shadow-[5px_5px_0_#111111] transition hover:-translate-x-0.5 hover:-translate-y-0.5"
                    >
                      <div
                        className="flex items-center justify-between border-b-2 border-[#111111] px-4 py-2 font-mono text-[11px] font-bold uppercase text-[#111111]"
                        style={{ backgroundColor: stripColors[idx % stripColors.length] }}
                      >
                        <span>
                          NOTE #{String(idx + 1).padStart(2, '0')} ·{' '}
                          {blog.published_at ? format(new Date(blog.published_at), 'MMM d, yyyy') : 'DRAFT'}
                        </span>
                        <span>{blog.author.name}</span>
                      </div>
                      <div className="flex flex-col md:flex-row">
                        {blog.cover_image && (
                          <div className="relative h-44 shrink-0 overflow-hidden border-b-2 border-[#111111] md:h-auto md:w-60 md:border-r-2 md:border-b-0">
                            <Image
                              src={blog.cover_image}
                              alt={blog.title}
                              fill
                              className="object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          </div>
                        )}
                        <div className="flex flex-1 flex-col justify-between p-5">
                          <div>
                            <h2 className="font-display text-xl font-bold uppercase leading-snug tracking-[-0.02em] text-[#111111]">
                              {blog.title}
                            </h2>
                            {blog.description && (
                              <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#3F3E3A] sm:text-sm">
                                {blog.description}
                              </p>
                            )}
                          </div>
                          <div className="mt-4 flex items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-1.5">
                              {blog.tags.map((tag) => (
                                <span
                                  key={tag.id}
                                  className="inline-flex items-center gap-1 border border-[#111111] bg-[#F2EFE6] px-2 py-0.5 font-mono text-[10px] font-bold text-[#111111]"
                                >
                                  <Tag className="h-2.5 w-2.5" aria-hidden="true" />
                                  {tag.name}
                                </span>
                              ))}
                            </div>
                            <ArrowRight className="h-4 w-4 shrink-0 text-[#111111]" aria-hidden="true" />
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </EditionPageFrame>
    )
  }

  /* =====================================================================
     4. GEMINISLAND VOXEL — 3D Voxel Island Portal & Quest-Log Cards
     ===================================================================== */
  if (activeStyle === 'geminisland-voxel') {
    return (
      <EditionPageFrame
        activeStyle={activeStyle}
        styleQuery={styleQuery}
        initialProfile={initialProfile}
      >
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
          {/* 3D Voxel Island Portal Banner */}
          <div className="mb-8 flex flex-col items-start justify-between gap-4 rounded-2xl border-2 border-[#2E7D32]/40 bg-gradient-to-r from-[#DCF0E2] via-[#F4E7C5]/80 to-[#DCF0E2] p-5 shadow-[0_5px_0_rgba(46,125,50,0.2)] sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#1B5E20] bg-[#7BC950] text-[#182218] shadow-[0_3px_0_#1B5E20]">
                <Compass className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#1B5E20]">
                  <VoxelStuds />
                  <span>SOUALAISLAND 3D PORTAL · FIELD NOTES LIBRARY</span>
                </div>
                <p className="mt-0.5 text-xs text-[#3F5444]">
                  Reading engineering dispatches — warp straight back to the 3D voxel world anytime.
                </p>
              </div>
            </div>
            <Link
              href={homeHref}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border-2 border-[#1B5E20] bg-[#2E7D32] px-4 py-2.5 font-mono text-xs font-bold text-white shadow-[0_3px_0_#1B5E20] transition hover:brightness-105"
            >
              <span>[◄ Teleport Back to 3D SoualaIsland]</span>
            </Link>
          </div>

          <header className="rounded-2xl border-2 border-[#2E7D32]/35 bg-white p-6 shadow-[0_4px_0_rgba(46,125,50,0.18)] sm:p-7">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#DCF0E2] px-3 py-1 font-mono text-[11px] font-bold uppercase text-[#1B5E20]">
              <VoxelStuds />
              QUEST LOG · WRITING &amp; NOTES
            </div>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-[-0.03em] text-[#182218] sm:text-5xl">
              Writing &amp; Engineering Notes
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#3F5444] sm:text-base">
              Architecture notes, production benchmarks, open-source patches, and quantum computing research.
            </p>
          </header>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
            <aside className="h-fit space-y-4 rounded-2xl border-2 border-[#2E7D32]/35 bg-white p-4 shadow-[0_4px_0_rgba(46,125,50,0.18)]">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#2E7D32]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  placeholder="Search quest notes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-10 w-full rounded-xl border-2 border-[#B8D8C2] bg-[#FAFDFB] pl-9 pr-3 text-sm text-[#182218] outline-none focus:border-[#2E7D32]"
                />
              </div>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 lg:flex-col">
                  <button
                    type="button"
                    onClick={() => setSelectedTag(null)}
                    className={cn(
                      'rounded-xl px-3 py-2 text-left text-xs font-semibold transition',
                      selectedTag === null
                        ? 'bg-[#2E7D32] text-white shadow-[0_2px_0_#1B5E20]'
                        : 'bg-[#DCF0E2]/60 text-[#182218] hover:bg-[#DCF0E2]',
                    )}
                  >
                    All notes ({blogs.length})
                  </button>
                  {tags.map((tag) => (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => setSelectedTag(tag.slug)}
                      className={cn(
                        'rounded-xl px-3 py-2 text-left text-xs font-semibold transition',
                        selectedTag === tag.slug
                          ? 'bg-[#2E7D32] text-white shadow-[0_2px_0_#1B5E20]'
                          : 'bg-[#DCF0E2]/60 text-[#182218] hover:bg-[#DCF0E2]',
                      )}
                    >
                      {tag.name} ({tag.blogs_count})
                    </button>
                  ))}
                </div>
              )}
            </aside>

            <div>
              {loading ? (
                <div className="space-y-4">
                  {[1, 2].map((i) => (
                    <div key={i} className="h-32 animate-pulse rounded-2xl border-2 border-[#2E7D32]/35 bg-white shadow-[0_4px_0_rgba(46,125,50,0.18)]" />
                  ))}
                </div>
              ) : filteredBlogs.length === 0 ? (
                <div className="rounded-2xl border-2 border-[#2E7D32]/35 bg-white p-8 text-center shadow-[0_4px_0_rgba(46,125,50,0.18)] sm:p-12">
                  <BookOpen className="mx-auto h-8 w-8 text-[#2E7D32]" aria-hidden="true" />
                  <h2 className="mt-3 font-display text-lg font-bold text-[#182218]">
                    {searchQuery ? 'No matching articles' : 'No published articles yet'}
                  </h2>
                  <p className="mx-auto mt-1.5 max-w-md text-xs text-[#3F5444] sm:text-sm">
                    {searchQuery
                      ? 'Clear your search query to view all available engineering notes.'
                      : 'Engineering write-ups and research notes published from the portfolio CMS appear here.'}
                  </p>
                  <div className="mt-5 flex justify-center">
                    {searchQuery ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('')
                          setSelectedTag(null)
                        }}
                        className="rounded-xl border-2 border-[#1B5E20] bg-[#2E7D32] px-4 py-2 text-xs font-bold text-white shadow-[0_3px_0_#1B5E20]"
                      >
                        Reset filters
                      </button>
                    ) : (
                      <Link
                        href={workHref}
                        className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1B5E20] bg-[#2E7D32] px-4 py-2 text-xs font-bold text-white shadow-[0_3px_0_#1B5E20]"
                      >
                        <span>Explore shipped systems</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredBlogs.map((blog) => (
                    <Link
                      key={blog.id}
                      href={withStyleQuery(`/blogs/${blog.slug}`, styleQuery)}
                      className="group flex flex-col overflow-hidden rounded-2xl border-2 border-[#2E7D32]/35 bg-white shadow-[0_4px_0_rgba(46,125,50,0.18)] transition hover:border-[#2E7D32] md:flex-row"
                    >
                      {blog.cover_image && (
                        <div className="relative h-44 shrink-0 overflow-hidden md:h-auto md:w-60">
                          <Image
                            src={blog.cover_image}
                            alt={blog.title}
                            fill
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                      )}
                      <div className="flex flex-1 flex-col justify-between p-5">
                        <div>
                          <div className="flex items-center gap-2 font-mono text-[11px] text-[#3F5444]">
                            <Calendar className="h-3.5 w-3.5 text-[#2E7D32]" aria-hidden="true" />
                            <span>
                              {blog.published_at ? format(new Date(blog.published_at), 'MMM d, yyyy') : 'Draft'}
                            </span>
                            <span>·</span>
                            <span>{blog.author.name}</span>
                          </div>
                          <h2 className="mt-2 font-display text-lg font-bold text-[#182218] group-hover:text-[#2E7D32]">
                            {blog.title}
                          </h2>
                          {blog.description && (
                            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#3F5444] sm:text-sm">
                              {blog.description}
                            </p>
                          )}
                        </div>
                        <div className="mt-4 flex items-center justify-between gap-2">
                          <div className="flex flex-wrap gap-1.5">
                            {blog.tags.map((tag) => (
                              <span
                                key={tag.id}
                                className="inline-flex items-center gap-1 rounded-full border border-[#2E7D32]/30 bg-[#F4E7C5]/70 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#182218]"
                              >
                                <Tag className="h-2.5 w-2.5" aria-hidden="true" />
                                {tag.name}
                              </span>
                            ))}
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-[#2E7D32]" aria-hidden="true" />
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </EditionPageFrame>
    )
  }

  /* =====================================================================
     5. LIGHT-TABLE CANVAS — Backlit Acetate Blueprint Plates
     ===================================================================== */
  if (activeStyle === 'light-table-canvas') {
    return (
      <EditionPageFrame
        activeStyle={activeStyle}
        styleQuery={styleQuery}
        initialProfile={initialProfile}
      >
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
            <Link
              href={homeHref}
              className="inline-flex items-center gap-1.5 rounded border border-[#38BDF8]/40 bg-[#121C28]/92 px-3 py-1.5 text-[#38BDF8] transition hover:border-[#38BDF8] hover:bg-[#38BDF8]/15"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>RETURN TO LIGHT-TABLE CANVAS</span>
            </Link>
            <div className="flex items-center gap-2">
              <span className="rounded border border-[#38BDF8]/50 bg-[#38BDF8]/10 px-2.5 py-1 font-bold text-[#38BDF8]">
                Z-NOTES
              </span>
              <span className="rounded border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-2.5 py-1 text-[#F59E0B]">
                SPECIMEN INDEX
              </span>
            </div>
          </div>

          <header className="relative border border-[#26374B] bg-[#121C28]/92 p-6 sm:p-8">
            <BlueprintCrosshairs />
            <div className="mb-3 flex items-center justify-between border-b border-[#26374B] pb-3 font-mono text-[11px]">
              <span className="inline-flex items-center gap-2 text-[#38BDF8]">
                <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Z-NOTES // TECHNICAL DISPATCH ARCHIVE</span>
              </span>
              <span className="text-[#8CA2B8]">{blogs.length} PLATES</span>
            </div>
            <h1 className="font-display text-4xl font-semibold tracking-[-0.025em] text-[#E2E8F0] sm:text-5xl">
              Writing &amp; Engineering Notes
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm text-[#8CA2B8] sm:text-base">
              Architecture notes, production benchmarks, open-source patches, and quantum computing research.
            </p>
          </header>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
            <aside className="relative h-fit space-y-4 border border-[#26374B] bg-[#121C28]/92 p-4">
              <BlueprintCrosshairs />
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#38BDF8]">
                Z-NOTES-FILTER
              </div>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#38BDF8]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  placeholder="Query plates..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-9 w-full border border-[#26374B] bg-[#0F1722] pl-9 pr-3 font-mono text-xs text-[#E2E8F0] outline-none focus:border-[#38BDF8]"
                />
              </div>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 lg:flex-col">
                  <button
                    type="button"
                    onClick={() => setSelectedTag(null)}
                    className={cn(
                      'border px-3 py-1.5 text-left font-mono text-xs transition',
                      selectedTag === null
                        ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]'
                        : 'border-[#26374B] bg-[#0F1722] text-[#8CA2B8] hover:border-[#38BDF8]/50',
                    )}
                  >
                    All notes ({blogs.length})
                  </button>
                  {tags.map((tag) => (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => setSelectedTag(tag.slug)}
                      className={cn(
                        'border px-3 py-1.5 text-left font-mono text-xs transition',
                        selectedTag === tag.slug
                          ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]'
                          : 'border-[#26374B] bg-[#0F1722] text-[#8CA2B8] hover:border-[#38BDF8]/50',
                      )}
                    >
                      {tag.name} ({tag.blogs_count})
                    </button>
                  ))}
                </div>
              )}
            </aside>

            <div>
              {loading ? (
                <div className="space-y-4">
                  {[1, 2].map((i) => (
                    <div key={i} className="h-32 animate-pulse border border-[#26374B] bg-[#121C28]/92 p-5" />
                  ))}
                </div>
              ) : filteredBlogs.length === 0 ? (
                <div className="relative border border-[#26374B] bg-[#121C28]/92 p-8 text-center sm:p-12">
                  <BlueprintCrosshairs />
                  <BookOpen className="mx-auto h-8 w-8 text-[#38BDF8]" aria-hidden="true" />
                  <h2 className="mt-3 font-display text-lg font-semibold text-[#E2E8F0]">
                    {searchQuery ? 'No matching plates' : 'No published articles yet'}
                  </h2>
                  <p className="mx-auto mt-1.5 max-w-md text-xs text-[#8CA2B8] sm:text-sm">
                    {searchQuery
                      ? 'Clear your search query to view all available engineering notes.'
                      : 'Engineering write-ups and research notes published from the portfolio CMS appear here.'}
                  </p>
                  <div className="mt-5 flex justify-center">
                    {searchQuery ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('')
                          setSelectedTag(null)
                        }}
                        className="border border-[#38BDF8] bg-[#38BDF8]/15 px-4 py-2 font-mono text-xs font-semibold text-[#38BDF8]"
                      >
                        RESET FILTERS
                      </button>
                    ) : (
                      <Link
                        href={workHref}
                        className="inline-flex items-center gap-1.5 border border-[#38BDF8] bg-[#38BDF8]/15 px-4 py-2 font-mono text-xs font-semibold text-[#38BDF8]"
                      >
                        <span>EXPLORE SHIPPED SYSTEMS</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredBlogs.map((blog, idx) => (
                    <Link
                      key={blog.id}
                      href={withStyleQuery(`/blogs/${blog.slug}`, styleQuery)}
                      className="group relative flex flex-col overflow-hidden border border-[#26374B] bg-[#121C28]/92 transition hover:border-[#38BDF8] md:flex-row"
                    >
                      <BlueprintCrosshairs />
                      {blog.cover_image && (
                        <div className="relative h-44 shrink-0 overflow-hidden md:h-auto md:w-60">
                          <Image
                            src={blog.cover_image}
                            alt={blog.title}
                            fill
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                      )}
                      <div className="flex flex-1 flex-col justify-between p-5">
                        <div>
                          <div className="flex items-center gap-2 font-mono text-[11px] text-[#38BDF8]">
                            <span>Z-N{String(idx + 1).padStart(2, '0')}</span>
                            <span className="text-[#8CA2B8]">·</span>
                            <span className="text-[#8CA2B8]">
                              {blog.published_at ? format(new Date(blog.published_at), 'MMM d, yyyy') : 'Draft'}
                            </span>
                            <span className="text-[#8CA2B8]">·</span>
                            <span className="text-[#8CA2B8]">{blog.author.name}</span>
                          </div>
                          <h2 className="mt-2 text-lg font-semibold text-[#E2E8F0] group-hover:text-[#38BDF8]">
                            {blog.title}
                          </h2>
                          {blog.description && (
                            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#8CA2B8] sm:text-sm">
                              {blog.description}
                            </p>
                          )}
                        </div>
                        <div className="mt-4 flex items-center justify-between gap-2">
                          <div className="flex flex-wrap gap-1.5">
                            {blog.tags.map((tag) => (
                              <span
                                key={tag.id}
                                className="inline-flex items-center gap-1 border border-[#38BDF8]/35 bg-[#0F1722] px-2 py-0.5 font-mono text-[10px] text-[#38BDF8]"
                              >
                                <Tag className="h-2.5 w-2.5" aria-hidden="true" />
                                {tag.name}
                              </span>
                            ))}
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-[#38BDF8]" aria-hidden="true" />
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </EditionPageFrame>
    )
  }

  /* =====================================================================
     6. EDITORIAL & MONOGRAPH EDITIONS (Washi, Yoru, Swiss, Emerald, Glacier, Terracotta, Hub)
     ===================================================================== */
  const isSwiss = activeStyle === 'swiss-vermilion'
  const isWashi = activeStyle === 'washi-kanji'
  const isYoru = activeStyle === 'yoru-kanji'

  return (
    <EditionPageFrame activeStyle={activeStyle} styleQuery={styleQuery}>
      <div
        className={cn(
          'mx-auto px-4 py-10 sm:px-6 sm:py-14',
          isWashi || isYoru ? 'max-w-6xl lg:pr-56 xl:pr-68' : 'max-w-5xl',
        )}
      >
      <div
        className={cn(
          (isWashi || isYoru) && 'rounded-3xl border p-6 shadow-sm sm:p-10',
          isWashi && 'border-[#D9D1C1] bg-[#FDFBF7]',
          isYoru && 'border-[#1E2D4F] bg-[#111A30] shadow-2xl',
        )}
      >
        <header
          className={cn('pb-8', isSwiss ? 'border-b-2' : 'border-b')}
          style={{ borderColor: preset.border }}
        >
          <Link
            href={homeHref}
            className={cn(
              'inline-flex items-center gap-1.5 text-xs font-medium transition-opacity hover:opacity-80',
              isSwiss && 'font-mono uppercase tracking-wider',
            )}
            style={{ color: preset.muted }}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to portfolio</span>
          </Link>

          {isSwiss && (
            <div className="mt-4 inline-flex items-center gap-2">
              <span className="bg-[#C9331D] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-white">
                ZURICH NOTES · 05
              </span>
            </div>
          )}

          {(isWashi || isYoru) && (
            <div className="mt-4 flex items-center gap-3.5">
              <span
                aria-hidden="true"
                className={cn(
                  'inline-flex h-14 w-14 items-center justify-center border-2 font-kanji text-3xl leading-none font-black shadow-sm',
                  isWashi
                    ? 'border-[#C8372D] bg-[#C8372D] text-[#FDFBF7]'
                    : 'border-[#D9AE5F] bg-[#D9AE5F] text-[#0A101F]',
                )}
              >
                記
              </span>
              <span
                className="font-mono text-[11px] uppercase tracking-[0.22em]"
                style={{ color: isYoru ? '#D9AE5F' : preset.muted }}
              >
                {isWashi ? 'WASHI JOURNAL · ESSAYS' : 'YORU ARCHIVE · FIELD NOTES'}
              </span>
            </div>
          )}

          <h1
            className={cn('mt-4 text-4xl leading-tight sm:text-5xl', preset.headingClass)}
            style={{ color: preset.fg }}
          >
            Writing &amp; Engineering Notes
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm sm:text-base" style={{ color: preset.muted }}>
            Architecture notes, production benchmarks, open-source patches, and quantum computing research.
          </p>
        </header>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="space-y-5">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
                style={{ color: preset.muted }}
                aria-hidden="true"
              />
              <input
                type="text"
                placeholder="Search notes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={cn('h-10 w-full border pl-9 pr-3 text-sm outline-none', preset.cardRadius)}
                style={{
                  backgroundColor: preset.surface,
                  borderColor: preset.border,
                  color: preset.fg,
                }}
              />
            </div>

            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 lg:flex-col">
                <button
                  type="button"
                  onClick={() => setSelectedTag(null)}
                  className={cn('px-3 py-1.5 text-left text-xs font-medium transition-colors', preset.pillRadius)}
                  style={{
                    backgroundColor: selectedTag === null ? preset.accent : 'transparent',
                    color: selectedTag === null ? preset.accentText : preset.muted,
                  }}
                >
                  All notes ({blogs.length})
                </button>
                {tags.map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => setSelectedTag(tag.slug)}
                    className={cn('px-3 py-1.5 text-left text-xs font-medium transition-colors', preset.pillRadius)}
                    style={{
                      backgroundColor: selectedTag === tag.slug ? preset.accent : 'transparent',
                      color: selectedTag === tag.slug ? preset.accentText : preset.muted,
                    }}
                  >
                    {tag.name} ({tag.blogs_count})
                  </button>
                ))}
              </div>
            )}
          </aside>

          <div>
            {loading ? (
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className={cn('h-32 animate-pulse border p-5', preset.cardRadius)}
                    style={{ backgroundColor: preset.surface, borderColor: preset.border }}
                  />
                ))}
              </div>
            ) : filteredBlogs.length === 0 ? (
              <div
                className={cn('border p-8 text-center sm:p-12', preset.cardRadius)}
                style={{ backgroundColor: preset.surface, borderColor: preset.border }}
              >
                <BookOpen className="mx-auto h-8 w-8" style={{ color: preset.accent }} aria-hidden="true" />
                <h2 className="mt-3 text-lg font-semibold" style={{ color: preset.fg }}>
                  {searchQuery ? 'No matching articles' : 'No published articles yet'}
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed sm:text-sm" style={{ color: preset.muted }}>
                  {searchQuery
                    ? 'Clear your search query to view all available engineering notes.'
                    : 'Engineering write-ups and research notes published from the portfolio CMS appear here.'}
                </p>
                <div className="mt-5 flex justify-center gap-3">
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('')
                        setSelectedTag(null)
                      }}
                      className={cn('px-4 py-2 text-xs font-semibold', preset.pillRadius)}
                      style={{ backgroundColor: preset.accent, color: preset.accentText }}
                    >
                      Reset filters
                    </button>
                  ) : (
                    <Link
                      href={workHref}
                      className={cn('inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold', preset.pillRadius)}
                      style={{ backgroundColor: preset.accent, color: preset.accentText }}
                    >
                      <span>Explore shipped systems</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredBlogs.map((blog) => (
                  <Link
                    key={blog.id}
                    href={withStyleQuery(`/blogs/${blog.slug}`, styleQuery)}
                    className={cn(
                      'group flex flex-col overflow-hidden border transition-opacity hover:opacity-95 md:flex-row',
                      preset.cardRadius,
                    )}
                    style={{ backgroundColor: preset.surface, borderColor: preset.border }}
                  >
                    {blog.cover_image && (
                      <div className="relative h-44 shrink-0 overflow-hidden md:h-auto md:w-64">
                        <Image
                          src={blog.cover_image}
                          alt={blog.title}
                          fill
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                    )}
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex items-center gap-2 font-mono text-[11px]" style={{ color: preset.muted }}>
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {blog.published_at ? format(new Date(blog.published_at), 'MMM d, yyyy') : 'Draft'}
                          </span>
                          <span>·</span>
                          <span>{blog.author.name}</span>
                        </div>
                        <h2 className="mt-2 text-lg font-semibold leading-snug" style={{ color: preset.fg }}>
                          {blog.title}
                        </h2>
                        {blog.description && (
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed sm:text-sm" style={{ color: preset.muted }}>
                            {blog.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          {blog.tags.map((tag) => (
                            <span
                              key={tag.id}
                              className={cn('inline-flex items-center gap-1 border px-2 py-0.5 font-mono text-[10px]', preset.pillRadius)}
                              style={{ borderColor: preset.border, color: preset.muted }}
                            >
                              <Tag className="h-2.5 w-2.5" aria-hidden="true" />
                              {tag.name}
                            </span>
                          ))}
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0" style={{ color: preset.accent }} aria-hidden="true" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      </div>
    </EditionPageFrame>
  )
}

interface BlogDetailEditionViewProps {
  slug: string
  activeStyle: EditionId | 'hub'
  styleQuery?: string | null
  initialProfile?: PortfolioProfileData | null
}

export function BlogDetailEditionView({
  slug,
  activeStyle,
  styleQuery = null,
  initialProfile = null,
}: BlogDetailEditionViewProps) {
  const preset = EDITION_PAGE_PRESETS[activeStyle] ?? EDITION_PAGE_PRESETS.hub
  const [blog, setBlog] = useState<BlogData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!slug) return
    blogApi
      .show(slug)
      .then((res) => {
        if (res.data?.blog) setBlog(res.data.blog)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [slug])

  const backHref = withStyleQuery('/blogs', styleQuery)
  const homeHref = withStyleQuery('/', styleQuery)

  const isGamepad = activeStyle === 'gamepad-console'
  const isTable = activeStyle === 'table-workbench'
  const isFlip = activeStyle === 'flip-tile-wall'
  const isVoxel = activeStyle === 'geminisland-voxel'
  const isLightTable = activeStyle === 'light-table-canvas'
  const isPlain = activeStyle === 'plain-minimal'

  const containerClass = cn(
    'mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14',
    isGamepad && 'max-w-5xl',
    isPlain && 'max-w-[720px] px-5 py-10 sm:py-12',
  )

  const wrapperClass = cn(
    isGamepad && 'rounded-2xl border-4 border-[#0A0E14] bg-[#0B1017] p-5 text-[#F1F5F9] shadow-[0_14px_40px_rgba(0,0,0,0.55)] sm:p-7',
    isTable && 'border border-[#CBD5E1] bg-white p-5 sm:p-7',
    isFlip && 'border-2 border-[#111111] bg-white p-5 shadow-[5px_5px_0_#111111] sm:p-8',
    isVoxel && 'rounded-2xl border-2 border-[#2E7D32]/35 bg-white p-5 shadow-[0_4px_0_rgba(46,125,50,0.18)] sm:p-8',
    isLightTable && 'relative border border-[#26374B] bg-[#121C28]/92 p-5 sm:p-8',
    isPlain && 'bg-[#FFFFFF] text-[#111111]',
  )

  return (
    <EditionPageFrame
      activeStyle={activeStyle}
      styleQuery={styleQuery}
      initialProfile={initialProfile}
    >
      <div className={containerClass}>
        <div className={wrapperClass}>
          {isLightTable && <BlueprintCrosshairs />}

          {isGamepad && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[#263244] pb-3 font-mono text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={homeHref}
                  className="rounded-md border border-[#38F28D]/40 bg-[#38F28D]/10 px-2.5 py-1 text-[#38F28D] hover:bg-[#38F28D] hover:text-[#09110D]"
                >
                  [◄ RETURN TO CONSOLE]
                </Link>
                <Link
                  href={backHref}
                  className="rounded-md border border-[#2C3545] bg-[#101824] px-2.5 py-1 text-[#94A3B8] hover:text-[#38F28D]"
                >
                  [08:BLOGS]
                </Link>
              </div>
              <span className="text-[#38F28D]">READER MODE</span>
            </div>
          )}

          {isTable && (
            <div className="-mx-5 -mt-5 mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[#CBD5E1] bg-[#E9EEF5] px-4 py-2 font-mono text-xs text-[#0F172A] sm:-mx-7 sm:-mt-7">
              <span>fx =READ_NOTE(&quot;{slug}&quot;)</span>
              <Link href={backHref} className="text-[#1D4ED8] hover:underline">
                ◄ SHEET(&quot;NOTES&quot;)
              </Link>
            </div>
          )}

          {isFlip && (
            <div className="-mx-5 -mt-5 mb-5 flex items-center justify-between border-b-2 border-[#111111] bg-[#FFE14D] px-5 py-2.5 font-mono text-xs font-bold uppercase text-[#111111] sm:-mx-8 sm:-mt-8">
              <span>ARTICLE PLATE // POP-BAUHAUS</span>
              <Link href={backHref} className="underline">
                ◄ ALL NOTES
              </Link>
            </div>
          )}

          {isVoxel && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#B8D8C2] bg-[#DCF0E2]/70 px-4 py-2.5 font-mono text-xs">
              <span className="inline-flex items-center gap-2 font-bold text-[#1B5E20]">
                <VoxelStuds />
                FIELD DISPATCH READER
              </span>
              <Link href={homeHref} className="font-bold text-[#2E7D32] hover:underline">
                [◄ Teleport Back to 3D SoualaIsland]
              </Link>
            </div>
          )}

          {isLightTable && (
            <div className="mb-5 flex items-center justify-between border-b border-[#26374B] pb-3 font-mono text-xs text-[#38BDF8]">
              <span>Z-NOTES-DOC // {slug.toUpperCase()}</span>
              <Link href={backHref} className="hover:underline">
                ◄ Z-NOTES INDEX
              </Link>
            </div>
          )}

          {!isGamepad && !isTable && !isFlip && !isLightTable && (
            <Link
              href={backHref}
              className={
                isPlain
                  ? 'inline-flex items-center gap-1.5 text-xs text-[#0055CC] underline underline-offset-2 hover:text-[#003388]'
                  : 'inline-flex items-center gap-1.5 text-xs font-medium transition-opacity hover:opacity-80'
              }
              style={isPlain ? undefined : { color: preset.muted }}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to writing</span>
            </Link>
          )}

          {loading ? (
            <div
              className={cn('mt-6 h-64 animate-pulse border p-6', preset.cardRadius)}
              style={{ backgroundColor: preset.surface, borderColor: preset.border }}
            />
          ) : !blog ? (
            <div
              className={cn('mt-6 border p-8 text-center', preset.cardRadius)}
              style={{ backgroundColor: preset.surface, borderColor: preset.border }}
            >
              <h1 className="text-xl font-semibold" style={{ color: preset.fg }}>
                Article not found
              </h1>
              <p className="mt-1.5 text-sm" style={{ color: preset.muted }}>
                This note does not exist or has not been published yet.
              </p>
            </div>
          ) : (
            <article className="mt-4">
              <header className="border-b pb-6" style={{ borderColor: preset.border }}>
                {blog.tags.length > 0 && (
                  <div className="mb-3 flex flex-wrap gap-1.5">
                    {blog.tags.map((tag) => (
                      <span
                        key={tag.id}
                        className={cn('inline-flex items-center gap-1 border px-2.5 py-0.5 font-mono text-[11px]', preset.pillRadius)}
                        style={{
                          borderColor: preset.border,
                          backgroundColor: preset.surface,
                          color: isGamepad ? '#38F28D' : isLightTable ? '#38BDF8' : preset.muted,
                        }}
                      >
                        <Tag className="h-3 w-3" aria-hidden="true" />
                        {tag.name}
                      </span>
                    ))}
                  </div>
                )}

                <h1
                  className={cn('text-3xl leading-tight sm:text-5xl', preset.headingClass)}
                  style={{ color: preset.fg }}
                >
                  {blog.title}
                </h1>

                {blog.description && (
                  <p className="mt-3 text-base leading-relaxed" style={{ color: preset.muted }}>
                    {blog.description}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-4 font-mono text-xs" style={{ color: preset.muted }}>
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5" aria-hidden="true" />
                    {blog.author.name}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    {blog.published_at ? format(new Date(blog.published_at), 'MMMM d, yyyy') : 'Draft'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {format(new Date(blog.created_at), 'MMM d, yyyy')}
                  </span>
                </div>
              </header>

              {blog.cover_image && (
                <div className={cn('relative my-8 aspect-video overflow-hidden border', preset.cardRadius)} style={{ borderColor: preset.border }}>
                  <Image src={blog.cover_image} alt={blog.title} fill className="object-cover" priority />
                </div>
              )}

              <div className="prose prose-base mt-8 max-w-none dark:prose-invert">
                {blog.content_json ? (
                  <RichTextViewer content={blog.content_json} />
                ) : blog.content_markdown ? (
                  <div className="whitespace-pre-wrap">{blog.content_markdown}</div>
                ) : (
                  <p style={{ color: preset.muted }}>No content available.</p>
                )}
              </div>
            </article>
          )}
        </div>
      </div>
    </EditionPageFrame>
  )
}
