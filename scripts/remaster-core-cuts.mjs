import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { VIDEOS_OUT_DIR, verifyZeroBlackMargins } from './helpers/seg-recorder.mjs'

const MAX_BYTES = 3.2 * 1024 * 1024

/**
 * Remaster specs for the 4 disk E2E master recordings.
 * ZERO black pillarbox/letterbox margins (strict edge-to-edge 16:9 crop + Lanczos scale to 1280x720).
 * ZERO login screens, module redirects, static title cards, or loading spinners.
 */
const JOBS = [
  {
    slug: 'sge',
    posterAtSec: 0.5,
    segments: [
      // Appels d'Offres table -> Nouveau dossier modal -> Convertir en contrat -> success toast
      {
        input: 'C:\\Users\\PCCOS - PC\\Desktop\\Dev\\SEG\\test-results\\recordings\\admin-marches-short-fr.mp4',
        ss: 10.2,
        duration: 19.2,
        vf: 'crop=1440:810:0:0,scale=1280:720:flags=lanczos,fps=30,setsar=1',
      },
      // Affectation Par Contrat -> filter -> Affecter modal (Karim Benali) -> success toast
      {
        input: 'C:\\Users\\PCCOS - PC\\Desktop\\Dev\\SEG\\test-results\\recordings\\admin-marches-short-fr.mp4',
        ss: 36.5,
        duration: 8.2,
        vf: 'crop=1440:810:0:0,scale=1280:720:flags=lanczos,fps=30,setsar=1',
      },
    ],
  },
  {
    slug: 'opendesk',
    posterAtSec: 0.5,
    segments: [
      // Admin Room Management dashboard -> Add Room modal -> KPI jump -> Room table -> Edit Pricing modal -> saved table
      {
        input:
          'C:\\Users\\PCCOS - PC\\Desktop\\Dev\\open-desk\\userguide\\videos\\perfect-flows\\04_admin_room_management_and_pricing.mp4',
        ss: 13.8,
        duration: 13.5,
        vf: 'crop=1440:810:0:15,scale=1280:720:flags=lanczos,fps=30,setsar=1',
      },
      // Client hourly availability grid -> Booking modal -> Wallet checkout -> Receipt + Booking confirmed toast
      {
        input:
          'C:\\Users\\PCCOS - PC\\Desktop\\Dev\\open-desk\\userguide\\videos\\perfect-flows\\06_book_room_and_print_receipt.mp4',
        ss: 13.8,
        duration: 11.8,
        vf: 'crop=1440:810:0:45,scale=1280:720:flags=lanczos,fps=30,setsar=1',
      },
    ],
  },
  {
    slug: 'niro',
    posterAtSec: 2.5,
    segments: [
      // Student Admissions & Attendance Desk -> Deposit to Student Wallet -> Pay for Group -> NIRO barcode receipt
      {
        input: 'C:\\Users\\PCCOS - PC\\Desktop\\Dev\\niro\\recordings\\02-school-academics-and-daily-operations.mp4',
        ss: 136.2,
        duration: 12.0,
        vf: 'crop=1440:810:0:0,scale=1280:720:flags=lanczos,fps=30,setsar=1',
      },
      // Double-entry Transactions Ledger KPIs + color-coded rows + CSV export
      {
        input: 'C:\\Users\\PCCOS - PC\\Desktop\\Dev\\niro\\recordings\\04-financial-analytics-and-parent-portal.mp4',
        ss: 34.0,
        duration: 3.5,
        vf: 'crop=1440:810:0:0,scale=1280:720:flags=lanczos,fps=30,setsar=1',
      },
      // Parent Multi-School Portal -> Top Up Global Wallet -> Allocate from Parent Wallet to child
      {
        input: 'C:\\Users\\PCCOS - PC\\Desktop\\Dev\\niro\\recordings\\04-financial-analytics-and-parent-portal.mp4',
        ss: 54.0,
        duration: 8.5,
        vf: 'crop=1440:810:0:0,scale=1280:720:flags=lanczos,fps=30,setsar=1',
      },
    ],
  },
  {
    slug: 'qff-26-qtc',
    posterAtSec: 11.4,
    segments: [
      // QFF Leaderboard track & tab switching -> live search -> OpenQASM 2.0 Challenge Review Modal
      {
        input: 'C:\\Users\\PCCOS - PC\\Desktop\\Dev\\qtc\\qiskit-fall-fest\\recordings\\qff-full-demo.mp4',
        ss: 11.0,
        duration: 12.2,
        vf: 'scale=1280:720:flags=lanczos,fps=30,setsar=1',
      },
      // QTC Variational Quantum Algorithms Study Group -> Private Workspace -> Upcoming syncs & deadlines
      {
        input: 'C:\\Users\\PCCOS - PC\\Desktop\\Dev\\qtc\\qtc-website\\recordings\\qtc-full-demo.mp4',
        ss: 82.0,
        duration: 10.0,
        vf: 'scale=1280:720:flags=lanczos,fps=30,setsar=1',
      },
    ],
  },
]

