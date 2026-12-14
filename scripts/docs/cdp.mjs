// Hisobot vositalari: headless Chrome + DevTools Protocol (CDP).
// Tashqi paket kerak emas — Node 22+ ichidagi fetch va WebSocket ishlatiladi.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

export const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Headless Chrome ochadi va bitta sahifa (tab) bilan ishlash uchun obyekt qaytaradi */
export async function launch({ port = 9340, width = 1440, height = 900 } = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'sportklub-chrome-'));
  const chrome = spawn(
    CHROME,
    ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', `--window-size=${width},${height}`, '--lang=uz'],
    { stdio: 'ignore' },
  );
  for (let i = 0; i < 40; i++) {
    try {
      await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
      break;
    } catch {
      await sleep(250);
    }
  }
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m);
      pending.delete(m.id);
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve) => {
      const i = ++id;
      pending.set(i, resolve);
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  await send('Page.enable');
  await send('Runtime.enable');

  return {
    send,
    async eval(expr) {
      return (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
    },
    async viewport(w, h) {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    },
    async go(url, wait = 1500) {
      await send('Page.navigate', { url });
      await sleep(wait);
    },
    /** Element (yoki butun sahifa) skrinshoti; scale=2 — bosma uchun aniqroq */
    async shot(file, { selector, scale = 2 } = {}) {
      const box = await this.eval(
        `(() => { const el = ${selector ? `document.querySelector(${JSON.stringify(selector)})` : 'document.documentElement'};
          const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, width: Math.ceil(r.width), height: Math.ceil(${selector ? 'r.height' : 'el.scrollHeight'}) }; })()`,
      );
      const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { ...box, scale } });
      if (!r.result) throw new Error(`skrinshot: ${JSON.stringify(r.error)} box=${JSON.stringify(box)}`);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, Buffer.from(r.result.data, 'base64'));
      console.log('rasm:', file.split(/[\\/]/).slice(-2).join('/'));
    },
    async pdf(file, opts) {
      const r = await send('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, ...opts });
      const buf = Buffer.from(r.result.data, 'base64');
      writeFileSync(file, buf);
      console.log('PDF:', file, Math.round(buf.length / 1024), 'KB');
    },
    async close() {
      ws.close();
      chrome.kill();
      await sleep(300);
      try {
        rmSync(profile, { recursive: true, force: true });
      } catch {
        /* Chrome hali faylni ushlab turgan bo'lishi mumkin */
      }
    },
  };
}
