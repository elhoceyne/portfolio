#!/usr/bin/env node
/**
 * SEG-Standard Live E2E Demo Video Recorder — Batch 2
 *
 * Records 4 full-bleed 1280x720 core-feature product demos with exact SEG SVG cursor + click ripples:
 *   1. gemgym      (https://gemgym.kodotiq.com)       -> Interactive Club OS + Athlete OS + Arabic RTL
 *   2. magic       (https://magic.kodotiq.com/apps)   -> Verified Apps -> ⌘K Search -> AI Tools Filter -> Tool Detail
 *   3. gcm-clinic  (https://gcm.kodotiq.com)          -> Medical SaaS Plans -> Bilingual Multi-Step Clinic Wizard
 *   4. kodotiq     (https://kodotiq.com/projects)     -> Interactive Product Showcases -> Category Filters -> Arabic RTL
 *
 * Usage:
 *   node scripts/record-live-batch2.mjs
 *   node scripts/record-live-batch2.mjs gemgym magic
 */

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import {
  CHROME_PATH,
  VIDEOS_OUT_DIR,
  installSegCursorTracker,
  loadPlaywright,
  recordSegFlow,
  segClick,
  segMoveTo,
  segType,
  segPause,
  segSmoothScrollTo,
  waitAppSettled,
  verifyZeroBlackMargins,
} from './helpers/seg-recorder.mjs'

async function waitVisibleImagesDecoded(page, timeoutMs = 4000) {
  await page.evaluate(() => {
    for (const img of document.querySelectorAll('img')) {
      if (img.loading === 'lazy') img.loading = 'eager'
    }
  })
  await page
    .waitForFunction(
      () => {
        const imgs = [...document.querySelectorAll('img')].filter((img) => {
          const r = img.getBoundingClientRect()
          return r.width > 20 && r.height > 20 && r.bottom > 0 && r.top < window.innerHeight + 200
        })
        if (imgs.length === 0) return true
        return imgs.every((img) => img.complete && img.naturalWidth > 0)
      },
      null,
      { timeout: timeoutMs },
    )
    .catch(() => {})
}

