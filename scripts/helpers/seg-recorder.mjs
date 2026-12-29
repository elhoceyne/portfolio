import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const FRONTEND_DIR = path.resolve(process.cwd(), 'frontend')
export const VIDEOS_OUT_DIR = path.join(FRONTEND_DIR, 'public', 'videos')
export const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

export function loadPlaywright() {
  return require(path.join(FRONTEND_DIR, 'node_modules', 'playwright-core'))
}

/**
 * Exact SEG cursor-tracker (from C:\Users\PCCOS - PC\Desktop\Dev\SEG\tests\e2e\helpers\cursor-tracker.js)
 * adapted for 1280x720 viewport + scrollbar hiding so recordings have zero visual chrome noise.
 */
export async function installSegCursorTracker(context) {
  await context.addInitScript(() => {
    const STYLE_ID = 'e2e-cursor-tracker-style'
    const CURSOR_ID = 'e2e-cursor-tracker'
    const POS_KEY = '__e2e_cursor_pos__'

    let lastX = 640
    let lastY = 360

    try {
      const saved = sessionStorage.getItem(POS_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
          lastX = parsed.x
          lastY = parsed.y
        }
      }
    } catch {}

    function ensureStyles() {
      if (document.getElementById(STYLE_ID)) return
      const style = document.createElement('style')
      style.id = STYLE_ID
      style.textContent = `
        html, body { scrollbar-width: none !important; }
        ::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
        #${CURSOR_ID} {
          position: fixed;
          top: 0;
          left: 0;
          width: 28px;
          height: 28px;
          pointer-events: none;
          z-index: 2147483647;
          transform: translate3d(${lastX}px, ${lastY}px, 0);
          will-change: transform;
          transition: filter 120ms ease;
        }
        #${CURSOR_ID} .e2e-cursor-halo {
          position: absolute;
          top: -12px;
          left: -12px;
          width: 24px;
          height: 24px;
          border-radius: 9999px;
          background: rgba(37, 99, 235, 0.22);
          border: 1.5px solid rgba(37, 99, 235, 0.55);
          transition: transform 120ms ease, background 120ms ease;
        }
        #${CURSOR_ID}.is-pressed .e2e-cursor-halo {
          transform: scale(0.72);
          background: rgba(37, 99, 235, 0.38);
        }
        #${CURSOR_ID} svg {
          position: relative;
          display: block;
          width: 24px;
          height: 24px;
          filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.35));
          transform-origin: 2px 2px;
          transition: transform 100ms ease;
        }
        #${CURSOR_ID}.is-pressed svg {
          transform: scale(0.88);
        }
        .e2e-click-ripple {
          position: fixed;
          top: 0;
          left: 0;
          width: 14px;
          height: 14px;
          margin-left: -7px;
          margin-top: -7px;
          border-radius: 9999px;
          border: 2.5px solid rgba(37, 99, 235, 0.9);
          background: rgba(37, 99, 235, 0.18);
          pointer-events: none;
          z-index: 2147483646;
          animation: e2e-ripple 420ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @keyframes e2e-ripple {
          0% { transform: scale(0.6); opacity: 1; }
          100% { transform: scale(3.4); opacity: 0; }
        }
      `
      ;(document.head || document.documentElement).appendChild(style)
    }

    function ensureCursor() {
      if (!document.body) return null
      ensureStyles()
      let cursor = document.getElementById(CURSOR_ID)
      if (!cursor) {
        cursor = document.createElement('div')
        cursor.id = CURSOR_ID
        cursor.setAttribute('aria-hidden', 'true')
        cursor.innerHTML = `
          <span class="e2e-cursor-halo"></span>
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M3 2.5L20.5 11.2L12.6 13.4L9.2 21L3 2.5Z" fill="#ffffff" stroke="#0f172a" stroke-width="1.8" stroke-linejoin="round" />
          </svg>
        `
        document.body.appendChild(cursor)
      }
      cursor.style.transform = `translate3d(${lastX}px, ${lastY}px, 0)`
      return cursor
    }

    function savePosition(x, y) {
      lastX = x
      lastY = y
      try {
        sessionStorage.setItem(POS_KEY, JSON.stringify({ x, y }))
      } catch {}
    }

    function spawnRipple(x, y) {
      if (!document.body) return
      const ripple = document.createElement('span')
      ripple.className = 'e2e-click-ripple'
      ripple.style.left = `${x}px`
      ripple.style.top = `${y}px`
      document.body.appendChild(ripple)
      window.setTimeout(() => ripple.remove(), 460)
    }

    window.addEventListener(
      'mousemove',
      (e) => {
        savePosition(e.clientX, e.clientY)
        const c = ensureCursor()
        if (c) c.style.transform = `translate3d(${lastX}px, ${lastY}px, 0)`
      },
      { capture: true, passive: true },
    )
    window.addEventListener(
      'mousedown',
      (e) => {
        savePosition(e.clientX, e.clientY)
        const c = ensureCursor()
        if (c) {
          c.style.transform = `translate3d(${lastX}px, ${lastY}px, 0)`
          c.classList.add('is-pressed')
        }
        spawnRipple(e.clientX, e.clientY)
      },
      { capture: true, passive: true },
    )
    window.addEventListener(
      'mouseup',
      () => {
        const c = document.getElementById(CURSOR_ID)
        if (c) c.classList.remove('is-pressed')
      },
      { capture: true, passive: true },
    )

    function attach() {
      ensureCursor()
      if (document.body && !window.__e2eCursorObserver) {
        const obs = new MutationObserver(() => {
          if (!document.getElementById(CURSOR_ID) || !document.getElementById(STYLE_ID)) ensureCursor()
        })
        obs.observe(document.body, { childList: true })
        window.__e2eCursorObserver = obs
      }
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', attach, { once: true })
    } else {
      attach()
    }
  })
}

