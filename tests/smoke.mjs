// Smoke test of the built web app (dist/), the same files that go into the APK and onto
// attago.pages.dev. A real headless Chromium on a phone (Pixel 7) and a desktop:
// the app loads, the three screens open, an exercise opens full screen, the workout starts.
// It fails on any script error and on any request outside the local server (no fonts, trackers
// or APIs from elsewhere: AGENTS.md, Privacy). Screenshots go to test-results/.
//
//   bun run build && bun run smoke
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { chromium, devices } from 'playwright';
import { fakePlay } from './fake-play.mjs';

const DIST = new URL('../dist/', import.meta.url).pathname;
const OUT = 'test-results';
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.txt': 'text/plain', '.json': 'application/json', '.webp': 'image/webp',
  '.mp4': 'video/mp4', '.webm': 'video/webm',
};

const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  const file = join(DIST, path.endsWith('/') ? `${path}index.html` : path);
  try {
    const body = await readFile(file);
    const contentType = TYPES[extname(file)] ?? 'application/octet-stream';
    const range = req.headers.range;
    if (range) {
      const m = /bytes=(\d+)-(\d*)/.exec(range);
      if (m) {
        const start = Number(m[1]);
        const end = m[2] ? Math.min(Number(m[2]), body.length - 1) : body.length - 1;
        res.writeHead(206, {
          'content-type': contentType,
          'accept-ranges': 'bytes',
          'content-range': `bytes ${start}-${end}/${body.length}`,
          'content-length': String(end - start + 1),
        });
        res.end(body.subarray(start, end + 1));
        return;
      }
    }
    res.writeHead(200, {
      'content-type': contentType,
      'accept-ranges': 'bytes',
      'content-length': String(body.length),
    });
    res.end(body);
  } catch {
    res.writeHead(404).end('not found');
  }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const origin = `http://127.0.0.1:${server.address().port}`;
await mkdir(OUT, { recursive: true });

// one browser at a time, with a capped JS heap (the agent host and CI runners are small)
const browser = await chromium.launch({ args: ['--js-flags=--max-old-space-size=512'] });
const failures = [];