// ---------------------------------------------------------------------------
// 1. GemGym — Live Interactive Club OS & Athlete OS Workspace
// ---------------------------------------------------------------------------
async function recordGemGym() {
  return recordSegFlow({
    slug: 'gemgym',
    extraTrimSec: 0.25,
    posterAtSec: 1.2,
    maxDurationSec: 23,
    setupFn: async (browser) => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true })
      const page = await ctx.newPage()
      await page.goto('https://gemgym.kodotiq.com', { waitUntil: 'domcontentloaded', timeout: 25000 })
      await waitAppSettled(page)

      // Measure exact scrollY so Club OS tabs sit cleanly beneath floating pill navbar
      // with zero cut-off heading above and the entire desktop + phone console visible.
      const preScrollY = await page.evaluate(() => {
        const btn = [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Club Dashboard')
        if (!btn) return 2250
        const top = btn.getBoundingClientRect().top + window.scrollY
        return Math.max(0, Math.round(top - 74))
      })

      await ctx.close()
      return { startUrl: 'https://gemgym.kodotiq.com', preScrollY }
    },
    flowFn: async (page) => {
      await segPause(page, 450)

      // Frame 0 opens directly on Club Dashboard — crisp hover then step through all Club OS modules
      const clubDashboard = page.getByRole('button', { name: 'Club Dashboard', exact: true })
      await segMoveTo(page, clubDashboard, 14)
      await segPause(page, 650)

      // Front-Desk Check-In + live interactive member arrival simulation
      await segClick(page, page.getByRole('button', { name: 'Front-Desk Check-In', exact: true }), {
        steps: 15,
        pauseBefore: 100,
        pauseAfter: 550,
      })
      const simBtn = page.getByRole('button', { name: /Simulate Member Arrival/i })
      if (await simBtn.isVisible().catch(() => false)) {
        await segClick(page, simBtn, { steps: 14, pauseBefore: 100, pauseAfter: 1050 })
      }

      // Members & Pairing
      await segClick(page, page.getByRole('button', { name: 'Members & Pairing', exact: true }), {
        steps: 15,
        pauseBefore: 100,
        pauseAfter: 1150,
      })

      // Plans & Pricing
      await segClick(page, page.getByRole('button', { name: 'Plans & Pricing', exact: true }), {
        steps: 15,
        pauseBefore: 100,
        pauseAfter: 1100,
      })

      // Switch to Athlete OS inside the #workspace section
      const wsAthletes = page.locator('#workspace button', { hasText: 'For Athletes' }).first()
      if (await wsAthletes.isVisible().catch(() => false)) {
        await segClick(page, wsAthletes, { steps: 15, pauseBefore: 100, pauseAfter: 550 })
        // Reframe Athlete interactive workspace cleanly
        const athleteScrollY = await page.evaluate(() => {
          const btn = [...document.querySelectorAll('#workspace button')].find((b) => b.innerText.includes('Today Overview'))
          if (!btn) return window.scrollY
          return Math.max(0, Math.round(btn.getBoundingClientRect().top + window.scrollY - 125))
        })
        await segSmoothScrollTo(page, athleteScrollY, 380)
        await segPause(page, 450)

        const passBtn = page.locator('#workspace button', { hasText: 'Digital Club Pass' }).first()
        if (await passBtn.isVisible().catch(() => false)) {
          await segClick(page, passBtn, { steps: 14, pauseBefore: 90, pauseAfter: 850 })
        }
        const workoutBtn = page.locator('#workspace button', { hasText: 'Guided Workout' }).first()
        if (await workoutBtn.isVisible().catch(() => false)) {
          await segClick(page, workoutBtn, { steps: 14, pauseBefore: 90, pauseAfter: 850 })
        }
      }

      // Toggle instant Arabic RTL layout from the sticky top navbar
      const arabicBtn = page.locator('header button, nav button').filter({ hasText: 'العربية' }).first()
      if (await arabicBtn.isVisible().catch(() => false)) {
        await segClick(page, arabicBtn, { steps: 15, pauseBefore: 110, pauseAfter: 1400 })
      }
    },
  })
}

function probeDurationSec(filePath) {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
    { encoding: 'utf8' },
  ).trim()
  return Number(out) || 0
}

/**
 * Exact backward-anchored SEG recorder for sites with variable load times or heavy live PNGs.
 * Uses the exact SEG cursor tracker & verifyZeroBlackMargins from ./helpers/seg-recorder.mjs,
 * and computes ffmpeg -ss from (webmDuration - actualFlowSec) so Frame 0.00s aligns tightly
 * to flowStartMs with zero over-trimming and zero loading frames.
 */
