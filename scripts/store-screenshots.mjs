// Phone screenshots for the Google Play listing, from the built app (dist/), in Dutch and English:
// 1080x1920 (9:16), the size Play asks for. Output: docs/store/screenshots/<lang>/<n>-<name>.png.
//   bun run build && node scripts/store-screenshots.mjs
// On the shared agent host run it memory-capped (AGENTS.md): systemd-run --user --scope -p MemoryMax=1500M ...
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright';

const DIST = new URL('../dist/', import.meta.url).pathname;
const OUT = new URL('../docs/store/screenshots/', import.meta.url).pathname;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff' };

const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  const file = join(DIST, path.endsWith('/') ? `${path}index.html` : path);
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end('not found');
  }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const origin = `http://127.0.0.1:${server.address().port}`;

const LABELS = {
  nl: { exercises: 'Oefeningen', tapHint: 'Tik op een oefening voor volledig scherm', myLife: 'Mijn Leven' },
  en: { exercises: 'Exercises', tapHint: 'Tap any exercise for full-screen demo', myLife: 'My Life' },
};

const browser = await chromium.launch({ args: ['--js-flags=--max-old-space-size=512'] });
try {
  for (const lang of ['nl', 'en']) {
    const L = LABELS[lang];
    const dir = join(OUT, lang);
    await mkdir(dir, { recursive: true });
    // 360x640 CSS px at 3x = 1080x1920; a phone with touch, so the app is full screen
    const context = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3,
      isMobile: true, hasTouch: true, locale: lang === 'nl' ? 'nl-NL' : 'en-US' });
    // the language, the dark theme, and no first-visit tip banner over the plan
    await context.addInitScript((l) => {
      localStorage.setItem('cc_lang', l);
      localStorage.setItem('cc_theme', 'dark');
      localStorage.setItem('cc_figure_customized', '1');
    }, lang);
    const page = await context.newPage();
    const shot = async (name) => {
      await page.waitForTimeout(1200); // let images and the animator settle
      await page.screenshot({ path: join(dir, `${name}.png`) });
      console.log(`${lang}/${name}.png`);
    };

    await page.goto(origin, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /^go$/i }).first().waitFor({ timeout: 15000 });
    await shot('1-plan');

    await page.getByRole('button', { name: new RegExp(L.exercises, 'i') }).first().click();
    await page.getByRole('button', { name: L.tapHint, exact: true }).first().click();
    await page.getByRole('dialog').first().waitFor({ state: 'visible', timeout: 5000 });
    await shot('2-exercise');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    await page.goto(origin, { waitUntil: 'networkidle' });

    await page.getByRole('button', { name: /^go$/i }).first().click();
    await page.getByRole('dialog').first().waitFor({ state: 'visible', timeout: 5000 });
    await shot('3-workout');
    await page.goto(origin, { waitUntil: 'networkidle' });

    await page.getByRole('button', { name: L.myLife, exact: true }).click({ timeout: 5000 });
    await shot('4-my-life');
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
