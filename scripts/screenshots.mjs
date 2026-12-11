#!/usr/bin/env node
/**
 * Takes the screenshots for the landing page and the blog from the running dev server,
 * so the pictures always show the current app.
 *
 *   npm run dev            # in another terminal (port 1420)
 *   node scripts/screenshots.mjs [http://localhost:1420]
 *
 * Needs Google Chrome. Writes public/screenshots/*.webp.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BASE = (process.argv[2] || 'http://localhost:1420').replace(/\/$/, '');
const OUT = path.resolve('public/screenshots');
const CHROME =
  process.env.CHROME_PATH ||
  (process.platform === 'darwin'
    ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    : 'google-chrome');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function launch(port) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'strukto-shots-'));
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
  let ws;
  for (let i = 0; i < 50 && !ws; i++) {
    await sleep(200);
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const url = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl;
      if (url) ws = new WebSocket(url);
    } catch {
      // not up yet
    }
  }
  if (!ws) throw new Error('Chrome did not start');
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) {
      pending.get(d.id)(d.result);
      pending.delete(d.id);
    }
  });
  const send = (method, params = {}) =>
    new Promise((r) => {
      const i = ++id;
      pending.set(i, r);
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  const ev = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }))?.result?.value;
  return {
    send,
    ev,
    close: () => {
      ws.close();
      proc.kill();
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

const SHOTS = [
  { file: 'editor-de.webp', width: 1440, height: 860, lang: 'de', theme: 'light', example: 'bubblesort', operators: true },
  { file: 'editor-dark-de.webp', width: 1440, height: 860, lang: 'de', theme: 'dark', example: 'notenschnitt' },
  { file: 'editor-en.webp', width: 1440, height: 860, lang: 'en', theme: 'light', example: 'average', operators: true },
  { file: 'mobile-de.webp', width: 390, height: 780, lang: 'de', theme: 'light', example: 'notenschnitt', mobile: true },
];

const browser = await launch(9420);
fs.mkdirSync(OUT, { recursive: true });
try {
  for (const shot of SHOTS) {
    await browser.send('Emulation.setDeviceMetricsOverride', { width: shot.width, height: shot.height, deviceScaleFactor: 2, mobile: !!shot.mobile });
    await browser.send('Page.navigate', { url: `${BASE}/logo.svg` });
    await sleep(400);
    await browser.ev(`localStorage.clear();
      localStorage.setItem('hus-struktogrammer:settings', JSON.stringify({ language: '${shot.lang}', theme: '${shot.theme}', onboardingPending: false }));
      localStorage.setItem('strukto.movedNotice.dismissed', '1'); 1`);
    await browser.send('Page.navigate', { url: `${BASE}/app?example=${shot.example}` });
    await sleep(3000);
    if (shot.operators) await browser.ev(`document.querySelector('[data-tool=operators]')?.click(); 1`);
    if (shot.python) {
      await browser.ev(`document.querySelector('[data-tool=python]')?.click(); 1`);
      await sleep(300);
      await browser.ev(`[...document.querySelectorAll('[role=menuitem],button')].find(e => /In Python umwandeln|Convert to Python/.test(e.innerText))?.click(); 1`);
    }
    await sleep(1200);
    const { data } = await browser.send('Page.captureScreenshot', { format: 'webp', quality: 82 });
    fs.writeFileSync(path.join(OUT, shot.file), Buffer.from(data, 'base64'));
    console.log(`screenshots: ${shot.file}`);
  }
} finally {
  browser.close();
}