async function recordExactTrimSegFlow({
  slug,
  setupFn,
  preReadyFn,
  flowFn,
  posterAtSec = 1.2,
  maxDurationSec = 24,
}) {
  const { chromium } = loadPlaywright()
  fs.mkdirSync(VIDEOS_OUT_DIR, { recursive: true })
  const rawDir = fs.mkdtempSync(path.join(os.tmpdir(), `seg-rec-${slug}-`))

  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--hide-scrollbars', '--disable-gpu', '--no-first-run', '--no-sandbox'],
  })

  try {
    const { startUrl, storageState, preScrollY = 0, assetCache } = await setupFn(browser)

    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      ...(storageState ? { storageState } : {}),
      recordVideo: { dir: rawDir, size: { width: 1280, height: 720 } },
      ignoreHTTPSErrors: true,
    })
    await installSegCursorTracker(context)

    if (assetCache && assetCache.size > 0) {
      await context.route('**/*', (route) => {
        const hit = assetCache.get(route.request().url())
        if (hit) {
          return route.fulfill({ status: 200, contentType: hit.contentType, body: hit.body })
        }
        return route.continue()
      })
    }

    const page = await context.newPage()
    const video = page.video()

    await page.goto(startUrl, { waitUntil: 'domcontentloaded', timeout: 25000 })
    await waitAppSettled(page)
    if (preScrollY > 0) {
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), preScrollY)
      await segPause(page, 250)
    }
    if (typeof preReadyFn === 'function') {
      await preReadyFn(page)
    }
    await segPause(page, 350)

    const flowStartMs = Date.now()
    await flowFn(page)
    await segPause(page, 400)
    const flowEndMs = Date.now()

    await context.close()
    const webmPath = await video.path()

    const webmDur = probeDurationSec(webmPath)
    const actualFlowSec = (flowEndMs - flowStartMs) / 1000
    const trimStart = Math.max(0.2, Number(Math.max(0, webmDur - actualFlowSec).toFixed(2)))

    const mp4Path = path.join(VIDEOS_OUT_DIR, `${slug}.mp4`)
    const posterPath = path.join(VIDEOS_OUT_DIR, `${slug}-poster.webp`)

    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-ss',
        String(trimStart),
        '-i',
        webmPath,
        '-t',
        String(maxDurationSec),
        '-vf',
        'scale=1280:720:flags=lanczos,fps=30',
        '-c:v',
        'libx264',
        '-profile:v',
        'main',
        '-preset',
        'fast',
        '-crf',
        '22',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        '-an',
        mp4Path,
      ],
      { stdio: 'pipe' },
    )

    if (fs.statSync(mp4Path).size > 3.2 * 1024 * 1024) {
      const tmp = `${mp4Path}.tmp.mp4`
      execFileSync(
        'ffmpeg',
        [
          '-y',
          '-i',
          mp4Path,
          '-c:v',
          'libx264',
          '-profile:v',
          'main',
          '-preset',
          'medium',
          '-crf',
          '25',
          '-pix_fmt',
          'yuv420p',
          '-movflags',
          '+faststart',
          '-an',
          tmp,
        ],
        { stdio: 'pipe' },
      )
      fs.renameSync(tmp, mp4Path)
    }

    execFileSync(
      'ffmpeg',
      ['-y', '-ss', String(posterAtSec), '-i', mp4Path, '-vframes', '1', '-c:v', 'libwebp', '-quality', '86', posterPath],
      { stdio: 'pipe' },
    )

    const stats = verifyZeroBlackMargins(mp4Path)
    const posterKb = Math.round(fs.statSync(posterPath).size / 1024)
    return { slug, mp4Path, posterPath, posterKb, trimStart, ...stats }
  } finally {
    await browser.close().catch(() => {})
    try {
      fs.rmSync(rawDir, { recursive: true, force: true })
    } catch {}
  }
}