function remasterJob(job) {
  for (const seg of job.segments) {
    if (!fs.existsSync(seg.input)) {
      throw new Error(`Missing source file for ${job.slug}: ${seg.input}`)
    }
  }

  fs.mkdirSync(VIDEOS_OUT_DIR, { recursive: true })
  const mp4Path = path.join(VIDEOS_OUT_DIR, `${job.slug}.mp4`)
  const posterPath = path.join(VIDEOS_OUT_DIR, `${job.slug}-poster.webp`)

  const args = ['-y']
  for (const seg of job.segments) {
    args.push('-ss', String(seg.ss), '-t', String(seg.duration), '-i', seg.input)
  }

  const filterParts = job.segments.map((seg, idx) => `[${idx}:v]${seg.vf},setpts=PTS-STARTPTS[v${idx}]`)
  const concatInputs = job.segments.map((_, idx) => `[v${idx}]`).join('')
  const filterComplex =
    job.segments.length === 1
      ? `${filterParts[0]}`
      : `${filterParts.join(';')};${concatInputs}concat=n=${job.segments.length}:v=1:a=0[vout]`
  const mapLabel = job.segments.length === 1 ? '[v0]' : '[vout]'

  args.push(
    '-filter_complex',
    filterComplex,
    '-map',
    mapLabel,
    '-c:v',
    'libx264',
    '-profile:v',
    'main',
    '-preset',
    'medium',
    '-crf',
    '23',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    '-an',
    mp4Path,
  )

  execFileSync('ffmpeg', args, { stdio: 'pipe' })

  // Tighten CRF automatically if file exceeds 3.2 MB
  for (const crf of [25, 27]) {
    if (fs.statSync(mp4Path).size <= MAX_BYTES) break
    const tmpPath = `${mp4Path}.tmp.mp4`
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
        String(crf),
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        '-an',
        tmpPath,
      ],
      { stdio: 'pipe' },
    )
    fs.renameSync(tmpPath, mp4Path)
  }

  // Extract poster WebP
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-ss',
      String(job.posterAtSec),
      '-i',
      mp4Path,
      '-vframes',
      '1',
      '-c:v',
      'libwebp',
      '-quality',
      '86',
      posterPath,
    ],
    { stdio: 'pipe' },
  )

  const stats = verifyZeroBlackMargins(mp4Path)
  const posterKb = Math.round(fs.statSync(posterPath).size / 1024)

  if (stats.width !== 1280 || stats.height !== 720) {
    throw new Error(`${job.slug}: invalid resolution ${stats.width}x${stats.height}`)
  }
  if (stats.hasBlackPillarbox) {
    throw new Error(`${job.slug}: black pillarbox detected! ${JSON.stringify(stats)}`)
  }
  if (fs.statSync(mp4Path).size > MAX_BYTES) {
    throw new Error(`${job.slug}: file too large (${stats.sizeKb} KB > 3276 KB)`)
  }

  return { slug: job.slug, mp4Path, posterPath, posterKb, ...stats }
}

const results = []
for (const job of JOBS) {
  const res = remasterJob(job)
  results.push(res)
  console.log(
    `[OK] ${res.slug}.mp4 | ${res.width}x${res.height} | ${res.duration}s | ${res.sizeKb} KB | poster=${res.posterKb} KB | pillarbox=${res.hasBlackPillarbox} | edges L:${res.left.mean}(s${res.left.std}) R:${res.right.mean}(s${res.right.std}) C:${res.center.mean}`,
  )
}

console.log('\nAll 4 core-feature remasters verified with ZERO black margins.')