async function run(name, contextOptions, { phone = false } = {}) {
  const context = await browser.newContext({ ...contextOptions, locale: 'en-US' });
  const problems = [];
  const watch = (page) => {
    page.on('pageerror', (e) => problems.push(`script error: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') problems.push(`console error: ${m.text()}`); });
    page.on('request', (r) => {
      const url = r.url();
      if (url.startsWith(origin) || url.startsWith('data:') || url.startsWith('blob:')) return;
      problems.push(`request outside the app: ${url}`);
    });
    page.on('requestfailed', (r) => {
      // the browser stops loading a clip when it leaves the screen; that is not an error
      if (r.resourceType() === 'media' && r.failure()?.errorText === 'net::ERR_ABORTED') return;
      problems.push(`failed request: ${r.url()}`);
    });
    page.on('response', (r) => { if (r.status() >= 400) problems.push(`HTTP ${r.status()}: ${r.url()}`); });
    return page;
  };
  let page = watch(await context.newPage());

  const step = async (label, fn) => {
    try {
      await fn();
      console.log(`  ok  ${name}: ${label}`);
    } catch (e) {
      problems.push(`${label}: ${e.message.split('\n')[0]}`);
      await page.screenshot({ path: `${OUT}/${name}-FAILED.png` }).catch(() => {});
    }
  };

  await step('the app loads', async () => {
    await page.goto(origin, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /^go$/i }).first().waitFor({ timeout: 15000 });
    await page.screenshot({ path: `${OUT}/${name}-1-plan.png` });
  });
  if (phone) {
    // a real phone shows the app itself, full screen: nothing wider than the screen, no mock phone
    // frame inside it, and every screen tab visible and not covered by another element
    await step('full screen, nothing wider than the phone', async () => {
      const { scrollWidth, innerWidth, frames } = await page.evaluate(() => ({
        // the root clips (overflow-hidden), so measure the header itself and the page
        scrollWidth: Math.max(
          document.documentElement.scrollWidth,
          ...[...document.querySelectorAll('header, header *')].map((el) => el.getBoundingClientRect().right),
        ),
        innerWidth: window.innerWidth,
        frames: [...document.querySelectorAll('[class*="rounded-[36px]"]')].map((el) => {
          const r = el.getBoundingClientRect();
          return { width: r.width, radius: getComputedStyle(el).borderRadius };
        }),
      }));
      if (scrollWidth > innerWidth) throw new Error(`page is ${scrollWidth}px wide on a ${innerWidth}px screen`);
      for (const f of frames) {
        if (f.width === 0) continue; // a screen that is not shown
        if (f.radius !== '0px' || f.width < innerWidth - 1) throw new Error(`a mock phone frame shows (${JSON.stringify(f)})`);
      }
    });
    await step('the screen tabs and hamburger menu are visible and on top', async () => {
      for (const tab of ['Workout', 'My Life']) {
        const box = await page.getByRole('button', { name: tab, exact: true }).boundingBox();
        if (!box) throw new Error(`tab "${tab}" is not shown`);
        const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.textContent ?? '', [box.x + box.width / 2, box.y + box.height / 2]);
        if (!hit.includes(tab)) throw new Error(`tab "${tab}" is covered by "${hit.slice(0, 40)}"`);
      }
      const menuBtn = page.getByRole('button', { name: 'Menu', exact: true });
      const menuBox = await menuBtn.boundingBox();
      if (!menuBox) throw new Error('hamburger "Menu" button is not shown');
      const vp = page.viewportSize();
      if (menuBox.x < 0 || menuBox.y < 0 || menuBox.x + menuBox.width > vp.width || menuBox.y + menuBox.height > vp.height) throw new Error('hamburger "Menu" button is off screen');
      const label = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('button')?.getAttribute('aria-label') ?? '', [menuBox.x + menuBox.width / 2, menuBox.y + menuBox.height / 2]);
      if (label !== 'Menu') throw new Error('hamburger "Menu" button is covered');
    });
    await step('screen tab "My Life"', async () => {
      await page.getByRole('button', { name: 'My Life', exact: true }).click({ timeout: 5000 });
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${OUT}/${name}-2-tab.png` });
    });
    await step('hamburger menu drawer opens and closes', async () => {
      await page.getByRole('button', { name: 'Menu', exact: true }).click({ timeout: 5000 });
      const drawer = page.getByRole('dialog').first();
      await drawer.waitFor({ state: 'visible', timeout: 5000 });
      await page.screenshot({ path: `${OUT}/${name}-3-tab.png` });
      await page.keyboard.press('Escape');
      await drawer.waitFor({ state: 'detached', timeout: 5000 });
    });
    await step('screen tab "Workout"', async () => {
      await page.getByRole('button', { name: 'Workout', exact: true }).click({ timeout: 5000 });
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${OUT}/${name}-4-tab.png` });
    });
  } else {
    for (const [i, tab] of ['My Life', 'Menu', 'Workout'].entries()) {
      await step(`screen tab "${tab}"`, async () => {
        const button = page.getByRole('button', { name: tab, exact: true });
        // on a wide desktop all three screens show side by side and the tabs are hidden
        if (await button.isVisible()) await button.click({ timeout: 5000 });
        await page.waitForTimeout(300);
        await page.screenshot({ path: `${OUT}/${name}-${i + 2}-tab.png` });
      });
    }
  }
  await step('exercises drawer opens and an exercise opens full screen', async () => {
    await page.getByRole('button', { name: /exercises/i }).first().click();
    const drawer = page.getByRole('dialog', { name: /exercises/i }).first();
    await drawer.waitFor({ state: 'visible', timeout: 5000 });
    await page.getByRole('button', { name: 'Tap any exercise for full-screen demo', exact: true }).first().click();
    const overlay = page.getByRole('dialog').first();
    await overlay.waitFor({ state: 'visible', timeout: 5000 });
    await page.screenshot({ path: `${OUT}/${name}-4-exercise.png` });
    await page.keyboard.press('Escape');
    await overlay.waitFor({ state: 'detached', timeout: 5000 });
  });
  await step('figure is the default display; clip and 3D work', async () => {
    await page.getByRole('button', { name: /exercises/i }).first().click();
    await page.getByRole('button', { name: 'Tap any exercise for full-screen demo', exact: true }).first().click();
    const overlay = page.getByRole('dialog').first();
    await overlay.getByTestId('schema-exercise-stage').waitFor({ timeout: 5000 });
    const modes = overlay.getByRole('group', { name: 'Display mode' });
    const labels = await modes.getByRole('button').allInnerTexts();
    if (labels.join() !== 'Figure,Clip,3D') throw new Error(`display modes: ${labels}`);
    await modes.getByRole('button', { name: 'Clip', exact: true }).click();
    await overlay.locator('[data-testid="video-clip-stage"][data-has-video="true"]').waitFor({ timeout: 5000 });
    await page.waitForFunction(
      () => [...document.querySelectorAll('[role="dialog"] video')].some((v) => v.currentTime > 0.2),
      null, { timeout: 10000 },
    );
    await page.screenshot({ path: `${OUT}/${name}-4-clip.png` });
    await modes.getByRole('button', { name: '3D', exact: true }).click();
    await overlay.locator('[data-visual-style="three3d"]').waitFor({ timeout: 10000 });
    await modes.getByRole('button', { name: 'Figure', exact: true }).click();
    await page.keyboard.press('Escape');
    await overlay.waitFor({ state: 'detached', timeout: 5000 });
  });
  await step('an exercise can be searched and opened', async () => {
    await page.getByRole('button', { name: /exercises/i }).first().click();
    const drawer = page.getByRole('dialog', { name: /exercises/i }).first();
    const field = drawer.getByRole('textbox', { name: 'Search exercise or muscle' });
    await field.fill('bench press');
    await drawer.getByText('Not found.').waitFor({ timeout: 5000 });
    await field.fill('goblet');
    await drawer.getByText('exercises found').waitFor({ timeout: 5000 });
    await page.screenshot({ path: `${OUT}/${name}-4-search.png` });
    await drawer.getByRole('button', { name: /^Kettlebell Goblet Squat/ }).click();
    const overlay = page.getByRole('dialog', { name: 'Kettlebell Goblet Squat', exact: true });
    await overlay.waitFor({ state: 'visible', timeout: 5000 });
    await page.keyboard.press('Escape');
    await overlay.waitFor({ state: 'detached', timeout: 5000 });
  });
  await step('My Life on a low screen (a phone on its side): tiles keep their size', async () => {
    const size = page.viewportSize();
    await page.setViewportSize({ width: 740, height: 360 });
    await page.getByRole('button', { name: 'My Life', exact: true }).first().click();
    const tile = page.getByRole('button', { name: /^Focus/ });
    await tile.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${OUT}/${name}-4-low.png` });
    const squeezed = await tile.evaluate((el) => el.scrollHeight - el.clientHeight);
    if (squeezed > 1) throw new Error(`the text sticks ${squeezed} px out of the tile`);
    await page.setViewportSize(size);
    const workout = page.getByRole('button', { name: 'Workout', exact: true });
    if (await workout.isVisible()) await workout.click();
    await page.waitForTimeout(300);
  });
  await step('My exercises: change, add and reset the own list', async () => {
    const life = page.getByRole('button', { name: 'My Life', exact: true });
    if (await life.isVisible()) await life.click();
    await page.getByRole('button', { name: /^My exercises/ }).click();
    await page.getByRole('button', { name: /^2\. / }).click();
    await page.getByRole('button', { name: 'Sets: more', exact: true }).click();
    await page.getByRole('button', { name: 'Add exercise', exact: true }).click();
    await page.getByRole('textbox', { name: 'Search exercise or muscle' }).fill('hollow');
    await page.getByRole('button', { name: /^Hollow Body Hold/ }).click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/${name}-4-mine.png` });
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await page.getByRole('button', { name: /^My exercises\s*Own list · \d+ exercises/ }).click();
    await page.getByRole('button', { name: 'Back to the automatic plan', exact: true }).click();
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await page.getByRole('button', { name: /^My exercises\s*Automatic · \d+ exercises/ }).waitFor({ timeout: 5000 });
    const workout = page.getByRole('button', { name: 'Workout', exact: true });
    if (await workout.isVisible()) await workout.click();
    await page.waitForTimeout(300);
  });
  await step('the workout starts', async () => {
    await page.getByRole('button', { name: /^go$/i }).first().click();
    await page.getByRole('dialog').first().waitFor({ state: 'visible', timeout: 5000 });
    await page.screenshot({ path: `${OUT}/${name}-5-workout.png` });
  });

  // AI Studio's landing page inside the same build: it too may not call anything outside the app.
  // A fresh tab, so leaving the workout does not abort its image loads (a "failed request").
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.close();
  page = watch(await context.newPage());
  await step('the website (#site) opens', async () => {
    await page.goto(`${origin}/#site`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /€1 UNLOCK/i }).first().waitFor({ timeout: 10000 });
    await page.screenshot({ path: `${OUT}/${name}-6-site.png`, fullPage: true });
  });
  // The menu is hidden on a phone; a link in it has to scroll the website, not open the app.
  const siteLinks = page.getByRole('navigation', { name: 'Website navigation' }).getByRole('link');
  if (await siteLinks.first().isVisible()) {
    await step('the menu of the website stays on the website', async () => {
      const hrefs = await siteLinks.evaluateAll((links) => links.map((a) => a.getAttribute('href')));
      for (const href of hrefs) {
        await page.locator(`nav a[href="${href}"]`).click({ timeout: 5000 });
        await page.locator(href).waitFor({ timeout: 5000 });
      }
    });
  }

  await context.close();
  if (problems.length) failures.push(...problems.map((p) => `${name}: ${p}`));
}