// ---------------------------------------------------------------------------
// 2. Magic Technology — Verified Apps -> ⌘K Instant Search -> AI Tools -> Detail
// ---------------------------------------------------------------------------
async function recordMagic() {
  return recordExactTrimSegFlow({
    slug: 'magic',
    posterAtSec: 1.0,
    maxDurationSec: 23,
    setupFn: async (browser) => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true })
      const page = await ctx.newPage()
      await page.goto('https://magic.kodotiq.com/apps', { waitUntil: 'domcontentloaded', timeout: 25000 })
      await waitAppSettled(page)

      // Dismiss cookie consent banner in setupContext so recorded video has zero consent overlay
      const essBtn = page.getByRole('button', { name: 'Essential only' })
      if (await essBtn.isVisible().catch(() => false)) {
        await essBtn.click()
        await segPause(page, 300)
      }

      // Pre-warm /tools and detail route
      await page.goto('https://magic.kodotiq.com/tools', { waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => {})
      await waitAppSettled(page)
      await page.goto('https://magic.kodotiq.com/tools/kimi-ai', { waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => {})
      await waitAppSettled(page)

      const storageState = await ctx.storageState()
      await ctx.close()
      return { startUrl: 'https://magic.kodotiq.com/apps', storageState }
    },
    flowFn: async (page) => {
      await segPause(page, 400)

      // Crisp focus on verified directory card before launching ⌘K search
      const firstApp = page.locator('a[href="/apps/my-idoom"]').first()
      if (await firstApp.isVisible().catch(() => false)) {
        await segMoveTo(page, firstApp, 14)
        await segPause(page, 450)
      }

      // Open ⌘K instant search modal and type "ai"
      const searchTrigger = page.getByRole('button', { name: /Search/i }).first()
      await segClick(page, searchTrigger, { steps: 15, pauseBefore: 90, pauseAfter: 350 })

      await page.keyboard.type('ai', { delay: 90 })
      await segPause(page, 1400)

      // Glide over live instant search result inside modal
      const kimiResult = page.locator('button').filter({ hasText: /Kimi AI/i }).first()
      if (await kimiResult.isVisible().catch(() => false)) {
        await segMoveTo(page, kimiResult, 14)
        await segPause(page, 900)
      }

      // Close modal cleanly and navigate to AI Tools Directory
      await page.keyboard.press('Escape')
      await segPause(page, 350)

      const aiToolsNav = page.locator('header a[href="/tools"], nav a[href="/tools"]').first()
      await segClick(page, aiToolsNav, { steps: 15, pauseBefore: 100, pauseAfter: 300 })
      await waitAppSettled(page)
      await segPause(page, 650)

      // Filter AI Tools by category ("AI") using select[name="category"] + Search submit
      const categorySelect = page.locator('select[name="category"]').first()
      if (await categorySelect.isVisible().catch(() => false)) {
        await segClick(page, categorySelect, { steps: 14, pauseBefore: 90, pauseAfter: 200 })
        await categorySelect.selectOption('ai')
        await segPause(page, 400)
        const submitBtn = page.locator('button[type="submit"]').filter({ hasText: 'Search' }).first()
        if (await submitBtn.isVisible().catch(() => false)) {
          await segClick(page, submitBtn, { steps: 14, pauseBefore: 100, pauseAfter: 300 })
          await waitAppSettled(page)
          await segPause(page, 950)
        }
      }

      // Open verified AI tool detail card (Kimi AI with K3.1 Pro)
      const kimiCard = page.locator('a[href="/tools/kimi-ai"]').first()
      const fallbackCard = page.locator('a[href^="/tools/"]').first()
      const targetCard = (await kimiCard.isVisible().catch(() => false)) ? kimiCard : fallbackCard
      await segClick(page, targetCard, { steps: 15, pauseBefore: 110, pauseAfter: 300 })
      await waitAppSettled(page)
      await segPause(page, 850)

      // Smoothly reveal verified tool overview + official CTA
      await segSmoothScrollTo(page, 180, 460)
      await segPause(page, 450)
      const visitBtn = page.locator('a[href^="/go/tool/"]').first()
      if (await visitBtn.isVisible().catch(() => false)) {
        await segMoveTo(page, visitBtn, 14)
        await segPause(page, 1200)
      }
    },
  })
}

