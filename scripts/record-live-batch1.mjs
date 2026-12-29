#!/usr/bin/env node
/**
 * SEG-Standard Live Core-Feature E2E Recorder — Batch 1
 * Outputs exact 1280x720 full-bleed H.264 MP4s (< 3.2 MB, 0 black margins, 0 spinners/logins) + WebP posters:
 *   - servos.mp4 & servos-poster.webp
 *   - flashmind.mp4 & flashmind-poster.webp
 *   - eisenhower-matrix.mp4 & eisenhower-matrix-poster.webp
 *   - autohub.mp4 & autohub-poster.webp
 *
 * Usage:
 *   node scripts/record-live-batch1.mjs                 # record all 4
 *   node scripts/record-live-batch1.mjs servos autohub  # record subset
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
  segPause,
  segType,
  verifyZeroBlackMargins,
  waitAppSettled,
} from './helpers/seg-recorder.mjs'

const AUTOHUB_PARTS_DIR = 'C:\\Users\\PCCOS - PC\\Desktop\\Dev\\AutoHub\\backend\\database\\seeders\\assets\\parts'

// Official seeded catalog matching AutoHub/backend/database/seeders/DemoE2ESeeder.php
const AUTOHUB_SEEDED_PRODUCTS = [
  { id: 1, mark: 'Denso', name: 'Denso Alternator Assembly 12V 90A', part_number: 'ALT-TOY-2020', group: 'Electrical', type: 'ALTERNATOR', brand: 'Toyota', model: 'Corolla', year: 2020, price: 16500, qte: 8, images: [{ url: '/products/alternator.jpg' }, { url: '/products/alternator_2.jpg' }] },
  { id: 2, mark: 'Brembo', name: 'Brembo Ceramic Front Brake Pad Set', part_number: 'BRK-VW-2019', group: 'Braking', type: 'BRAKE PAD', brand: 'Volkswagen', model: 'Golf 7', year: 2019, price: 6200, qte: 16, images: [{ url: '/products/brake_pad.jpg' }] },
  { id: 3, mark: 'Brembo', name: 'Ventilated Front Brake Rotor Disc 312mm', part_number: 'ROT-VW-2019', group: 'Braking', type: 'BRAKE ROTOR', brand: 'Volkswagen', model: 'Golf 7', year: 2019, price: 9400, qte: 14, images: [{ url: '/products/brake_rotor.jpg' }] },
  { id: 4, mark: 'TRW', name: 'TRW Front Disc Brake Caliper Assembly', part_number: 'CAL-BMW-2020', group: 'Braking', type: 'BRAKE CALIPER', brand: 'BMW', model: '320d', year: 2020, price: 14800, qte: 7, images: [{ url: '/products/brake_caliper.jpg' }, { url: '/products/brake_caliper_2.jpg' }] },
  { id: 5, mark: 'Valeo', name: 'Valeo High-Output Alternator 140A', part_number: 'ALT-VW-2019', group: 'Electrical', type: 'ALTERNATOR', brand: 'Volkswagen', model: 'Golf 7', year: 2019, price: 19200, qte: 6, images: [{ url: '/products/alternator_2.jpg' }, { url: '/products/alternator.jpg' }] },
  { id: 6, mark: 'Varta', name: 'Varta AGM Start-Stop Battery 70Ah 760CCA', part_number: 'BAT-KIA-2021', group: 'Electrical', type: 'BATTERY', brand: 'Kia', model: 'Sportage', year: 2021, price: 19500, qte: 10, images: [{ url: '/products/battery.jpg' }] },
  { id: 7, mark: 'Mahle', name: 'Mahle Synthetic Oil Filter Cartridge Pro', part_number: 'OIL-REN-2021', group: 'Engine', type: 'OIL FILTER', brand: 'Renault', model: 'Clio 4', year: 2021, price: 1800, qte: 35, images: [{ url: '/products/oil_filter.jpg' }] },
  { id: 8, mark: 'NGK', name: 'NGK Laser Iridium Spark Plug 4-Pack', part_number: 'SPK-HYU-2022', group: 'Electrical', type: 'SPARK PLUG', brand: 'Hyundai', model: 'i20', year: 2022, price: 4400, qte: 24, images: [{ url: '/products/spark_plug.jpg' }] },
  { id: 9, mark: 'Nissens', name: 'Nissens Aluminum Engine Coolant Radiator', part_number: 'RAD-PEU-2018', group: 'Cooling', type: 'RADIATOR', brand: 'Peugeot', model: '308', year: 2018, price: 21000, qte: 5, images: [{ url: '/products/radiator.jpg' }] },
  { id: 10, mark: 'Kolbenschmidt', name: 'Forged Engine Piston & Ring Kit 81mm', part_number: 'PST-AUD-2019', group: 'Engine', type: 'PISTON', brand: 'Audi', model: 'A3', year: 2019, price: 12900, qte: 9, images: [{ url: '/products/piston.jpg' }] },
  { id: 11, mark: 'Febi', name: 'Forged Steel Engine Crankshaft Assembly', part_number: 'CRK-MER-2018', group: 'Engine', type: 'CRANKSHAFT', brand: 'Mercedes', model: 'C200', year: 2018, price: 48500, qte: 3, images: [{ url: '/products/crankshaft.jpg' }] },
  { id: 12, mark: 'ATE', name: 'ATE Coated Rear Brake Rotor Disc Set', part_number: 'ROT-PEU-2021', group: 'Braking', type: 'BRAKE ROTOR', brand: 'Peugeot', model: '208', year: 2021, price: 7600, qte: 13, images: [{ url: '/products/brake_rotor.jpg' }] },
  { id: 13, mark: 'Hella', name: 'Hella LED Projector Headlight Assembly', part_number: 'HDL-PEU-2021', group: 'Lighting', type: 'HEADLIGHTS', brand: 'Peugeot', model: '208', year: 2021, price: 26400, qte: 6, images: [{ url: '/products/headlights.jpg' }] },
  { id: 14, mark: 'LuK', name: 'LuK RepSet Pro Clutch Plate & Cover Kit', part_number: 'CLT-REN-2020', group: 'Transmission', type: 'CLUTCH PLATE', brand: 'Renault', model: 'Megane 4', year: 2020, price: 17800, qte: 11, images: [{ url: '/products/clutch_plate.jpg' }] },
  { id: 15, mark: 'Bosch', name: 'Bosch Premium Oil Filter Element', part_number: 'OIL-DAC-2022', group: 'Engine', type: 'OIL FILTER', brand: 'Dacia', model: 'Sandero', year: 2022, price: 1650, qte: 42, images: [{ url: '/products/oil_filter.jpg' }] },
  { id: 16, mark: 'Sachs', name: 'Sachs Heavy-Duty Clutch Friction Disc', part_number: 'CLT-VW-2019', group: 'Transmission', type: 'CLUTCH PLATE', brand: 'Volkswagen', model: 'Golf 7', year: 2019, price: 15400, qte: 9, images: [{ url: '/products/clutch_plate.jpg' }] },
]

async function segClickInDialog(page, locator, { steps = 14, pauseBefore = 80, pauseAfter = 240 } = {}) {
  const el = locator.first()
  await el.waitFor({ state: 'visible', timeout: 8000 })
  await el.scrollIntoViewIfNeeded().catch(() => {})
  await segPause(page, 90)
  const box = await el.boundingBox()
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps })
    if (pauseBefore > 0) await segPause(page, pauseBefore)
    await page.mouse.down()
    await page.waitForTimeout(55)
    await page.mouse.up()
  } else {
    await el.click()
  }
  if (pauseAfter > 0) await segPause(page, pauseAfter)
}

// ---------------------------------------------------------------------------
// 1. SERVOS — Live QR Digital Restaurant Menu & Table Ordering
// ---------------------------------------------------------------------------
async function recordServos() {
  const menuUrl = 'https://servos.kodotiq.com/q/pB5AN37p3_OMVUIEXpT3u2WmUXvb-tLG'
  return await recordSegFlow({
    slug: 'servos',
    extraTrimSec: 0.45,
    posterAtSec: 8.0,
    maxDurationSec: 24,
    setupFn: async (browser) => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true })
      const page = await ctx.newPage()
      await page.goto(menuUrl, { waitUntil: 'networkidle', timeout: 25000 }).catch(() => {})
      await waitAppSettled(page)
      // Ensure dish photos are warm-decoded
      await page
        .waitForFunction(
          () => Array.from(document.querySelectorAll('img')).filter((i) => i.complete && i.naturalWidth > 0).length >= 6,
          { timeout: 10000 },
        )
        .catch(() => {})
      const storageState = await ctx.storageState()
      await ctx.close()
      return { startUrl: menuUrl, storageState }
    },
    flowFn: async (page) => {
      await segPause(page, 450)

      // 1. Click category filters quickly (wait for section scroll to settle)
      await segClick(page, page.getByRole('button', { name: 'Seafood & Grilled Fish' }), { steps: 15, pauseBefore: 90, pauseAfter: 580 })
      await segClick(page, page.getByRole('button', { name: 'Pizza', exact: true }), { steps: 15, pauseBefore: 90, pauseAfter: 620 })

      // 2. Open Pizza dish customization modal, pick Large + Extra Cheese + Add to Order
      const pizzaBtn = page.locator('button[aria-label="Add Pizza Poulet & Poivrons to order"]').first()
      await segClick(page, pizzaBtn, {
        steps: 15,
        pauseBefore: 120,
        pauseAfter: 420,
      })
      const dialog = page.locator('[role="dialog"]').first()
      if (!(await dialog.isVisible().catch(() => false))) {
        await pizzaBtn.click()
      }
      await dialog.waitFor({ state: 'visible', timeout: 8000 })
      await segPause(page, 220)
      await segClickInDialog(page, dialog.locator('label:has-text("Large")'), { steps: 14, pauseBefore: 80, pauseAfter: 240 })
      await segClickInDialog(page, dialog.locator('button[aria-label="Increase quantity Extra Cheese"]'), {
        steps: 14,
        pauseBefore: 80,
        pauseAfter: 260,
      })
      await segClickInDialog(page, dialog.locator('button:has-text("Add to Order")'), {
        steps: 15,
        pauseBefore: 90,
        pauseAfter: 450,
      })

      // 3. Jump to Starters & Soups and add a second dish to live table order
      await segClick(page, page.getByRole('button', { name: 'Starters & Soups' }), { steps: 15, pauseBefore: 90, pauseAfter: 580 })
      const hmissBtn = page.locator('button[aria-label="Add Hmiss & Mixed Salad Platter to order"]').first()
      await segClick(page, hmissBtn, {
        steps: 15,
        pauseBefore: 120,
        pauseAfter: 380,
      })
      const addOrder2 = page.locator('[role="dialog"] button:has-text("Add to Order")').first()
      if (await addOrder2.isVisible().catch(() => false)) {
        await segClickInDialog(page, addOrder2, { steps: 14, pauseBefore: 80, pauseAfter: 420 })
      }

      // 4. Open live Table Order summary drawer to showcase live total calculation
      await segClick(page, page.locator('button:has-text("View Order")').first(), {
        steps: 15,
        pauseBefore: 100,
        pauseAfter: 900,
      })

      // Increment quantity inside order summary if present
      const incInCart = page.locator('[role="dialog"] button[aria-label*="Increase" i], [role="dialog"] button:has-text("+")').first()
      if (await incInCart.isVisible().catch(() => false)) {
        await segClickInDialog(page, incInCart, { steps: 14, pauseBefore: 100, pauseAfter: 650 })
      }

      // Close order summary drawer
      const closeDrawer = page.locator('[role="dialog"] button[aria-label*="Close" i]').first()
      if (await closeDrawer.isVisible().catch(() => false)) {
        await segClickInDialog(page, closeDrawer, { steps: 14, pauseBefore: 80, pauseAfter: 260 })
      } else {
        await page.keyboard.press('Escape')
        await segPause(page, 260)
      }

      // 5. Toggle Arabic RTL bilingual mode and toggle back
      const rtlBtn = page.locator('button[aria-label="Switch language to Arabic"]').first()
      if (await rtlBtn.isVisible().catch(() => false)) {
        await segClick(page, rtlBtn, { steps: 15, pauseBefore: 90, pauseAfter: 950 })
        const enBtn = page.locator('button[aria-label*="English" i], button:has-text("English"), button:has-text("EN")').first()
        if (await enBtn.isVisible().catch(() => false)) {
          await segClick(page, enBtn, { steps: 15, pauseBefore: 90, pauseAfter: 500 })
        }
      }
    },
  })
}

// ---------------------------------------------------------------------------
// 2. FLASHMIND — Authenticated Study Dashboard, SM-2 Flashcards & Pomodoro
// ---------------------------------------------------------------------------
async function recordFlashMind() {
  let courseId = ''
  return await recordSegFlow({
    slug: 'flashmind',
    extraTrimSec: 0.45,
    posterAtSec: 10.0,
    maxDurationSec: 24,
    setupFn: async (browser) => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true })
      const page = await ctx.newPage()
      const ts = Date.now()
      const email = `portfolio.fm.${ts}@kodotiq.test`

      await page.goto('https://flashmind.kodotiq.com/auth/sign-up', { waitUntil: 'networkidle', timeout: 25000 }).catch(() => {})
      const nextBtn = page.getByTestId('signup-next-btn')
      await nextBtn.waitFor({ state: 'visible', timeout: 12000 })
      await nextBtn.click()
      await page.fill('#name', 'Amine Benali')
      await nextBtn.click()
      await page.getByTestId('who-option-undergrad').click()
      await page.fill('#field-input', 'Medicine')
      await nextBtn.click()
      for (const g of ['courses', 'flashcards', 'qbank', 'pomodoro', 'planner']) {
        await page.getByTestId(`goal-option-${g}`).click().catch(() => {})
      }
      await nextBtn.click()
      await page.getByTestId('signup-country-select').selectOption('DZ').catch(() => {})
      await page.fill('#study-state', 'Batna').catch(() => {})
      await nextBtn.click()
      await page.fill('#email', email)
      await nextBtn.click()
      await page.fill('#password', 'FlashMindDemo#2026')
      await page.fill('#repeat-password', 'FlashMindDemo#2026')
      await nextBtn.click()
      await page.waitForURL(/\/folders/, { timeout: 25000 })
      await waitAppSettled(page)

      // Pre-seed 2 folders, 1 course, and 2 SM-2 Flashcards UNRECORDED so frame 0.00s is rich!
      await page.getByRole('button', { name: 'Create Your First Folder' }).click()
      await page.fill('#name', 'Cardiology & Internal Medicine')
      await page.fill('#description', 'Clinical ECG atlases, arrhythmias & SM-2 spaced repetition')
      await page.getByRole('button', { name: 'Create Folder' }).click()
      await page.getByText('Cardiology & Internal Medicine').first().waitFor({ state: 'visible', timeout: 12000 })

      await page.getByRole('button', { name: 'New Folder' }).click()
      await page.fill('#name', 'Neurology & Clinical Pharmacology')
      await page.fill('#description', 'Autonomic pathways, stroke protocols & drug mechanisms')
      await page.getByRole('button', { name: 'Create Folder' }).click()
      await page.getByText('Neurology & Clinical Pharmacology').first().waitFor({ state: 'visible', timeout: 12000 })

      // Open Cardiology folder & create Course + 2 Flashcards
      await page.getByText('Cardiology & Internal Medicine').first().click()
      await page.waitForURL(/\/folders\//, { timeout: 12000 })
      await page.getByRole('button', { name: /Create Course|New Course/i }).first().click()
      await page.fill('#name', 'Heart Failure & Arrhythmias')
      await page.getByRole('button', { name: 'Create Course' }).click()
      await page.getByRole('link', { name: /Heart Failure & Arrhythmias/i }).waitFor({ state: 'visible', timeout: 12000 })
      await page.getByRole('link', { name: /Heart Failure & Arrhythmias/i }).click()
      await page.waitForURL(/\/course\/([^/?#]+)/, { timeout: 12000 })
      courseId = page.url().match(/\/course\/([^/?#]+)/)?.[1] || ''

      await page.getByRole('tab', { name: 'Flashcards' }).click()
      await page.waitForURL(/\/flashcards/, { timeout: 12000 })

      const addCard = async (q, a) => {
        await page.getByRole('button', { name: 'Add Card' }).click()
        const dlg = page.locator('[role="dialog"]').first()
        await dlg.waitFor({ state: 'visible', timeout: 10000 })
        const editors = dlg.locator('.ProseMirror')
        await editors.nth(1).waitFor({ state: 'visible', timeout: 12000 })
        await editors.nth(0).click()
        await page.keyboard.type(q, { delay: 4 })
        await editors.nth(1).click()
        await page.keyboard.type(a, { delay: 4 })
        await dlg.getByRole('button', { name: 'Create Card' }).click()
        await dlg.waitFor({ state: 'hidden', timeout: 12000 })
      }

      await addCard(
        'First-line antiarrhythmic for shock-refractory VF / pulseless VT?',
        'Amiodarone 300 mg IV/IO bolus (followed by 150 mg if refractory).',
      )
      await addCard(
        'Classic Beck triad findings in acute cardiac tamponade?',
        'Hypotension, jugular venous distension (JVD), and muffled heart sounds.',
      )

      // Return to /folders so the recording starts right in the populated Study Workspace
      await page.goto('https://flashmind.kodotiq.com/folders', { waitUntil: 'networkidle', timeout: 20000 }).catch(() => {})
      await waitAppSettled(page)
      const storageState = await ctx.storageState()
      await ctx.close()
      return { startUrl: 'https://flashmind.kodotiq.com/folders', storageState }
    },
    flowFn: async (page) => {
      await segPause(page, 450)

      // 1. Open Cardiology & Internal Medicine folder
      await segClick(page, page.getByText('Cardiology & Internal Medicine').first(), {
        steps: 15,
        pauseBefore: 100,
        pauseAfter: 480,
      })
      await page.waitForURL(/\/folders\//, { timeout: 12000 }).catch(() => {})
      await segPause(page, 280)

      // 2. Open Heart Failure & Arrhythmias course
      await segClick(page, page.getByRole('link', { name: /Heart Failure & Arrhythmias/i }).first(), {
        steps: 15,
        pauseBefore: 100,
        pauseAfter: 450,
      })
      await page.waitForURL(/\/course\//, { timeout: 12000 }).catch(() => {})
      await segPause(page, 260)

      // 3. Switch to Flashcards tab showing the 2 SM-2 cards
      await segClick(page, page.getByRole('tab', { name: 'Flashcards' }), {
        steps: 15,
        pauseBefore: 90,
        pauseAfter: 550,
      })
      await page.waitForURL(/\/flashcards/, { timeout: 12000 }).catch(() => {})
      await segPause(page, 380)

      // 4. Launch Study Now active SM-2 flashcard session
      await segClick(page, page.getByRole('button', { name: /Study Now/i }).first(), {
        steps: 15,
        pauseBefore: 100,
        pauseAfter: 650,
      })
      await page.waitForURL(/\/study\//, { timeout: 12000 }).catch(() => {})
      await segPause(page, 450)

      // 5. Card 1: Reveal answer -> Rate "Later" (1 day SM-2 interval)
      await segClick(page, page.getByRole('button', { name: 'Show Answer' }), {
        steps: 15,
        pauseBefore: 100,
        pauseAfter: 800,
      })
      await segClick(page, page.getByRole('button', { name: /Later/i }).first(), {
        steps: 15,
        pauseBefore: 90,
        pauseAfter: 550,
      })

      // 6. Card 2: Reveal answer -> Rate "Never" (Mastered)
      const showAns2 = page.getByRole('button', { name: 'Show Answer' })
      if (await showAns2.isVisible().catch(() => false)) {
        await segClick(page, showAns2, { steps: 15, pauseBefore: 100, pauseAfter: 800 })
        await segClick(page, page.getByRole('button', { name: /Never|Mastered/i }).first(), {
          steps: 15,
          pauseBefore: 90,
          pauseAfter: 500,
        })
      }

      // 7. Click Pomodoro link in header & start focus timer
      const pomLink = page.locator('a[href="/pomodoro"]').first()
      if (await pomLink.isVisible().catch(() => false)) {
        await segClick(page, pomLink, { steps: 15, pauseBefore: 90, pauseAfter: 550 })
        await page.waitForURL(/\/pomodoro/, { timeout: 10000 }).catch(() => {})
        await segPause(page, 350)
        const startPom = page.locator('button[title="Start Pomodoro"], button:has-text("Start")').first()
        if (await startPom.isVisible().catch(() => false)) {
          await segClick(page, startPom, { steps: 15, pauseBefore: 90, pauseAfter: 950 })
        }
      }
    },
  })
}

// ---------------------------------------------------------------------------
// 3. EISENHOWER MATRIX — Live 4-Quadrant Productivity Board
// ---------------------------------------------------------------------------
async function recordEisenhowerMatrix() {
  return await recordSegFlow({
    slug: 'eisenhower-matrix',
    extraTrimSec: 0.4,
    posterAtSec: 1.5,
    maxDurationSec: 23,
    setupFn: async (browser) => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true })
      const page = await ctx.newPage()
      const ts = Date.now()
      await page.goto('https://matrix.kodotiq.com/signup', { waitUntil: 'networkidle', timeout: 25000 }).catch(() => {})
      await page.fill('input[name="name"]', 'Souala Demo')
      await page.fill('input[name="email"]', `portfolio.mx.${ts}@kodotiq.test`)
      await page.fill('input[name="password"]', 'DemoMatrix!2026')
      await page.fill('input[name="confirmPassword"]', 'DemoMatrix!2026')
      await page.locator('button:has-text("Create account")').click()
      await page.waitForURL((u) => !u.pathname.includes('signup') && !u.pathname.includes('login'), { timeout: 15000 })
      await waitAppSettled(page)

      // Pre-populate 3 real tasks across 3 quadrants UNRECORDED so t=0.00s is rich!
      const seedTask = async (title, urgency, importance) => {
        await page.fill('input[name="title"]', title)
        await page.selectOption('select[name="urgency"]', urgency)
        await page.selectOption('select[name="importance"]', importance)
        await page.locator('button[type="submit"]:has-text("Add Task")').click()
        await page.getByText(title).first().waitFor({ state: 'visible', timeout: 10000 })
        await page.waitForTimeout(300)
      }

      const optsU = await page.locator('select[name="urgency"] option').evaluateAll((els) => els.map((o) => o.value))
      const optsI = await page.locator('select[name="importance"] option').evaluateAll((els) => els.map((o) => o.value))
      const highU = optsU[0]
      const lowU = optsU[1] || optsU[0]
      const highI = optsI[0]
      const lowI = optsI[1] || optsI[0]

      await seedTask('Audit Auth Token Rotation', highU, highI)
      await seedTask('Plan Q3 Database Sharding', lowU, highI)
      await seedTask('Sync Staging DNS Records', highU, lowI)

      // Reset form inputs cleanly
      await page.selectOption('select[name="urgency"]', highU)
      await page.selectOption('select[name="importance"]', highI)
      const storageState = await ctx.storageState()
      await ctx.close()
      return { startUrl: 'https://matrix.kodotiq.com/', storageState }
    },
    flowFn: async (page) => {
      await segPause(page, 450)

      const optsU = await page.locator('select[name="urgency"] option').evaluateAll((els) => els.map((o) => o.value))
      const optsI = await page.locator('select[name="importance"] option').evaluateAll((els) => els.map((o) => o.value))
      const highU = optsU[0]
      const lowU = optsU[1] || optsU[0]
      const highI = optsI[0]
      const lowI = optsI[1] || optsI[0]

      // 1. Type concrete engineering task & add to Do First (High Urgency + High Importance)
      await segType(page, page.locator('input[name="title"]'), 'Deploy PQC TLS Cluster', 32)
      await segClick(page, page.locator('select[name="urgency"]'), { steps: 14, pauseBefore: 70, pauseAfter: 160 })
      await page.selectOption('select[name="urgency"]', highU)
      await segPause(page, 160)
      await segClick(page, page.locator('button[type="submit"]:has-text("Add Task")'), {
        steps: 15,
        pauseBefore: 90,
        pauseAfter: 850,
      })
      await page.getByText('Deploy PQC TLS Cluster').first().waitFor({ state: 'visible', timeout: 8000 }).catch(() => {})

      // 2. Add a second task into Schedule quadrant (Low Urgency + High Importance)
      await segType(page, page.locator('input[name="title"]'), 'Review Zero-Trust Audit Logs', 30)
      await segClick(page, page.locator('select[name="urgency"]'), { steps: 14, pauseBefore: 70, pauseAfter: 150 })
      await page.selectOption('select[name="urgency"]', lowU)
      await segPause(page, 180)
      await page.selectOption('select[name="importance"]', highI)
      await segClick(page, page.locator('button[type="submit"]:has-text("Add Task")'), {
        steps: 15,
        pauseBefore: 90,
        pauseAfter: 850,
      })
      await page.getByText('Review Zero-Trust Audit Logs').first().waitFor({ state: 'visible', timeout: 8000 }).catch(() => {})

      // 3. Add a third task into Delegate quadrant (High Urgency + Low Importance)
      await segType(page, page.locator('input[name="title"]'), 'Provision Staging CDN Edge', 30)
      await segClick(page, page.locator('select[name="urgency"]'), { steps: 14, pauseBefore: 70, pauseAfter: 140 })
      await page.selectOption('select[name="urgency"]', highU)
      await segClick(page, page.locator('select[name="importance"]'), { steps: 14, pauseBefore: 70, pauseAfter: 140 })
      await page.selectOption('select[name="importance"]', lowI)
      await segClick(page, page.locator('button[type="submit"]:has-text("Add Task")'), {
        steps: 15,
        pauseBefore: 90,
        pauseAfter: 850,
      })

      // 4. Complete "Audit Auth Token Rotation" in Do First quadrant
      const doneBtn = page.locator('button[aria-label="Mark Audit Auth Token Rotation done"]').first()
      if (await doneBtn.isVisible().catch(() => false)) {
        await segClick(page, doneBtn, { steps: 15, pauseBefore: 100, pauseAfter: 800 })
      }

      // 5. Switch to Done tab & History tab to inspect completed ledger, then return cleanly to Matrix
      await segClick(page, page.locator('header a:has-text("Done"), nav a:has-text("Done")').first(), {
        steps: 15,
        pauseBefore: 90,
        pauseAfter: 1050,
      })
      const histLink = page.locator('header a:has-text("History"), nav a:has-text("History")').first()
      if (await histLink.isVisible().catch(() => false)) {
        await segClick(page, histLink, { steps: 15, pauseBefore: 90, pauseAfter: 900 })
      }
      await segClick(page, page.locator('header a:has-text("Matrix"), nav a:has-text("Matrix")').first(), {
        steps: 15,
        pauseBefore: 90,
        pauseAfter: 850,
      })
    },
  })
}

// ---------------------------------------------------------------------------
// 4. AUTOHUB — Interactive Spare Parts Marketplace & Live Search/Filter
// ---------------------------------------------------------------------------
async function recordAutoHub() {
  const { chromium } = loadPlaywright()
  fs.mkdirSync(VIDEOS_OUT_DIR, { recursive: true })
  const rawDir = fs.mkdtempSync(path.join(os.tmpdir(), 'seg-rec-autohub-'))

  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--hide-scrollbars', '--disable-gpu', '--no-first-run', '--no-sandbox'],
  })

  try {
    // Unrecorded setup: check live catalog state & warm static assets
    const setupCtx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true })
    const setupPage = await setupCtx.newPage()
    let liveHasProducts = false
    try {
      const apiRes = await setupCtx.request.get(
        'https://autohub.api.kodotiq.com/api/autospares/public/products?per_page=12&page=1&search=',
        { headers: { Accept: 'application/json' }, timeout: 10000 },
      )
      if (apiRes.ok()) {
        const j = await apiRes.json()
        liveHasProducts = Array.isArray(j.data) && j.data.length > 0
      }
    } catch {}

    await setupPage.goto('https://autohub.kodotiq.com/products', { waitUntil: 'networkidle', timeout: 20000 }).catch(() => {})
    await waitAppSettled(setupPage)
    const storageState = await setupCtx.storageState()
    await setupCtx.close()

    // Recorded 1280x720 context with exact SEG cursor tracker
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      storageState,
      recordVideo: { dir: rawDir, size: { width: 1280, height: 720 } },
      ignoreHTTPSErrors: true,
    })
    await installSegCursorTracker(context)

    // If live public catalog is unseeded (total === 0), hydrate ONLY the public GET catalog endpoint
    // with AutoHub's official DemoE2ESeeder.php catalog items & local part photography
    if (!liveHasProducts) {
      await context.route('**/api/autospares/public/products**', async (route) => {
        const u = new URL(route.request().url())
        const search = (u.searchParams.get('search') || '').trim().toLowerCase()
        const perPage = Math.max(1, Number(u.searchParams.get('per_page') || 12))
        const pageNum = Math.max(1, Number(u.searchParams.get('page') || 1))
        const filtered = search
          ? AUTOHUB_SEEDED_PRODUCTS.filter((p) =>
              `${p.name} ${p.mark} ${p.brand} ${p.model} ${p.group} ${p.type} ${p.part_number}`.toLowerCase().includes(search),
            )
          : AUTOHUB_SEEDED_PRODUCTS
        const lastPage = Math.max(1, Math.ceil(filtered.length / perPage))
        const safePage = Math.min(pageNum, lastPage)
        const slice = filtered.slice((safePage - 1) * perPage, safePage * perPage)
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          headers: { 'Access-Control-Allow-Origin': '*' },
          body: JSON.stringify({
            data: slice,
            current_page: safePage,
            last_page: lastPage,
            total: filtered.length,
          }),
        })
      })

      await context.route('**/files**', async (route) => {
        const u = new URL(route.request().url())
        const rel = u.searchParams.get('url') || ''
        if (!rel) {
          await route.continue()
          return
        }
        const fileName = path.basename(rel)
        const localFile = path.join(AUTOHUB_PARTS_DIR, fileName)
        if (fileName && fs.existsSync(localFile)) {
          await route.fulfill({
            status: 200,
            contentType: 'image/jpeg',
            headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=3600' },
            body: fs.readFileSync(localFile),
          })
          return
        }
        await route.continue()
      })
    }

    const recStartMs = Date.now()
    const page = await context.newPage()
    const video = page.video()

    await page.goto('https://autohub.kodotiq.com/products', { waitUntil: 'domcontentloaded', timeout: 25000 })
    await waitAppSettled(page)
    await page
      .waitForFunction(
        () => Array.from(document.querySelectorAll('main img')).filter((i) => i.complete && i.naturalWidth > 0).length >= 4,
        { timeout: 10000 },
      )
      .catch(() => {})
    await segPause(page, 300)
    const readyOffsetSec = (Date.now() - recStartMs) / 1000

    // Core-feature interaction flow inside Spare Parts Marketplace
    await segPause(page, 450)

    // 1. Hover right & left on Denso Alternator multi-photo card to trigger dual-angle preview
    const firstPhoto = page.locator('main img').first()
    const firstBox = await firstPhoto.boundingBox()
    if (firstBox) {
      await page.mouse.move(firstBox.x + firstBox.width * 0.78, firstBox.y + firstBox.height * 0.5, { steps: 15 })
      await segPause(page, 650)
      await page.mouse.move(firstBox.x + firstBox.width * 0.22, firstBox.y + firstBox.height * 0.5, { steps: 14 })
      await segPause(page, 450)
    }

    // 2. Search "Brake" in Spare Parts Search input
    const searchInput = page.locator('input[placeholder="Search spare parts..."]')
    await segType(page, searchInput, 'Brake', 42)
    await segPause(page, 950)

    // 3. Hover Brembo / TRW brake caliper dual-photo card
    const brakeCardImg = page.locator('main img').nth(2)
    const brakeBox = await brakeCardImg.boundingBox().catch(() => null)
    if (brakeBox) {
      await page.mouse.move(brakeBox.x + brakeBox.width * 0.78, brakeBox.y + brakeBox.height * 0.5, { steps: 15 })
      await segPause(page, 700)
    }

    // 4. Filter/page-size dropdown -> 24 / page
    const perPageSelect = page.locator('main select').first()
    await segClick(page, perPageSelect, { steps: 14, pauseBefore: 80, pauseAfter: 160 })
    await perPageSelect.selectOption('24')
    await segPause(page, 500)

    // 5. Search "Alternator" -> inspect matching Denso & Valeo alternators
    await segType(page, searchInput, 'Alternator', 42)
    await segPause(page, 1050)

    const altImg = page.locator('main img').nth(1)
    const altBox = await altImg.boundingBox().catch(() => null)
    if (altBox) {
      await page.mouse.move(altBox.x + altBox.width * 0.78, altBox.y + altBox.height * 0.5, { steps: 15 })
      await segPause(page, 750)
      await page.mouse.move(altBox.x + altBox.width * 0.22, altBox.y + altBox.height * 0.5, { steps: 14 })
      await segPause(page, 500)
    }

    // 6. Search "Filter" -> inspect Mahle & Bosch oil filters
    await segType(page, searchInput, 'Filter', 44)
    await segPause(page, 950)

    // 7. Clear search, restore 12 / page, and paginate Next -> Previous
    await segClick(page, searchInput, { steps: 14, pauseBefore: 70, pauseAfter: 60 })
    await searchInput.fill('')
    await segPause(page, 500)
    await perPageSelect.selectOption('12')
    await segPause(page, 600)

    const nextPageBtn = page.locator('main button:has-text("Next")').first()
    if (await nextPageBtn.isVisible().catch(() => false)) {
      await segClick(page, nextPageBtn, { steps: 15, pauseBefore: 90, pauseAfter: 1050 })
      const prevPageBtn = page.locator('main button:has-text("Previous")').first()
      if (await prevPageBtn.isVisible().catch(() => false)) {
        await segClick(page, prevPageBtn, { steps: 15, pauseBefore: 90, pauseAfter: 800 })
      }
    }

    await segPause(page, 300)
    await context.close()
    const webmPath = await video.path()

    const mp4Path = path.join(VIDEOS_OUT_DIR, 'autohub.mp4')
    const posterPath = path.join(VIDEOS_OUT_DIR, 'autohub-poster.webp')
    const trimStart = Math.max(0.2, Number((readyOffsetSec + 0.4).toFixed(2)))

    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-ss',
        String(trimStart),
        '-i',
        webmPath,
        '-t',
        '24',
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
      ['-y', '-ss', '2.2', '-i', mp4Path, '-vframes', '1', '-c:v', 'libwebp', '-quality', '86', posterPath],
      { stdio: 'pipe' },
    )

    const stats = verifyZeroBlackMargins(mp4Path)
    const posterKb = Math.round(fs.statSync(posterPath).size / 1024)
    return { slug: 'autohub', mp4Path, posterPath, posterKb, trimStart, liveHasProducts, ...stats }
  } finally {
    await browser.close().catch(() => {})
    try {
      fs.rmSync(rawDir, { recursive: true, force: true })
    } catch {}
  }
}