/** The Android app with a fake Google Play: free days, then the €1 unlock, a cancelled and a real
 *  order, and a restore on a new phone. Also: no price of ours and no other place to pay in the app. */
async function runPurchase() {
  const problems = [];
  const open = async (label, { order, daysAgo = 0, bought = false }, fn) => {
    const context = await browser.newContext({ ...devices['Pixel 7'], locale: 'nl-NL' });
    const page = await context.newPage();
    page.on('pageerror', (e) => problems.push(`${label}: script error: ${e.message}`));
    await page.addInitScript(fakePlay, { order });
    await page.addInitScript(([start, owned]) => {
      if (localStorage.getItem('attago_trial_start')) return;
      localStorage.setItem('attago_trial_start', String(start));
      if (owned) localStorage.setItem('__play_owned', '1');
    }, [Date.now() - daysAgo * 86400000, bought]);
    try {
      await page.goto(origin, { waitUntil: 'networkidle' });
      await fn(page);
      console.log(`  ok  purchase: ${label}`);
    } catch (e) {
      problems.push(`${label}: ${e.message.split('\n')[0]}`);
      await page.screenshot({ path: `${OUT}/purchase-FAILED.png` }).catch(() => {});
    }
    await context.close();
  };
  const go = (page) => page.getByRole('button', { name: /^go$/i }).first().click();
  const screen = (page) => page.getByRole('dialog', { name: 'Volledige versie', exact: true });
  const workoutRuns = async (page) => {
    await page.getByRole('dialog').first().waitFor({ timeout: 5000 });
    if (await screen(page).isVisible()) throw new Error('the workout is locked');
  };

  await open('a workout starts in the free days', { daysAgo: 3 }, async (page) => {
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    const menu = page.getByRole('dialog').first();
    await menu.getByText('Nog 4 dagen gratis').waitFor({ timeout: 5000 });
    if (await menu.getByRole('button', { name: 'Website' }).count()) throw new Error('the app links to the website');
    await page.keyboard.press('Escape');
    await go(page);
    await workoutRuns(page);
  });
  await open('after 7 days GO asks for the full version; buying it opens the app for good', { daysAgo: 8 }, async (page) => {
    await go(page);
    await screen(page).getByRole('button', { name: 'KOOP VOOR € 1,00' }).waitFor({ timeout: 5000 });
    await page.screenshot({ path: `${OUT}/purchase-1-locked.png` });
    const text = await screen(page).innerText();
    if (/€1|stripe|ideal|website|https?:|app store|bazibo|cortibo/i.test(text)) throw new Error(`not allowed in the app: ${text}`);
    await screen(page).getByRole('button', { name: /^KOOP/ }).click();
    await screen(page).getByText('Gelukt, bedankt!').waitFor({ timeout: 5000 });
    await page.screenshot({ path: `${OUT}/purchase-2-bought.png` });
    const { finished, product } = await page.evaluate(() => window.__play);
    if (finished !== 1 || product.id !== 'full_unlock') throw new Error(`the purchase was not finished: ${finished} ${product.id}`);
    await page.reload({ waitUntil: 'networkidle' });
    await go(page);
    await workoutRuns(page);
  });
  await open('a cancelled order and a wrong code stay locked', { daysAgo: 8, order: 'cancel' }, async (page) => {
    await go(page);
    await screen(page).getByRole('button', { name: /^KOOP/ }).click();
    await screen(page).getByText('Er is niets afgeschreven.').waitFor({ timeout: 5000 });
    await screen(page).getByRole('button', { name: 'Aankoop herstellen' }).click();
    await screen(page).getByText('Geen aankoop gevonden').waitFor({ timeout: 5000 });
    await screen(page).getByLabel('Al een code? Vul hem hier in').fill('BZB1.fout');
    await screen(page).getByRole('button', { name: 'Gebruik', exact: true }).click();
    await screen(page).getByText('Dit is geen geldige code.').waitFor({ timeout: 5000 });
    await page.keyboard.press('Escape');
    await go(page);
    await screen(page).waitFor({ timeout: 5000 });
  });
  await open('a new phone finds the earlier purchase by itself', { daysAgo: 8, bought: true }, async (page) => {
    await go(page);
    await workoutRuns(page);
  });
  failures.push(...problems.map((p) => `purchase: ${p}`));
}

// all parts, or only the ones named: node tests/smoke.mjs purchase phone
const parts = {
  purchase: runPurchase,
  phone: () => run('phone', devices['Pixel 7'], { phone: true }),
  'small-phone': () => run('small-phone', { ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 } }, { phone: true }),
  desktop: () => run('desktop', { viewport: { width: 1440, height: 900 } }),
};
const chosen = process.argv.slice(2);
const unknown = chosen.filter((name) => !parts[name]);
try {
  if (unknown.length) throw new Error(`unknown part: ${unknown.join(', ')}`);
  for (const name of chosen.length ? chosen : Object.keys(parts)) await parts[name]();
} finally {
  await browser.close();
  server.close();
}

if (failures.length) {
  console.error(`\nSmoke test FAILED (${failures.length}):\n${failures.map((f) => `  - ${f}`).join('\n')}`);
  process.exit(1);
}
console.log('\nSmoke test passed.');