// ---------------------------------------------------------------------------
// 3. GCM Clinic SaaS — Plans + Live Bilingual Multi-Step Clinic Onboarding Wizard
// ---------------------------------------------------------------------------
async function recordGcmClinic() {
  return recordSegFlow({
    slug: 'gcm-clinic',
    extraTrimSec: 0.3,
    posterAtSec: 1.0,
    maxDurationSec: 24,
    setupFn: async (browser) => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true })
      const page = await ctx.newPage()
      await page.goto('https://gcm.kodotiq.com/', { waitUntil: 'domcontentloaded', timeout: 25000 })
      await waitAppSettled(page)
      await page.goto('https://gcm.kodotiq.com/admin/register', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {})
      await waitAppSettled(page)
      await ctx.close()
      return { startUrl: 'https://gcm.kodotiq.com/', preScrollY: 0 }
    },
    flowFn: async (page) => {
      await waitVisibleImagesDecoded(page, 3000)
      await segPause(page, 600)

      // Frame 0 opens cleanly on the GCM Medical SaaS Hero — glide over hero CTA then directly to Plans
      const registerCta = page.locator('a[href*="/admin/register"]').first()
      if (await registerCta.isVisible().catch(() => false)) {
        await segMoveTo(page, registerCta, 14)
        await segPause(page, 450)
      }

      // Smooth scroll cleanly to "Our Plans" (Bronze / Silver / Gold clinic tiers)
      const plansY = await page.evaluate(() => {
        const h = [...document.querySelectorAll('h3')].find((el) => el.innerText.includes('Our Plans'))
        return h ? Math.max(0, Math.round(h.getBoundingClientRect().top + window.scrollY - 82)) : 1525
      })
      await segSmoothScrollTo(page, plansY, 620)
      await segPause(page, 450)

      // Compare Bronze -> Gold -> click Choose Silver
      const bronzeBtn = page.getByRole('link', { name: 'Choose Bronze' })
      const goldBtn = page.getByRole('link', { name: 'Choose Gold' })
      const silverBtn = page.getByRole('link', { name: 'Choose Silver' })
      if (await bronzeBtn.isVisible().catch(() => false)) {
        await segMoveTo(page, bronzeBtn, 14)
        await segPause(page, 320)
      }
      if (await goldBtn.isVisible().catch(() => false)) {
        await segMoveTo(page, goldBtn, 14)
        await segPause(page, 320)
      }
      await segClick(page, silverBtn, { steps: 15, pauseBefore: 100, pauseAfter: 250 })
      await waitAppSettled(page)

      // Wait until Alpine/Livewire phone widget finishes hydrating (zero "Chargement...")
      await page
        .waitForFunction(() => !document.body.innerText.includes('Chargement...'), { timeout: 6000 })
        .catch(() => {})
      await segPause(page, 350)

      // Demonstrate Plan switcher (Silver) & Bilingual FR / AR doctor metadata fields
      const silverRadio = page.locator('label', { hasText: 'Silver' }).first()
      if (await silverRadio.isVisible().catch(() => false)) {
        await segClick(page, silverRadio, { steps: 14, pauseBefore: 80, pauseAfter: 220 })
      }

      // Type bilingual doctor account fields cleanly (fast SEG pace)
      await segType(page, page.locator('#form\\.firstname\\.fr'), 'Karim', 22)
      // Switch Firstname field to العربية tab briefly to showcase RTL bilingual support
      const arTab = page.getByRole('button', { name: 'العربية' }).first()
      if (await arTab.isVisible().catch(() => false)) {
        await segClick(page, arTab, { steps: 13, pauseBefore: 60, pauseAfter: 160 })
        const fnAr = page.locator('#form\\.firstname\\.ar')
        if (await fnAr.isVisible().catch(() => false)) {
          await segType(page, fnAr, 'كريم', 25)
        }
      }

      await segType(page, page.locator('#form\\.lastname\\.fr'), 'Benali', 22)

      // Fill remaining Step 1 fields cleanly and advance to Step 02 (Doctor / Clinic Setup)
      await page.locator('#form\\.birthdate').fill('1988-05-14')
      await segType(page, page.locator('#form\\.phone_number'), '0555123456', 18)
      await page.locator('#form\\.phone_number').press('Enter')
      await segPause(page, 180)

      await segMoveTo(page, page.locator('#form\\.blood_type'), 13)
      await page.locator('#form\\.blood_type').selectOption('A+')
      await page.locator('#form\\.gender').selectOption({ index: 1 })
      await segPause(page, 160)

      await page.locator('#form\\.email').fill('dr.karim.benali@clinique-elamel.dz')
      await page.locator('#form\\.password').fill('CliniqueElAmel!26')
      await page.locator('#form\\.password_confirmation').fill('CliniqueElAmel!26')

      // Click Suivant -> transitions cleanly to Step 02: Doctor & Clinic Practice Setup
      await segClick(page, page.getByRole('button', { name: 'Suivant' }), {
        steps: 14,
        pauseBefore: 90,
        pauseAfter: 750,
      })

      // Step 02: Showcase Clinic Name, Multi-Scale Clinic Type & Specialty (without submitting)
      const clinicName = page.locator('#form\\.clinic_name')
      if (await clinicName.isVisible().catch(() => false)) {
        await segType(page, clinicName, 'Cabinet Médical El-Amel', 22)
        const clinicType = page.locator('#form\\.clinic_type')
        await segMoveTo(page, clinicType, 14)
        await clinicType.selectOption('specialty')
        await segPause(page, 300)
        await segType(page, page.locator('#form\\.specialty\\.fr'), 'Cardiologie', 22)
        await segPause(page, 950)
      }
    },
  })
}

