#!/usr/bin/env node
/**
 * Live CDP E2E Video Recorder for Souala Elhoussine Portfolio v2
 *
 * Launches isolated headless Chrome via CDP over Node's built-in WebSocket,
 * injects a non-intrusive visual cursor tracker + click ripple overlay,
 * executes 8 human-paced E2E interaction scenarios (15-22s each),
 * encodes 1280x720 H.264 MP4s (< 3.0 MB) and WebP posters via ffmpeg,
 * and verifies all outputs with ffprobe.
 *
 * Usage:
 *   node scripts/record-live-e2e-videos.mjs            # record all 8 apps
 *   node scripts/record-live-e2e-videos.mjs servos     # record specific slug(s)
 */

import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT_DIR, 'frontend', 'public', 'videos');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const DEBUG_PORT = 9461;
const VIEWPORT = { width: 1280, height: 720 };
const MAX_MP4_BYTES = 3.0 * 1024 * 1024;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---------------------------------------------------------------------------
// Visual Cursor Tracker & Click Ripple (injected on every new document)
// ---------------------------------------------------------------------------
const CURSOR_OVERLAY_SCRIPT = `
(() => {
  if (window.__e2eCursorInitialized) return;
  window.__e2eCursorInitialized = true;

  const STORAGE_KEY = '__e2e_cursor_pos';
  let pos = { x: 640, y: 360 };
  try {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
        pos = parsed;
      }
    }
  } catch (_) {}

  let targetX = pos.x;
  let targetY = pos.y;
  let ringX = pos.x;
  let ringY = pos.y;

  const styleId = 'e2e-cursor-style';
  function ensureStyles() {
    if (document.getElementById(styleId)) return;
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = \`
      #e2e-cursor-pointer {
        position: fixed;
        top: 0;
        left: 0;
        width: 14px;
        height: 14px;
        border-radius: 9999px;
        background: #2563eb;
        border: 2.5px solid #ffffff;
        box-shadow: 0 2px 10px rgba(37, 99, 235, 0.45), 0 1px 3px rgba(0, 0, 0, 0.35);
        pointer-events: none !important;
        z-index: 2147483647;
        transform: translate3d(-100px, -100px, 0) translate(-50%, -50%);
        will-change: transform;
        box-sizing: border-box;
      }
      #e2e-cursor-ring {
        position: fixed;
        top: 0;
        left: 0;
        width: 34px;
        height: 34px;
        border-radius: 9999px;
        border: 2px solid rgba(56, 189, 248, 0.95);
        background: rgba(37, 99, 235, 0.14);
        pointer-events: none !important;
        z-index: 2147483646;
        transform: translate3d(-100px, -100px, 0) translate(-50%, -50%);
        will-change: transform;
        box-sizing: border-box;
      }
      .e2e-click-ripple {
        position: fixed;
        width: 18px;
        height: 18px;
        border-radius: 9999px;
        border: 2.5px solid rgba(56, 189, 248, 0.95);
        background: rgba(37, 99, 235, 0.22);
        pointer-events: none !important;
        z-index: 2147483645;
        transform: translate(-50%, -50%) scale(0.4);
        opacity: 0.95;
        animation: e2e-ripple-expand 480ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        box-sizing: border-box;
      }
      @keyframes e2e-ripple-expand {
        0% {
          transform: translate(-50%, -50%) scale(0.4);
          opacity: 0.95;
        }
        100% {
          transform: translate(-50%, -50%) scale(3.2);
          opacity: 0;
        }
      }
    \`;
    (document.head || document.documentElement).appendChild(style);
  }

  function ensureElements() {
    const root = document.body || document.documentElement;
    if (!root) return null;
    ensureStyles();

    let pointer = document.getElementById('e2e-cursor-pointer');
    if (!pointer) {
      pointer = document.createElement('div');
      pointer.id = 'e2e-cursor-pointer';
      pointer.setAttribute('aria-hidden', 'true');
      root.appendChild(pointer);
    }

    let ring = document.getElementById('e2e-cursor-ring');
    if (!ring) {
      ring = document.createElement('div');
      ring.id = 'e2e-cursor-ring';
      ring.setAttribute('aria-hidden', 'true');
      root.appendChild(ring);
    }

    return { pointer, ring };
  }

  function persistPos(x, y) {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ x, y }));
    } catch (_) {}
  }

  function spawnRipple(x, y) {
    const root = document.body || document.documentElement;
    if (!root) return;
    ensureStyles();
    const ripple = document.createElement('div');
    ripple.className = 'e2e-click-ripple';
    ripple.setAttribute('aria-hidden', 'true');
    ripple.style.left = x + 'px';
    ripple.style.top = y + 'px';
    root.appendChild(ripple);
    setTimeout(() => ripple.remove(), 520);
  }

  window.addEventListener('mousemove', (e) => {
    targetX = e.clientX;
    targetY = e.clientY;
    persistPos(targetX, targetY);
  }, { passive: true, capture: true });

  window.addEventListener('mousedown', (e) => {
    targetX = e.clientX;
    targetY = e.clientY;
    persistPos(targetX, targetY);
    spawnRipple(targetX, targetY);
  }, { passive: true, capture: true });

  function tick() {
    const els = ensureElements();
    if (els) {
      ringX += (targetX - ringX) * 0.22;
      ringY += (targetY - ringY) * 0.22;
      els.pointer.style.transform = 'translate3d(' + targetX + 'px, ' + targetY + 'px, 0) translate(-50%, -50%)';
      els.ring.style.transform = 'translate3d(' + ringX.toFixed(2) + 'px, ' + ringY.toFixed(2) + 'px, 0) translate(-50%, -50%)';
    }
    requestAnimationFrame(tick);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      ensureElements();
    }, { once: true });
  }
  requestAnimationFrame(tick);
})();
`;

