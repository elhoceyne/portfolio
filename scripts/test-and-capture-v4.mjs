import { spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'

const OUT_DIR =
  process.argv[2] ||
  'C:\\Users\\PCCOS - PC\\.gemini\\antigravity\\brain\\fa029e61-8787-4fce-aec2-a7fc9f4ba78c\\scratch\\editions-v4'
fs.mkdirSync(OUT_DIR, { recursive: true })

const PORTS = [
  { port: 3001, style: 'washi-kanji' },
  { port: 3002, style: 'yoru-kanji' },
  { port: 3003, style: 'emerald-forest' },
  { port: 3004, style: 'solenne-glacier' },
  { port: 3005, style: 'swiss-vermilion' },
  { port: 3006, style: 'terracotta-atelier' },
]

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function getJson(port, p) {
  return new Promise((resolve, reject) => {
    http
      .get({ host: '127.0.0.1', port, path: p }, (res) => {
        let data = ''
        res.on('data', (c) => (data += c))
        res.on('end', () => {
          try {
            resolve(JSON.parse(data))
          } catch (e) {
            reject(e)
          }
        })
      })
      .on('error', reject)
  })
}

async function main() {
  const dbgPort = 9494
  const userDataDir = path.join(os.tmpdir(), `editions_v4_audit_${Date.now()}`)
  const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
    '--headless=new',
    `--remote-debugging-port=${dbgPort}`,
    `--user-data-dir=${userDataDir}`,
    '--window-size=1440,900',
    '--no-first-run',
    '--disable-gpu',
  ])

  await sleep(1800)
  const report = {}

  try {
    const targets = await getJson(dbgPort, '/json')
    const page = targets.find((t) => t.type === 'page')
    const ws = new WebSocket(page.webSocketDebuggerUrl)
    await new Promise((r) => ws.addEventListener('open', r))

    let id = 1
    const consoleErrors = []
    const send = (method, params = {}) =>
      new Promise((resolve) => {
        const cid = id++
        const handler = (ev) => {
          const msg = JSON.parse(ev.data)
          if (msg.id === cid) {
            ws.removeEventListener('message', handler)
            resolve(msg.result)
          }
        }
        ws.addEventListener('message', handler)
        ws.send(JSON.stringify({ id: cid, method, params }))
      })

    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data)
      if (msg.method === 'Runtime.exceptionThrown') {
        consoleErrors.push(msg.params?.exceptionDetails?.text || 'Runtime exception')
      }
    })

    await send('Page.enable')
    await send('Runtime.enable')

    for (const item of PORTS) {
      consoleErrors.length = 0
      const url = `http://127.0.0.1:${item.port}/`
      await send('Emulation.setDeviceMetricsOverride', {
        width: 1440,
        height: 900,
        deviceScaleFactor: 1,
        mobile: false,
      })
      await send('Page.navigate', { url })
      await sleep(2200)

      // 1. Hero capture
      const heroShot = await send('Page.captureScreenshot', { format: 'png' })
      fs.writeFileSync(path.join(OUT_DIR, `${item.port}-1-hero.png`), Buffer.from(heroShot.data, 'base64'))

      // 2. Scroll to #work interactive stage capture
      await send('Runtime.evaluate', {
        expression: `(() => {
          const w = document.getElementById('work');
          if (w) w.scrollIntoView({ behavior: 'instant', block: 'start' });
          else window.scrollTo(0, 680);
        })()`,
      })
      await sleep(1200)
      const workShot = await send('Page.captureScreenshot', { format: 'png' })
      fs.writeFileSync(path.join(OUT_DIR, `${item.port}-2-motion-work.png`), Buffer.from(workShot.data, 'base64'))

      // 3. Scroll to #benchmarks client-friendly speed race capture
      await send('Runtime.evaluate', {
        expression: `(() => {
          const b = document.getElementById('benchmarks') || Array.from(document.querySelectorAll('h2')).find(h => /blink|speed|faster/i.test(h.innerText));
          if (b) b.scrollIntoView({ behavior: 'instant', block: 'start' });
          else window.scrollTo(0, Math.round(document.documentElement.scrollHeight * 0.52));
        })()`,
      })
      await sleep(1300)
      const benchShot = await send('Page.captureScreenshot', { format: 'png' })
      fs.writeFileSync(path.join(OUT_DIR, `${item.port}-3-benchmarks.png`), Buffer.from(benchShot.data, 'base64'))

      // Full DOM + video geometry & playback audit
      const desktopAudit = await send('Runtime.evaluate', {
        returnByValue: true,
        expression: `(() => {
          const rootEl = document.querySelector('main > div > div') || document.body;
          const rootBg = getComputedStyle(rootEl).backgroundColor;
          const words = (document.body.innerText || '').trim().split(/\\s+/).filter(Boolean).length;
          const desktopOverflow = document.documentElement.scrollWidth > window.innerWidth + 1;
          const videos = Array.from(document.querySelectorAll('video')).map(v => {
            const r = v.getBoundingClientRect();
            return {
              src: v.getAttribute('src'),
              videoW: v.videoWidth,
              videoH: v.videoHeight,
              readyState: v.readyState,
              ratioDiff: r.height > 0 ? Number(Math.abs((r.width / r.height) - (16/9)).toFixed(3)) : 0
            };
          });
          const imgs = Array.from(document.querySelectorAll('img')).map(i => ({ alt: i.alt, w: i.naturalWidth, h: i.naturalHeight }));
          const hasSpeedRace = /human blink|speed race|faster than/i.test(document.body.innerText);
          const tinyTargets = Array.from(document.querySelectorAll('a, button')).filter(el => {
            const r = el.getBoundingClientRect();
            const txt = (el.innerText || '').trim();
            if (txt === 'Skip to main content') return false;
            return r.width > 0 && r.height > 0 && (r.width < 28 || r.height < 28);
          }).map(el => ({ text: (el.innerText || el.getAttribute('aria-label') || '').slice(0,30), w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height) }));
          const labelMismatches = Array.from(document.querySelectorAll('button, a')).filter(el => {
            const aria = (el.getAttribute('aria-label') || '').trim().toLowerCase();
            const vis = (el.innerText || '').trim().toLowerCase();
            return aria && vis && !aria.includes(vis);
          }).map(el => ({ vis: el.innerText.trim().slice(0,30), aria: el.getAttribute('aria-label') }));
          return { rootBg, words, desktopOverflow, videos, loadedImgs: imgs.filter(x => x.w > 0).length, totalImgs: imgs.length, hasSpeedRace, tinyTargets, labelMismatches };
        })()`,
      })

      // 4. Mobile capture
      await send('Emulation.setDeviceMetricsOverride', {
        width: 390,
        height: 844,
        deviceScaleFactor: 1,
        mobile: true,
      })
      await send('Runtime.evaluate', { expression: 'window.scrollTo(0, 0)' })
      await sleep(1000)
      const mobileOverflowRes = await send('Runtime.evaluate', {
        returnByValue: true,
        expression: `({ mobileOverflow: document.documentElement.scrollWidth > window.innerWidth + 1, scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth })`,
      })
      const mobileShot = await send('Page.captureScreenshot', { format: 'png' })
      fs.writeFileSync(path.join(OUT_DIR, `${item.port}-4-mobile.png`), Buffer.from(mobileShot.data, 'base64'))

      report[String(item.port)] = {
        port: item.port,
        style: item.style,
        runtimeErrors: [...consoleErrors],
        ...desktopAudit.result.value,
        ...mobileOverflowRes.result.value,
      }
      console.log(
        `Audited :${item.port} (${item.style}) -> bg=${report[String(item.port)].rootBg} speedRace=${report[String(item.port)].hasSpeedRace} dOverflow=${report[String(item.port)].desktopOverflow} mOverflow=${report[String(item.port)].mobileOverflow} tinyTargets=${report[String(item.port)].tinyTargets.length} errors=${consoleErrors.length}`,
      )
    }

    fs.writeFileSync(path.join(OUT_DIR, 'v4-audit.json'), JSON.stringify(report, null, 2))
    ws.close()
  } finally {
    chrome.kill()
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true })
    } catch {}
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