// ---------------------------------------------------------------------------
// 4. Kodotiq Studio — Delivered Products Showcase -> Carousels -> Filters -> Arabic RTL
// ---------------------------------------------------------------------------
async function recordKodotiq() {
  return recordExactTrimSegFlow({
    slug: 'kodotiq',
    posterAtSec: 1.2,
    maxDurationSec: 23,
    setupFn: async (browser) => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true })
      const page = await ctx.newPage()
      await page.goto('https://kodotiq.com/projects', { waitUntil: 'domcontentloaded', timeout: 25000 })
      await waitAppSettled(page)

      const { preScrollY, imgUrls } = await page.evaluate(() => {
        const allBtn = [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'ALL')
        const top = allBtn ? allBtn.getBoundingClientRect().top + window.scrollY : 787
        const urls = [...new Set([...document.querySelectorAll('article img')].map((img) => img.src).filter(Boolean))]
        return { preScrollY: Math.max(0, Math.round(top - 28)), imgUrls: urls }
      })
      await ctx.close()

      // Pre-fetch the exact live PNG product screenshots (first 2 slides of each project) so recordedContext renders them at 0ms
      const priorityUrls = imgUrls.filter((u) => /[12]\.png/i.test(u))
      const fetchList = priorityUrls.length > 0 ? priorityUrls : imgUrls
      const assetCache = new Map()
      await Promise.all(
        fetchList.map(async (url) => {
          try {
            const res = await fetch(url, { signal: AbortSignal.timeout(45000) })
            if (res.ok) {
              const buf = Buffer.from(await res.arrayBuffer())
              assetCache.set(url, {
                body: buf,
                contentType: res.headers.get('content-type') || 'image/png',
              })
            }
          } catch {}
        }),
      )
      console.log(`[kodotiq] Pre-cached ${assetCache.size}/${fetchList.length} live product PNGs`)

      return { startUrl: 'https://kodotiq.com/projects', preScrollY, assetCache }
    },
    preReadyFn: async (page) => {
      await page.evaluate(async () => {
        const imgs = [...document.querySelectorAll('article img')]
        for (const img of imgs) {
          img.loading = 'eager'
          img.decoding = 'sync'
        }
        const priority = imgs.filter((img) => /[12]\.png/i.test(img.getAttribute('src') || ''))
        const target = priority.length > 0 ? priority : imgs
        await Promise.all(
          target.map(
            (img) =>
              new Promise((resolve) => {
                if (img.complete && img.naturalWidth > 0) {
                  img.decode().catch(() => {}).finally(resolve)
                  return
                }
                const done = () => img.decode().catch(() => {}).finally(resolve)
                img.addEventListener('load', done, { once: true })
                img.addEventListener('error', resolve, { once: true })
                setTimeout(resolve, 15000)
              }),
          ),
        )
      })
      await segPause(page, 350)
    },
    flowFn: async (page) => {
      await segPause(page, 500)

      // Cycle live screenshot carousels across Eleran, OpenDesk, and Tawreed
      const nextBtns = page.locator('article button', { hasText: /Next slide/i })
      const count = await nextBtns.count()
      if (count >= 1) {
        await segClick(page, nextBtns.nth(0), { steps: 14, pauseBefore: 100, pauseAfter: 750 })
      }
      if (count >= 2) {
        await segClick(page, nextBtns.nth(1), { steps: 14, pauseBefore: 100, pauseAfter: 750 })
      }
      if (count >= 3) {
        await segClick(page, nextBtns.nth(2), { steps: 14, pauseBefore: 100, pauseAfter: 750 })
      }

      // Filter delivered products by category (case-insensitive because CSS text-transform uppercases labels)
      const filters = [
        /^educational platform$/i,
        /^service scheduling$/i,
        /^logistics coordination$/i,
        /^all$/i,
      ]
      for (const re of filters) {
        const btn = page.getByRole('button', { name: re }).first()
        if (await btn.isVisible().catch(() => false)) {
          await segClick(page, btn, { steps: 14, pauseBefore: 100, pauseAfter: 850 })
        }
      }

      // Smooth scroll up to header and toggle instant EN <-> Arabic RTL layout
      await segSmoothScrollTo(page, 0, 520)
      await segPause(page, 350)

      const arabicToggle = page.locator('header button, nav button').filter({ hasText: 'العربية' }).first()
      if (await arabicToggle.isVisible().catch(() => false)) {
        await segClick(page, arabicToggle, { steps: 15, pauseBefore: 110, pauseAfter: 950 })

        // Smooth scroll down to showcase the Arabic RTL product cards & filters
        const rtlScrollY = await page.evaluate(() => {
          const art = document.querySelector('article')
          if (!art) return 750
          return Math.max(0, Math.round(art.getBoundingClientRect().top + window.scrollY - 96))
        })
        await segSmoothScrollTo(page, rtlScrollY, 520)
        await segPause(page, 1400)
      }
    },
  })
}