// ---------------------------------------------------------------------------
// Minimal CDP WebSocket Client (Node built-in WebSocket)
// ---------------------------------------------------------------------------
class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
  }

  async connect() {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;

      const onOpen = () => {
        ws.removeEventListener('error', onError);
        resolve();
      };
      const onError = (err) => {
        reject(new Error(`CDP WebSocket error: ${err.message || err}`));
      };

      ws.addEventListener('open', onOpen, { once: true });
      ws.addEventListener('error', onError, { once: true });

      ws.addEventListener('message', (event) => {
        let msg;
        try {
          msg = JSON.parse(typeof event.data === 'string' ? event.data : event.data.toString());
        } catch {
          return;
        }
        if (msg.id) {
          const entry = this.pending.get(msg.id);
          if (entry) {
            this.pending.delete(msg.id);
            clearTimeout(entry.timer);
            if (msg.error) {
              entry.reject(new Error(`CDP ${entry.method}: ${msg.error.message}`));
            } else {
              entry.resolve(msg.result);
            }
          }
        } else if (msg.method) {
          const handlers = this.listeners.get(msg.method);
          if (handlers) {
            for (const fn of handlers) {
              try {
                fn(msg.params);
              } catch (e) {
                console.error(`[CDP event ${msg.method}] handler error:`, e.message);
              }
            }
          }
        }
      });

      ws.addEventListener('close', () => {
        for (const [, entry] of this.pending) {
          clearTimeout(entry.timer);
          entry.reject(new Error(`CDP WebSocket closed while waiting for ${entry.method}`));
        }
        this.pending.clear();
      });
    });
  }

  send(method, params = {}, timeoutMs = 20000) {
    return new Promise((resolve, reject) => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        return reject(new Error(`CDP WebSocket not open for ${method}`));
      }
      const id = this.nextId++;
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout (${timeoutMs}ms) on ${method}`));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer, method });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  on(event, handler) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(handler);
  }

  off(event, handler) {
    const set = this.listeners.get(event);
    if (set) set.delete(handler);
  }

  close() {
    if (this.ws) {
      try {
        this.ws.close();
      } catch (_) {}
      this.ws = null;
    }
  }
}

// ---------------------------------------------------------------------------
// Human-Paced Interaction Controller
// ---------------------------------------------------------------------------
class PageController {
  constructor(cdp) {
    this.cdp = cdp;
    this.curX = 640;
    this.curY = 360;
  }

  async evalValue(expression, awaitPromise = false) {
    const res = await this.cdp.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.text || 'Runtime.evaluate exception');
    }
    return res.result ? res.result.value : undefined;
  }

  async navigate(url) {
    await this.cdp.send('Page.navigate', { url });
  }

  async waitHydrated(maxWaitMs = 8000) {
    const start = Date.now();
    while (Date.now() - start < maxWaitMs) {
      try {
        const ready = await this.evalValue(`
          (() => {
            if (document.readyState !== 'complete') return false;
            if (!document.body) return false;
            return document.body.innerText.trim().length > 60;
          })()
        `);
        if (ready) break;
      } catch (_) {
        // page still transitioning
      }
      await sleep(200);
    }
    await sleep(600);
  }

  async resetCursor(x = 640, y = 360) {
    this.curX = x;
    this.curY = y;
    await this.cdp.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: Math.round(x),
      y: Math.round(y),
    });
  }

  async smoothMoveTo(targetX, targetY, durationMs = 650) {
    const sx = this.curX;
    const sy = this.curY;
    const tx = Math.max(12, Math.min(VIEWPORT.width - 12, targetX));
    const ty = Math.max(12, Math.min(VIEWPORT.height - 12, targetY));

    const dx = tx - sx;
    const dy = ty - sy;
    const dist = Math.hypot(dx, dy);

    // Quadratic Bezier control point with subtle organic arc
    const mx = (sx + tx) / 2;
    const my = (sy + ty) / 2;
    const curveSign = (sx + sy) % 2 === 0 ? 1 : -1;
    const arcOffset = Math.min(85, Math.max(14, dist * 0.16)) * curveSign;
    const nx = dist > 1 ? -dy / dist : 0;
    const ny = dist > 1 ? dx / dist : 0;
    const cx = Math.max(16, Math.min(VIEWPORT.width - 16, mx + nx * arcOffset));
    const cy = Math.max(16, Math.min(VIEWPORT.height - 16, my + ny * arcOffset));

    const steps = Math.max(12, Math.round(durationMs / 16));
    const stepDelay = durationMs / steps;

    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      // Cubic ease-in-out
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const omt = 1 - e;
      const x = omt * omt * sx + 2 * omt * e * cx + e * e * tx;
      const y = omt * omt * sy + 2 * omt * e * cy + e * e * ty;

      this.curX = x;
      this.curY = y;
      await this.cdp.send('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        x: Math.round(x),
        y: Math.round(y),
      });
      await sleep(stepDelay);
    }
  }

  async humanSlowScrollTo(targetY, durationMs = 1800) {
    await this.evalValue(
      `new Promise((resolve) => {
        const startY = window.scrollY || window.pageYOffset || 0;
        const maxScroll = Math.max(0, (document.documentElement.scrollHeight || document.body.scrollHeight) - window.innerHeight);
        const endY = Math.max(0, Math.min(maxScroll, ${Number(targetY)}));
        const delta = endY - startY;
        const dur = Math.max(100, ${Number(durationMs)});
        if (Math.abs(delta) < 2) { resolve(endY); return; }
        const startTime = performance.now();
        function step(now) {
          const t = Math.min(1, (now - startTime) / dur);
          const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
          window.scrollTo(0, startY + delta * e);
          if (t < 1) requestAnimationFrame(step);
          else resolve(endY);
        }
        requestAnimationFrame(step);
      })`,
      true
    );
  }

  async getScrollInfo() {
    return (
      (await this.evalValue(`(() => {
        const sh = Math.max(document.documentElement.scrollHeight || 0, document.body ? document.body.scrollHeight : 0);
        const ih = window.innerHeight || 720;
        return { scrollY: window.scrollY || 0, maxScrollY: Math.max(0, sh - ih), scrollHeight: sh, innerHeight: ih };
      })()`)) || { scrollY: 0, maxScrollY: 0, scrollHeight: 720, innerHeight: 720 }
    );
  }

  async findVisibleTarget(selectorOrTextList) {
    const items = Array.isArray(selectorOrTextList) ? selectorOrTextList : [selectorOrTextList];
    const itemsJson = JSON.stringify(items);

    return await this.evalValue(`(() => {
      const items = ${itemsJson};
      function isVisible(el) {
        if (!el) return false;
        const style = window.getComputedStyle(el);
        if (!style || style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) < 0.05) {
          return false;
        }
        const r = el.getBoundingClientRect();
        return r.width > 4 && r.height > 4;
      }

      for (const item of items) {
        if (!item || typeof item !== 'string') continue;

        // Explicit text lookup or CSS selector lookup
        const isExplicitText = item.startsWith('text:');
        const query = isExplicitText ? item.slice(5).trim().toLowerCase() : item;

        if (!isExplicitText) {
          try {
            const matches = document.querySelectorAll(query);
            for (const el of matches) {
              if (isVisible(el)) {
                const r = el.getBoundingClientRect();
                return {
                  found: true,
                  cx: r.left + r.width / 2,
                  cy: r.top + r.height / 2,
                  top: r.top,
                  bottom: r.bottom,
                  docTop: r.top + window.scrollY,
                  matched: item,
                };
              }
            }
          } catch (_) {
            // Treat as text match below
          }
        }

        // Text match on interactive elements
        const needle = query.toLowerCase();
        const candidates = document.querySelectorAll('a, button, [role="button"], [role="tab"], input[type="submit"], summary, label');
        for (const el of candidates) {
          if (!isVisible(el)) continue;
          const txt = (el.innerText || el.textContent || el.getAttribute('aria-label') || '').trim().toLowerCase();
          if (txt && txt.includes(needle)) {
            const r = el.getBoundingClientRect();
            return {
              found: true,
              cx: r.left + r.width / 2,
              cy: r.top + r.height / 2,
              top: r.top,
              bottom: r.bottom,
              docTop: r.top + window.scrollY,
              matched: item,
            };
          }
        }
      }
      return { found: false };
    })()`);
  }

  async humanClickSelector(selectorOrTextList, opts = {}) {
    const { moveDurationMs = 620, postClickWaitMs = 500 } = opts;
    try {
      let target = await this.findVisibleTarget(selectorOrTextList);
      if (!target || !target.found) return false;

      // Smoothly scroll into view if outside comfortable viewport bounds
      if (target.top < 72 || target.bottom > VIEWPORT.height - 64) {
        const desiredScrollY = Math.max(0, target.docTop - VIEWPORT.height * 0.42);
        await this.humanSlowScrollTo(desiredScrollY, 1000);
        await sleep(180);
        target = await this.findVisibleTarget(selectorOrTextList);
        if (!target || !target.found) return false;
      }

      const cx = Math.max(16, Math.min(VIEWPORT.width - 16, target.cx));
      const cy = Math.max(16, Math.min(VIEWPORT.height - 16, target.cy));

      await this.smoothMoveTo(cx, cy, moveDurationMs);
      await sleep(160);

      await this.cdp.send('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        x: Math.round(cx),
        y: Math.round(cy),
        button: 'left',
        clickCount: 1,
      });
      await sleep(75);
      await this.cdp.send('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        x: Math.round(cx),
        y: Math.round(cy),
        button: 'left',
        clickCount: 1,
      });

      if (postClickWaitMs > 0) await sleep(postClickWaitMs);
      return true;
    } catch (_) {
      return false;
    }
  }

  async hoverSelector(selectorOrTextList, moveDurationMs = 580) {
    try {
      const target = await this.findVisibleTarget(selectorOrTextList);
      if (!target || !target.found) return false;
      if (target.top >= 20 && target.bottom <= VIEWPORT.height - 20) {
        await this.smoothMoveTo(target.cx, target.cy, moveDurationMs);
        return true;
      }
      return false;
    } catch (_) {
      return false;
    }
  }

  async humanTypeText(selectorOrTextList, text, charDelayMs = 45) {
    const clicked = await this.humanClickSelector(selectorOrTextList, {
      moveDurationMs: 550,
      postClickWaitMs: 180,
    });
    if (!clicked) return false;

    for (const ch of text) {
      await this.cdp.send('Input.dispatchKeyEvent', {
        type: 'char',
        text: ch,
      });
      await sleep(charDelayMs);
    }
    return true;
  }

  /**
   * Gentle human cruise fallback when an optional selector isn't present.
   */
  async smoothCruise(points = []) {
    for (const [x, y, dur = 650, pause = 260] of points) {
      await this.smoothMoveTo(x, y, dur);
      await sleep(pause);
    }
  }
}

// ---------------------------------------------------------------------------
// Screencast Session Recorder
// ---------------------------------------------------------------------------
class ScreencastRecorder {
  constructor(cdp, tempDir) {
    this.cdp = cdp;
    this.tempDir = tempDir;
    this.frames = [];
    this.recording = false;
    this.onFrame = this.onFrame.bind(this);
  }

  async start() {
    fs.mkdirSync(this.tempDir, { recursive: true });
    this.frames = [];
    this.recording = true;
    this.cdp.on('Page.screencastFrame', this.onFrame);
    await this.cdp.send('Page.startScreencast', {
      format: 'jpeg',
      quality: 88,
      maxWidth: VIEWPORT.width,
      maxHeight: VIEWPORT.height,
      everyNthFrame: 1,
    });
  }

  onFrame(params) {
    // Ack immediately so Chrome keeps sending frames
    this.cdp.send('Page.screencastFrameAck', { sessionId: params.sessionId }).catch(() => {});
    if (!this.recording) return;

    const index = this.frames.length + 1;
    const filename = `frame_${String(index).padStart(5, '0')}.jpg`;
    const filePath = path.join(this.tempDir, filename);
    const ts =
      params.metadata && typeof params.metadata.timestamp === 'number'
        ? params.metadata.timestamp
        : Date.now() / 1000;

    try {
      fs.writeFileSync(filePath, Buffer.from(params.data, 'base64'));
      this.frames.push({ filePath, filename, ts });
    } catch (err) {
      console.error('[Screencast] Failed writing frame:', err.message);
    }
  }

  async stop() {
    this.recording = false;
    this.cdp.off('Page.screencastFrame', this.onFrame);
    try {
      await this.cdp.send('Page.stopScreencast');
    } catch (_) {}
    await sleep(150);
    return this.frames;
  }

  encode(outMp4, outPoster) {
    if (this.frames.length < 5) {
      throw new Error(`Too few frames captured (${this.frames.length})`);
    }

    // Build frames.ffconcat with clamped inter-frame durations (0.01s .. 2.5s)
    const lines = ['ffconcat version 1.0'];
    for (let i = 0; i < this.frames.length; i++) {
      const cur = this.frames[i];
      const next = this.frames[i + 1];
      let dur = 0.033;
      if (next) {
        const dt = next.ts - cur.ts;
        dur = Math.max(0.01, Math.min(2.5, Number.isFinite(dt) && dt > 0 ? dt : 0.033));
      } else {
        dur = 0.35;
      }
      const safePath = cur.filePath.replace(/\\/g, '/').replace(/'/g, "'\\''");
      lines.push(`file '${safePath}'`);
      lines.push(`duration ${dur.toFixed(4)}`);
    }
    // Duplicate last frame path per ffmpeg concat demuxer spec
    const lastSafe = this.frames[this.frames.length - 1].filePath
      .replace(/\\/g, '/')
      .replace(/'/g, "'\\''");
    lines.push(`file '${lastSafe}'`);

    const concatPath = path.join(this.tempDir, 'frames.ffconcat');
    fs.writeFileSync(concatPath, lines.join('\n') + '\n', 'utf8');

    const runEncode = (crf) => {
      execFileSync(
        'ffmpeg',
        [
          '-y',
          '-f', 'concat',
          '-safe', '0',
          '-i', concatPath,
          '-vf', 'scale=1280:720:flags=lanczos,fps=30',
          '-c:v', 'libx264',
          '-profile:v', 'main',
          '-preset', 'fast',
          '-crf', String(crf),
          '-pix_fmt', 'yuv420p',
          '-movflags', '+faststart',
          '-an',
          outMp4,
        ],
        { stdio: 'pipe' }
      );
    };

    runEncode(24);
    let stat = fs.statSync(outMp4);
    if (stat.size > MAX_MP4_BYTES) {
      console.log(`  -> ${(stat.size / 1024 / 1024).toFixed(2)} MB > 3.0 MB, re-encoding at crf 27...`);
      runEncode(27);
      stat = fs.statSync(outMp4);
    }
    if (stat.size > MAX_MP4_BYTES) {
      console.log(`  -> ${(stat.size / 1024 / 1024).toFixed(2)} MB > 3.0 MB, re-encoding at crf 30...`);
      runEncode(30);
    }

    // Extract poster WebP at t=1.5s
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-ss', '1.5',
        '-i', outMp4,
        '-vframes', '1',
        '-c:v', 'libwebp',
        '-quality', '84',
        outPoster,
      ],
      { stdio: 'pipe' }
    );
  }
}

// ---------------------------------------------------------------------------
// 8 Live E2E Scenarios (target 15-20s each)
// ---------------------------------------------------------------------------
const SCENARIOS = [
  {
    slug: 'servos',
    url: 'https://servos.kodotiq.com',
    run: async (page) => {
      // Hero gaze + smooth hover
      await page.smoothCruise([
        [460, 280, 750, 350],
        [780, 340, 700, 300],
      ]);

      // Try clicking View Menu / Live Demo or navigate to bistro-kodotiq
      const clicked = await page.humanClickSelector([
        'a[href*="/r/"]',
        'text:View Menu',
        'text:Live Menu',
        'text:Demo',
        'text:Explore',
      ], { postClickWaitMs: 900 });

      if (!clicked) {
        await page.navigate('https://servos.kodotiq.com/r/bistro-kodotiq');
      }
      await page.waitHydrated(7000);

      // Browse menu categories & dishes
      await page.smoothCruise([
        [340, 240, 650, 280],
        [680, 320, 650, 280],
      ]);

      await page.humanClickSelector([
        'button[role="tab"]:nth-of-type(2)',
        '[data-category]:nth-of-type(2)',
        'text:Mains',
        'text:Drinks',
        'text:Starters',
        'text:Desserts',
      ], { postClickWaitMs: 650 });

      const info = await page.getScrollInfo();
      const mid = Math.min(info.maxScrollY, 950);
      const deep = Math.min(info.maxScrollY, 1900);

      await page.humanSlowScrollTo(mid, 2400);
      await page.smoothCruise([
        [420, 340, 650, 250],
        [860, 400, 650, 300],
      ]);
      await page.humanSlowScrollTo(deep, 2400);
      await page.smoothMoveTo(580, 320, 700);
      await sleep(450);
      await page.humanSlowScrollTo(0, 2200);
      await page.smoothMoveTo(640, 280, 650);
      await sleep(500);
    },
  },
  {
    slug: 'autohub',
    url: 'https://autohub.kodotiq.com',
    run: async (page) => {
      // Hero & features smooth scroll
      await page.smoothCruise([
        [480, 300, 700, 350],
        [820, 360, 650, 250],
      ]);
      const info1 = await page.getScrollInfo();
      await page.humanSlowScrollTo(Math.min(info1.maxScrollY, 820), 2200);
      await page.smoothMoveTo(540, 340, 650);
      await sleep(400);
      await page.humanSlowScrollTo(0, 1400);

      // Click /products link
      const wentProducts = await page.humanClickSelector([
        'a[href*="/products"]',
        'text:Products',
        'text:Catalog',
        'text:Shop',
        'text:Browse',
      ], { postClickWaitMs: 900 });

      if (!wentProducts) {
        await page.navigate('https://autohub.kodotiq.com/products');
      }
      await page.waitHydrated(7000);

      // Type "brake" into search input if present
      const typed = await page.humanTypeText(
        [
          'input[type="search"]',
          'input[placeholder*="search" i]',
          'input[placeholder*="part" i]',
          'input[name*="search" i]',
          'input[name*="q" i]',
          'input[type="text"]',
        ],
        'brake',
        55
      );
      if (typed) {
        await sleep(950);
      }

      // Smoothly browse parts cards
      const info2 = await page.getScrollInfo();
      await page.smoothCruise([
        [360, 420, 700, 300],
        [760, 420, 700, 300],
      ]);
      await page.humanSlowScrollTo(Math.min(info2.maxScrollY, 920), 2300);
      await page.smoothCruise([
        [480, 350, 650, 350],
        [840, 360, 650, 350],
      ]);
      await page.humanSlowScrollTo(0, 1600);
      await sleep(450);
    },
  },
  {
    slug: 'gemgym',
    url: 'https://gemgym.kodotiq.com',
    run: async (page) => {
      await page.smoothCruise([
        [520, 290, 700, 350],
        [760, 360, 650, 250],
      ]);

      // Click interactive workspace tabs
      const tabs = [
        ['text:Front-Desk Check-In', 'text:Check-In'],
        ['text:Members & Pairing', 'text:Members'],
        ['text:Plans & Pricing', 'text:Pricing'],
        ['text:For Athletes', 'text:For Clubs'],
      ];

      for (const tabGroup of tabs) {
        const ok = await page.humanClickSelector(tabGroup, {
          moveDurationMs: 650,
          postClickWaitMs: 950,
        });
        if (ok) {
          await page.smoothMoveTo(640, 430, 550);
          await sleep(400);
        }
      }

      // Smooth scroll to #downloads or deep showcase
      const info = await page.getScrollInfo();
      const clickedDownloads = await page.humanClickSelector([
        'a[href*="#downloads"]',
        'text:Downloads',
        'text:Download',
      ], { postClickWaitMs: 700 });

      if (!clickedDownloads) {
        await page.humanSlowScrollTo(Math.min(info.maxScrollY, 1600), 2500);
      } else {
        await sleep(900);
      }

      await page.smoothCruise([
        [440, 360, 700, 350],
        [820, 380, 700, 350],
      ]);
      await page.humanSlowScrollTo(Math.min(info.maxScrollY, info.maxScrollY * 0.85), 2200);
      await sleep(500);
      await page.humanSlowScrollTo(0, 2000);
      await sleep(400);
    },
  },
  {
    slug: 'flashmind',
    url: 'https://flashmind.kodotiq.com',
    run: async (page) => {
      // Smooth cursor sweep across hero & feature highlights
      await page.smoothCruise([
        [420, 260, 750, 350],
        [840, 310, 750, 350],
        [620, 440, 680, 350],
      ]);

      const info = await page.getScrollInfo();
      const step1 = Math.round(info.maxScrollY * 0.28);
      const step2 = Math.round(info.maxScrollY * 0.58);
      const step3 = Math.round(info.maxScrollY * 0.88);

      await page.humanSlowScrollTo(step1, 2400);
      await page.smoothCruise([
        [380, 340, 700, 320],
        [860, 360, 700, 320],
      ]);

      await page.humanSlowScrollTo(step2, 2400);
      await page.smoothCruise([
        [460, 380, 680, 320],
        [820, 340, 680, 320],
      ]);

      await page.humanSlowScrollTo(step3, 2400);
      await page.smoothMoveTo(640, 360, 700);
      await sleep(500);

      await page.humanSlowScrollTo(0, 2600);
      await page.smoothMoveTo(640, 280, 650);
      await sleep(500);
    },
  },
  {
    slug: 'magic',
    url: 'https://magic.kodotiq.com',
    run: async (page) => {
      await page.smoothCruise([
        [480, 280, 700, 350],
        [780, 330, 650, 300],
      ]);

      // Click /apps or Search trigger
      const wentApps = await page.humanClickSelector([
        'a[href*="/apps"]',
        'text:Apps',
        'text:Explore Apps',
        'text:Search',
      ], { postClickWaitMs: 900 });

      if (!wentApps) {
        await page.navigate('https://magic.kodotiq.com/apps');
      }
      await page.waitHydrated(7000);

      // Browse verified app cards
      const infoApps = await page.getScrollInfo();
      await page.smoothCruise([
        [360, 360, 680, 280],
        [760, 360, 680, 280],
      ]);
      await page.humanSlowScrollTo(Math.min(infoApps.maxScrollY, 900), 2200);
      await page.smoothMoveTo(560, 380, 650);
      await sleep(450);

      // Click /tools and smooth scroll AI tools directory
      const wentTools = await page.humanClickSelector([
        'a[href*="/tools"]',
        'text:Tools',
        'text:AI Tools',
      ], { postClickWaitMs: 900 });

      if (!wentTools) {
        await page.navigate('https://magic.kodotiq.com/tools');
      }
      await page.waitHydrated(7000);

      const infoTools = await page.getScrollInfo();
      await page.smoothCruise([
        [420, 340, 680, 280],
        [820, 380, 680, 280],
      ]);
      await page.humanSlowScrollTo(Math.min(infoTools.maxScrollY, 1050), 2400);
      await page.smoothMoveTo(620, 340, 650);
      await sleep(500);
      await page.humanSlowScrollTo(0, 1600);
      await sleep(400);
    },
  },
  {
    slug: 'kodotiq',
    url: 'https://kodotiq.com',
    run: async (page) => {
      await page.smoothCruise([
        [480, 280, 750, 350],
        [820, 340, 700, 300],
      ]);

      // Smooth scroll studio sections
      const info1 = await page.getScrollInfo();
      await page.humanSlowScrollTo(Math.min(info1.maxScrollY, 950), 2300);
      await page.smoothCruise([
        [400, 360, 680, 280],
        [840, 360, 680, 280],
      ]);
      await page.humanSlowScrollTo(Math.min(info1.maxScrollY, 1950), 2300);
      await sleep(450);

      // Click /projects or services tabs
      const clickedProjects = await page.humanClickSelector([
        'a[href*="/projects"]',
        'a[href*="#projects"]',
        'text:Projects',
        'text:Work',
        'text:Services',
      ], { postClickWaitMs: 900 });

      if (clickedProjects) {
        await page.waitHydrated(6000);
      }

      const info2 = await page.getScrollInfo();
      await page.smoothCruise([
        [420, 350, 680, 300],
        [820, 380, 680, 300],
      ]);
      await page.humanSlowScrollTo(Math.min(info2.maxScrollY, 1100), 2200);
      await sleep(500);
      await page.humanSlowScrollTo(0, 1800);
      await sleep(450);
    },
  },
  {
    slug: 'eisenhower-matrix',
    url: 'https://matrix.kodotiq.com',
    beforeRecord: async (page) => {
      // If redirected to /login, create an ephemeral demo account so the recording showcases the live 4-quadrant workspace
      const onLogin = await page.evalValue(`location.pathname.includes('login') || !!document.querySelector('input[type="password"]')`);
      if (!onLogin) return;

      const wentRegister = await page.humanClickSelector([
        'text:Create an account',
        'text:Sign up',
        'text:Register',
        'a[href*="register"]',
        'a[href*="signup"]',
      ], { moveDurationMs: 250, postClickWaitMs: 600 });

      if (!wentRegister) return;
      await page.waitHydrated(4000);

      const stamp = Date.now();
      const email = `portfolio.demo.${stamp}@kodotiq.test`;
      await page.humanTypeText(['input[name*="name" i]', 'input[placeholder*="name" i]', 'input[type="text"]'], 'Souala Demo', 15);
      await page.humanTypeText(['input[type="email"]', 'input[name*="email" i]'], email, 15);
      await page.humanTypeText(['input[type="password"]', 'input[name*="password" i]'], 'DemoMatrix!2026', 15);

      // Handle optional confirm password field
      await page.evalValue(`(() => {
        const pws = document.querySelectorAll('input[type="password"]');
        if (pws.length > 1) {
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          setter.call(pws[1], 'DemoMatrix!2026');
          pws[1].dispatchEvent(new Event('input', { bubbles: true }));
          pws[1].dispatchEvent(new Event('change', { bubbles: true }));
        }
      })()`);

      await page.humanClickSelector([
        'button[type="submit"]',
        'text:Create account',
        'text:Sign up',
        'text:Register',
      ], { moveDurationMs: 250, postClickWaitMs: 1800 });
      await page.waitHydrated(6000);
    },
    run: async (page) => {
      // Smoothly sweep across the 4 quadrants
      await page.smoothCruise([
        [340, 250, 700, 350],
        [920, 250, 720, 350],
        [920, 520, 700, 350],
        [340, 520, 720, 350],
      ]);

      // Interact with Add Task / quadrant controls
      const clickedAdd = await page.humanClickSelector([
        'text:Add Task',
        'text:New Task',
        'text:Add',
        'button[aria-label*="add" i]',
        'input[placeholder*="task" i]',
        'input[placeholder*="title" i]',
      ], { postClickWaitMs: 650 });

      if (clickedAdd) {
        await page.humanTypeText(
          ['input[placeholder*="task" i]', 'input[placeholder*="title" i]', 'input[type="text"]', 'textarea'],
          'Finalize Q2 architecture review',
          48
        );
        await sleep(500);
        await page.humanClickSelector([
          'button[type="submit"]',
          'text:Save',
          'text:Create',
          'text:Add Task',
        ], { postClickWaitMs: 900 });
      }

      // Try a second interactive control (filter / tab / view toggle / second task)
      await page.humanClickSelector([
        'text:Schedule',
        'text:Delegate',
        'text:Do First',
        'text:Completed',
        'text:All',
        'button[role="tab"]',
      ], { postClickWaitMs: 800 });

      await page.smoothCruise([
        [420, 310, 700, 350],
        [860, 340, 700, 350],
        [640, 480, 700, 350],
      ]);

      const info = await page.getScrollInfo();
      if (info.maxScrollY > 40) {
        await page.humanSlowScrollTo(Math.min(info.maxScrollY, 650), 2000);
        await sleep(450);
        await page.humanSlowScrollTo(0, 1800);
      } else {
        await page.smoothMoveTo(640, 320, 750);
        await sleep(600);
      }
    },
  },
  {
    slug: 'gcm-clinic',
    url: 'https://gcm.kodotiq.com',
    run: async (page) => {
      await page.smoothCruise([
        [460, 270, 750, 380],
        [820, 320, 720, 350],
      ]);

      // Explore interactive tabs / navigation controls in clinical portal
      const navTargets = [
        ['text:Features', 'text:Services', 'text:Modules'],
        ['text:Appointments', 'text:Patients', 'text:Dashboard', 'text:Demo'],
        ['text:Pricing', 'text:About', 'text:Contact'],
      ];

      for (const group of navTargets) {
        const ok = await page.humanClickSelector(group, {
          moveDurationMs: 650,
          postClickWaitMs: 850,
        });
        if (ok) {
          await page.smoothMoveTo(640, 380, 600);
          await sleep(350);
        }
      }

      const info = await page.getScrollInfo();
      if (info.maxScrollY > 100) {
        await page.humanSlowScrollTo(Math.round(info.maxScrollY * 0.35), 2200);
        await page.smoothCruise([
          [400, 350, 680, 300],
          [840, 360, 680, 300],
        ]);
        await page.humanSlowScrollTo(Math.round(info.maxScrollY * 0.72), 2200);
        await page.smoothMoveTo(580, 380, 680);
        await sleep(450);
        await page.humanSlowScrollTo(0, 2200);
      } else {
        await page.smoothCruise([
          [340, 420, 780, 420],
          [640, 340, 780, 420],
          [940, 420, 780, 420],
          [640, 280, 780, 450],
        ]);
      }
      await sleep(500);
    },
  },
];

// ---------------------------------------------------------------------------
// Chrome Process Lifecycle + Verification
// ---------------------------------------------------------------------------
async function launchChrome(userDataDir) {
  const args = [
    '--headless=new',
    `--window-size=${VIEWPORT.width},${VIEWPORT.height}`,
    '--hide-scrollbars',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    `--remote-debugging-port=${DEBUG_PORT}`,
    `--user-data-dir=${userDataDir}`,
    '--autoplay-policy=no-user-gesture-required',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
    'about:blank',
  ];

  const proc = spawn(CHROME_PATH, args, {
    stdio: 'ignore',
    windowsHide: true,
  });

  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`, {
        signal: AbortSignal.timeout(1500),
      });
      if (res.ok) {
        const targets = await res.json();
        const pageTarget = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (pageTarget) {
          return { proc, wsUrl: pageTarget.webSocketDebuggerUrl };
        }
      }
    } catch (_) {}
    await sleep(250);
  }

  try {
    proc.kill();
  } catch (_) {}
  throw new Error('Timed out waiting for headless Chrome CDP endpoint');
}