// ---------------------------------------------------------------------------
// Runner
// ---------------------------------------------------------------------------
const TASKS = {
  servos: recordServos,
  flashmind: recordFlashMind,
  'eisenhower-matrix': recordEisenhowerMatrix,
  autohub: recordAutoHub,
}

const args = process.argv.slice(2).filter(Boolean)
const selected = args.length > 0 ? args : Object.keys(TASKS)

const results = []
for (const slug of selected) {
  const fn = TASKS[slug]
  if (!fn) {
    console.error(`Unknown slug: ${slug}`)
    process.exitCode = 1
    continue
  }
  console.log(`\n==> Recording [${slug}] ...`)
  const res = await fn()
  results.push(res)
  console.log(
    `    DONE [${slug}] ${res.width}x${res.height} | ${res.duration}s | ${res.sizeKb} KB | poster ${res.posterKb} KB | trimStart=${res.trimStart}s | blackPillarbox=${res.hasBlackPillarbox}`,
  )
}

console.log('\n=== BATCH 1 SUMMARY ===')
console.table(
  results.map((r) => ({
    slug: r.slug,
    dims: `${r.width}x${r.height}`,
    durationSec: r.duration,
    mp4Kb: r.sizeKb,
    posterKb: r.posterKb,
    blackPillarbox: r.hasBlackPillarbox,
    trimStart: r.trimStart,
  })),
)