export async function segPause(page, ms = 360) {
  if (ms > 0) await page.waitForTimeout(ms)
}

export async function segSmoothScrollTo(page, targetY, durationMs = 420) {
  await page.evaluate(
    ({ y, dur }) =>
      new Promise((resolve) => {
        const maxS = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
        const clamped = Math.max(0, Math.min(maxS, y))
        const startY = window.scrollY
        const delta = clamped - startY
        if (Math.abs(delta) < 4 || dur <= 0) {
          window.scrollTo({ top: clamped, behavior: 'instant' })
          resolve()
          return
        }
        const t0 = performance.now()
        const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
        const step = (now) => {
          const p = Math.min(1, (now - t0) / dur)
          window.scrollTo({ top: startY + delta * ease(p), behavior: 'instant' })
          if (p < 1) requestAnimationFrame(step)
          else resolve()
        }
        requestAnimationFrame(step)
      }),
    { y: targetY, dur: durationMs },
  )
}

/**
 * Smoothly scrolls ONLY if locator is outside the clean viewport band (zero instant jump),
 * then glides directly to element center at fast SEG human pace.
 */
export async function segMoveTo(page, locator, steps = 15) {
  const el = locator.first()
  await el.waitFor({ state: 'visible', timeout: 10000 })
  const scrollNeeded = await el.evaluate((node) => {
    const r = node.getBoundingClientRect()
    const vh = window.innerHeight
    if (r.top >= 64 && r.bottom <= vh - 56) return null
    const desired = window.scrollY + r.top - (vh - Math.min(r.height, 200)) / 2
    return Math.max(0, Math.min(document.documentElement.scrollHeight - vh, desired))
  })
  if (scrollNeeded !== null) {
    await segSmoothScrollTo(page, scrollNeeded, 380)
    await segPause(page, 90)
  }
  const box = await el.boundingBox()
  if (!box) return null
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y, { steps })
  return { x, y, box }
}

export async function segClick(page, locator, { steps = 15, pauseBefore = 95, pauseAfter = 150 } = {}) {
  const pos = await segMoveTo(page, locator, steps)
  if (pauseBefore > 0) await segPause(page, pauseBefore)
  if (pos) {
    await page.mouse.down()
    await page.waitForTimeout(55)
    await page.mouse.up()
  } else {
    await locator.first().click()
  }
  if (pauseAfter > 0) await segPause(page, pauseAfter)
}

export async function segType(page, locator, text, delay = 28) {
  await segClick(page, locator, { steps: 14, pauseBefore: 85, pauseAfter: 70 })
  await locator.first().fill('')
  await locator.first().pressSequentially(String(text), { delay })
  await segPause(page, 180)
}

export async function waitAppSettled(page, maxMs = 9000) {
  await page.waitForLoadState('domcontentloaded', { timeout: maxMs }).catch(() => {})
  await page.waitForLoadState('networkidle', { timeout: Math.min(4500, maxMs) }).catch(() => {})
  await page
    .waitForFunction(
      () =>
        document.readyState === 'complete' &&
        (document.body?.innerText?.trim().length ?? 0) > 40,
      { timeout: maxMs },
    )
    .catch(() => {})
  await segPause(page, 450)
}

/**
 * Checks whether an encoded MP4 has solid dark pillarbox/letterbox margins along left/right/top/bottom edges.
 */
