import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUT_ROOT = path.resolve('frontend/public/captures');
const WIDTH = 1920;
const HEIGHT = 1080;

const SITES = [
  {
    slug: 'opendesk',
    url: 'https://opendeskdz.com',
    steps: [
      { file: 'step-1.webp', scrollY: 0, waitMs: 2500 },
      { file: 'step-2.webp', scrollY: 920, waitMs: 1000 },
      { file: 'step-3.webp', scrollY: 1850, waitMs: 1000 },
    ],
  },
  {
    slug: 'servos',
    url: 'https://servos.kodotiq.com',
    steps: [
      { file: 'step-1.webp', scrollY: 0, waitMs: 2200 },
      { file: 'step-2.webp', scrollY: 920, waitMs: 900 },
      { file: 'step-3.webp', scrollY: 1880, waitMs: 900 },
    ],
  },
  {
    slug: 'autohub',
    url: 'https://autohub.kodotiq.com',
    steps: [
      { file: 'step-1.webp', scrollY: 0, waitMs: 2500 },
      { file: 'step-2.webp', scrollY: 920, waitMs: 900 },
      { file: 'step-3.webp', scrollY: 1850, waitMs: 900 },
    ],
  },
  {
    slug: 'niro',
    url: 'https://niro.kodotiq.com',
    steps: [
      { file: 'step-1.webp', scrollY: 0, waitMs: 2200 },
      { file: 'step-2.webp', scrollY: 920, waitMs: 900 },
      { file: 'step-3.webp', scrollY: 1850, waitMs: 900 },
    ],
  },
  {
    slug: 'gemgym',
    url: 'https://gemgym.kodotiq.com',
    steps: [
      { file: 'step-1.webp', scrollY: 0, waitMs: 2200 },
      { file: 'step-2.webp', scrollY: 920, waitMs: 900 },
      { file: 'step-3.webp', scrollY: 1850, waitMs: 900 },
    ],
  },
  {
    slug: 'flashmind',
    url: 'https://flashmind.kodotiq.com',
    steps: [
      { file: 'step-1.webp', scrollY: 0, waitMs: 2200 },
      { file: 'step-2.webp', scrollY: 880, waitMs: 900 },
      { file: 'step-3.webp', scrollY: 1750, waitMs: 900 },
    ],
  },
  {
    slug: 'magic',
    url: 'https://magic.kodotiq.com',
    steps: [
      { file: 'step-1.webp', url: 'https://magic.kodotiq.com', scrollY: 0, waitMs: 2200 },
      { file: 'step-2.webp', url: 'https://magic.kodotiq.com/apps', scrollY: 0, waitMs: 1800 },
      { file: 'step-3.webp', url: 'https://magic.kodotiq.com/tools', scrollY: 0, waitMs: 1800 },
    ],
  },
  {
    slug: 'kodotiq',
    url: 'https://kodotiq.com',
    steps: [
      { file: 'step-1.webp', scrollY: 0, waitMs: 2200 },
      { file: 'step-2.webp', scrollY: 960, waitMs: 900 },
      { file: 'step-3.webp', scrollY: 1920, waitMs: 900 },
    ],
  },
  {
    slug: 'gcm',
    url: 'https://gcm.kodotiq.com',
    steps: [
      { file: 'step-1.webp', scrollY: 0, waitMs: 2200 },
      { file: 'step-2.webp', scrollY: 700, waitMs: 800 },
    ],
  },
  {
    slug: 'qff26',
    url: 'https://qff-26.kodotiq.com',
    steps: [
      { file: 'step-1.webp', scrollY: 0, waitMs: 2200 },
      { file: 'step-2.webp', scrollY: 920, waitMs: 900 },
    ],
  },
  {
    slug: 'qtc',
    url: 'https://quantum-tech-club.tech',
    steps: [
      { file: 'step-1.webp', scrollY: 0, waitMs: 2200 },
      { file: 'step-2.webp', scrollY: 920, waitMs: 900 },
    ],
  },
  {
    slug: 'matrix',
    url: 'https://matrix.kodotiq.com',
    steps: [
      { file: 'step-1.webp', scrollY: 0, waitMs: 2200 },
    ],
  },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CDPClient {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
}

async function launchChrome(userDataDir, port) {
  const proc = spawn(
    CHROME_PATH,
    [
      '--headless=new',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      `--window-size=${WIDTH},${HEIGHT}`,
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await res.json();
      const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return { proc, wsUrl: page.webSocketDebuggerUrl };
    } catch {
      // wait for Chrome CDP
    }
    await sleep(250);
  }
  proc.kill();
  throw new Error('Failed to start headless Chrome CDP');
}

async function main() {
  const port = 9333;
  const userDataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'portfolio-capture-'));
  const { proc, wsUrl } = await launchChrome(userDataDir, port);

  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  const cdp = new CDPClient(ws);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: WIDTH,
    height: HEIGHT,
    deviceScaleFactor: 1,
    mobile: false,
  });

  try {
    for (const site of SITES) {
      const dir = path.join(OUT_ROOT, site.slug);
      await fs.mkdir(dir, { recursive: true });
      let currentUrl = null;

      for (const step of site.steps) {
        const targetUrl = step.url || site.url;
        if (targetUrl !== currentUrl) {
          console.log(`Navigating ${site.slug} -> ${targetUrl}`);
          await cdp.send('Page.navigate', { url: targetUrl });
          currentUrl = targetUrl;
          await sleep(step.waitMs || 2200);
        }

        await cdp.send('Runtime.evaluate', {
          expression: `window.scrollTo({ top: ${step.scrollY || 0}, behavior: 'instant' });`,
        });
        await sleep(650);

        const shot = await cdp.send('Page.captureScreenshot', {
          format: 'webp',
          quality: 84,
          clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT, scale: 1 },
        });
        const outFile = path.join(dir, step.file);
        await fs.writeFile(outFile, Buffer.from(shot.data, 'base64'));
        const stat = await fs.stat(outFile);
        console.log(`  Captured ${site.slug}/${step.file} (${Math.round(stat.size / 1024)} KB)`);
      }
    }
  } finally {
    ws.close();
    proc.kill();
    await fs.rm(userDataDir, { recursive: true, force: true }).catch(() => {});
  }
  console.log('\nAll 16:9 captures completed!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