// ---------------------------------------------------------------------------
// Runner
// ---------------------------------------------------------------------------
const TASKS = [
  { slug: 'gemgym', fn: recordGemGym },
  { slug: 'magic', fn: recordMagic },
  { slug: 'gcm-clinic', fn: recordGcmClinic },
  { slug: 'kodotiq', fn: recordKodotiq },
]

async function main() {
  const args = process.argv.slice(2).map((s) => s.trim().toLowerCase()).filter(Boolean)
  const selected = args.length > 0 ? TASKS.filter((t) => args.includes(t.slug)) : TASKS

  if (selected.length === 0) {
    console.error('No matching slugs:', args.join(', '))
    process.exit(1)
  }

  const results = []
  for (const task of selected) {
    console.log(`\n=== [${task.slug}] Recording SEG live E2E video ===`)
    try {
      const res = await task.fn()
      const check = verifyZeroBlackMargins(res.mp4Path)
      console.log(
        `[${task.slug}] DONE -> ${check.width}x${check.height} | ${check.duration}s | ${check.sizeKb} KB | poster ${res.posterKb} KB | blackPillarbox=${check.hasBlackPillarbox} (trimStart=${res.trimStart}s)`,
      )
      results.push({
        slug: task.slug,
        width: check.width,
        height: check.height,
        durationSec: check.duration,
        mp4KB: check.sizeKb,
        posterKB: res.posterKb,
        hasBlackPillarbox: check.hasBlackPillarbox,
        status:
          check.width === 1280 &&
          check.height === 720 &&
          !check.hasBlackPillarbox &&
          check.sizeKb <= 3276 &&
          check.duration >= 10
            ? 'PASS'
            : 'CHECK',
      })
    } catch (err) {
      console.error(`[${task.slug}] FAILED:`, err)
      results.push({ slug: task.slug, status: 'FAIL', error: err.message })
    }
  }

  console.log('\n=== BATCH 2 SUMMARY ===')
  console.table(results)

  const bad = results.filter((r) => r.status !== 'PASS')
  if (bad.length > 0) {
    console.warn('Items needing attention:', bad)
    process.exitCode = 1
  }
}

main()