export function verifyZeroBlackMargins(mp4Path) {
  const probe = JSON.parse(
    execFileSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-select_streams',
        'v:0',
        '-show_entries',
        'stream=width,height,r_frame_rate',
        '-show_entries',
        'format=duration,size',
        '-of',
        'json',
        mp4Path,
      ],
      { encoding: 'utf8' },
    ),
  )
  const w = Number(probe.streams[0].width)
  const h = Number(probe.streams[0].height)
  const duration = Number(probe.format.duration)
  const sizeKb = Math.round(Number(probe.format.size) / 1024)

  // Sample raw RGB24 frame at t=2s (or mid-point)
  const sampleT = Math.min(2.0, Math.max(0.4, duration / 2))
  const rgb = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-ss', String(sampleT), '-i', mp4Path, '-vframes', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
    { maxBuffer: w * h * 4 },
  )

  const avgEdgeLuma = (x0, y0, x1, y1) => {
    let sum = 0
    let count = 0
    let varianceSum = 0
    const vals = []
    for (let y = y0; y < y1; y += 2) {
      for (let x = x0; x < x1; x += 2) {
        const idx = (y * w + x) * 3
        const luma = 0.299 * rgb[idx] + 0.587 * rgb[idx + 1] + 0.114 * rgb[idx + 2]
        sum += luma
        vals.push(luma)
        count++
      }
    }
    const mean = sum / Math.max(1, count)
    for (const v of vals) varianceSum += (v - mean) ** 2
    return { mean: Math.round(mean), std: Math.round(Math.sqrt(varianceSum / Math.max(1, count))) }
  }

  const left = avgEdgeLuma(0, 40, 24, h - 40)
  const right = avgEdgeLuma(w - 24, 40, w, h - 40)
  const center = avgEdgeLuma(Math.round(w * 0.25), Math.round(h * 0.25), Math.round(w * 0.75), Math.round(h * 0.75))

  // Detect true pillarbox: both left & right 24px edges flat very dark (mean < 22, std < 3) while center is much brighter (mean > 85)
  const hasBlackPillarbox = left.mean < 22 && left.std < 3 && right.mean < 22 && right.std < 3 && center.mean > 85
  return { width: w, height: h, duration: Number(duration.toFixed(2)), sizeKb, hasBlackPillarbox, left, right, center }
}

/**
 * High-level SEG two-context recorder:
 * 1. setupFn(browser) runs unrecorded to pre-auth / warm caches and returns { startUrl, storageState? }.
 * 2. Opens 1280x720 recordedContext, installs SEG cursor tracker, navigates to startUrl, measures exact load time,
 *    runs flowFn(page), trims initial load via ffmpeg -ss so frame 0.00s starts cleanly inside the core workspace!
 */
export async function recordSegFlow({ slug, setupFn, flowFn, extraTrimSec = 0.35, posterAtSec = 1.6, maxDurationSec = 26 }) {
  const { chromium } = loadPlaywright()
  fs.mkdirSync(VIDEOS_OUT_DIR, { recursive: true })
  const rawDir = fs.mkdtempSync(path.join(os.tmpdir(), `seg-rec-${slug}-`))

  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--hide-scrollbars', '--disable-gpu', '--no-first-run', '--no-sandbox'],
  })

  try {
    const setupResult = await setupFn(browser)
    const { startUrl, storageState, preScrollY = 0, initLocalStorage } = setupResult

    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      ...(storageState ? { storageState } : {}),
      recordVideo: { dir: rawDir, size: { width: 1280, height: 720 } },
      ignoreHTTPSErrors: true,
    })
    await installSegCursorTracker(context)
    if (initLocalStorage) {
      await context.addInitScript((entries) => {
        for (const [k, v] of Object.entries(entries)) {
          try {
            localStorage.setItem(k, v)
          } catch {}
        }
      }, initLocalStorage)
    }

    const recStartMs = Date.now()
    const page = await context.newPage()
    const video = page.video()

    await page.goto(startUrl, { waitUntil: 'domcontentloaded', timeout: 25000 })
    await waitAppSettled(page)
    if (preScrollY > 0) {
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), preScrollY)
      await segPause(page, 250)
    }
    const readyOffsetSec = (Date.now() - recStartMs) / 1000

    await flowFn(page)
    await segPause(page, 300)

    await context.close()
    const webmPath = await video.path()

    const mp4Path = path.join(VIDEOS_OUT_DIR, `${slug}.mp4`)
    const posterPath = path.join(VIDEOS_OUT_DIR, `${slug}-poster.webp`)
    const trimStart = Math.max(0.2, Number((readyOffsetSec + extraTrimSec).toFixed(2)))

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

    // Re-encode slightly tighter if > 3.2 MB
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