function killChrome(proc) {
  if (!proc) return;
  try {
    proc.kill('SIGTERM');
  } catch (_) {}
  if (process.platform === 'win32' && proc.pid) {
    try {
      execFileSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' });
    } catch (_) {}
  }
}

async function checkHttpStatus(url) {
  const res = await fetch(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(12000),
  });
  return { status: res.status, finalUrl: res.url, ok: res.status >= 200 && res.status < 400 };
}

function probeVideo(mp4Path) {
  const out = execFileSync(
    'ffprobe',
    [
      '-v', 'error',
      '-select_streams', 'v:0',
      '-show_entries', 'stream=width,height,r_frame_rate,codec_name:format=duration,size',
      '-of', 'json',
      mp4Path,
    ],
    { encoding: 'utf8' }
  );
  const parsed = JSON.parse(out);
  const stream = parsed.streams && parsed.streams[0] ? parsed.streams[0] : {};
  const format = parsed.format || {};
  return {
    width: stream.width,
    height: stream.height,
    codec: stream.codec_name,
    fps: stream.r_frame_rate,
    duration: Number(format.duration || 0),
    sizeBytes: Number(format.size || fs.statSync(mp4Path).size),
  };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const requestedSlugs = process.argv.slice(2).map((s) => s.trim().toLowerCase()).filter(Boolean);
  const toRun =
    requestedSlugs.length > 0
      ? SCENARIOS.filter((s) => requestedSlugs.includes(s.slug))
      : SCENARIOS;

  if (toRun.length === 0) {
    console.error('No matching scenarios for:', requestedSlugs.join(', '));
    process.exit(1);
  }

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-chrome-profile-'));
  let chromeProc = null;
  let cdp = null;
  const results = [];

  try {
    console.log(`Launching headless Chrome on port ${DEBUG_PORT}...`);
    const launched = await launchChrome(userDataDir);
    chromeProc = launched.proc;

    cdp = new CDPClient(launched.wsUrl);
    await cdp.connect();

    // Core CDP setup
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: VIEWPORT.width,
      height: VIEWPORT.height,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
      source: CURSOR_OVERLAY_SCRIPT,
    });

    const controller = new PageController(cdp);

    for (const scenario of toRun) {
      console.log(`\n[${scenario.slug}] Checking ${scenario.url}...`);
      let http;
      try {
        http = await checkHttpStatus(scenario.url);
      } catch (err) {
        console.error(`[${scenario.slug}] HTTP check failed: ${err.message}`);
        results.push({ slug: scenario.slug, status: 'HTTP_ERROR', error: err.message });
        continue;
      }

      if (!http.ok) {
        console.error(`[${scenario.slug}] Bad HTTP status ${http.status} (${http.finalUrl})`);
        results.push({ slug: scenario.slug, status: `HTTP_${http.status}`, error: http.finalUrl });
        continue;
      }

      console.log(`[${scenario.slug}] HTTP ${http.status} (${http.finalUrl}) -> Navigating & waiting for hydration...`);
      const tempFramesDir = fs.mkdtempSync(path.join(os.tmpdir(), `e2e-frames-${scenario.slug}-`));
      const outMp4 = path.join(OUT_DIR, `${scenario.slug}.mp4`);
      const outPoster = path.join(OUT_DIR, `${scenario.slug}-poster.webp`);

      try {
        await controller.navigate(scenario.url);
        await controller.waitHydrated(8000);
        if (typeof scenario.beforeRecord === 'function') {
          try {
            await scenario.beforeRecord(controller);
          } catch (preErr) {
            console.warn(`[${scenario.slug}] beforeRecord warning: ${preErr.message}`);
          }
        }
        await controller.resetCursor(640, 360);
        await sleep(250);

        const recorder = new ScreencastRecorder(cdp, tempFramesDir);
        console.log(`[${scenario.slug}] Recording live E2E session...`);
        await recorder.start();

        const t0 = Date.now();
        try {
          await scenario.run(controller);
        } catch (runErr) {
          console.warn(`[${scenario.slug}] Scenario interaction warning: ${runErr.message}`);
        }
        const elapsedSec = ((Date.now() - t0) / 1000).toFixed(1);

        const frames = await recorder.stop();
        console.log(`[${scenario.slug}] Captured ${frames.length} frames in ${elapsedSec}s. Encoding...`);

        recorder.encode(outMp4, outPoster);

        const probe = probeVideo(outMp4);
        const posterBytes = fs.statSync(outPoster).size;

        console.log(
          `[${scenario.slug}] OK -> ${probe.width}x${probe.height} ${probe.codec} ` +
          `${probe.duration.toFixed(1)}s | mp4 ${(probe.sizeBytes / 1024).toFixed(0)} KB | ` +
          `poster ${(posterBytes / 1024).toFixed(1)} KB`
        );

        results.push({
          slug: scenario.slug,
          status: 'OK',
          frames: frames.length,
          width: probe.width,
          height: probe.height,
          duration: Number(probe.duration.toFixed(2)),
          mp4KB: Number((probe.sizeBytes / 1024).toFixed(1)),
          posterKB: Number((posterBytes / 1024).toFixed(1)),
        });
      } catch (err) {
        console.error(`[${scenario.slug}] Recording/encoding failed:`, err.message);
        results.push({ slug: scenario.slug, status: 'FAILED', error: err.message });
      } finally {
        try {
          fs.rmSync(tempFramesDir, { recursive: true, force: true });
        } catch (_) {}
      }
    }
  } finally {
    if (cdp) cdp.close();
    killChrome(chromeProc);
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch (_) {}
  }

  console.log('\n=== RECORDING SUMMARY ===');
  console.table(results);

  const failed = results.filter(
    (r) => r.status !== 'OK' || r.mp4KB < 250 || r.posterKB < 15 || r.mp4KB > 3072
  );
  if (failed.length > 0) {
    console.warn('\nWarnings / threshold misses:', failed);
  }
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
