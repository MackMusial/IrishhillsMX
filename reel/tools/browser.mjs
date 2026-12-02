/* Headless Chrome for rendering, via puppeteer-core and the Chrome (or Edge)
   already installed on this machine, so nothing large is downloaded.
   Set CHROME_PATH to use a different browser binary. */
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].filter(Boolean);

export function chromePath() {
  const p = CANDIDATES.find((c) => existsSync(c));
  if (!p) throw new Error('No Chrome/Edge found. Set CHROME_PATH to a Chromium-based browser.');
  return p;
}

export async function launch() {
  return puppeteer.launch({
    executablePath: chromePath(),
    headless: true,
    args: ['--hide-scrollbars', '--mute-audio', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
    protocolTimeout: 600000,
  });
}

/** Open the reel page for one format in render mode and wait until fonts and scenes are built. */
export async function openReel(browser, base, format) {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error(`[page ${format}]`, e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.error(`[console ${format}]`, m.text()); });
  await page.goto(`${base}/reel/index.html?format=${format}&render=1`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1' || document.documentElement.dataset.error, { timeout: 120000 });
  const err = await page.evaluate(() => document.documentElement.dataset.error);
  if (err) throw new Error(`reel failed to build (${format}):\n${err}`);
  return page;
}
