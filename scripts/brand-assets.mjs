// Renders the Attago launcher icons, splash screens and Play Store graphics from one design:
// the in-app wordmark (Barlow Condensed 700, bundled via @fontsource) on the app's dark
// background (#0B0C0A) with the orange accent (#EA580C). Run after changing the design:
//   node scripts/brand-assets.mjs
// It overwrites android/app/src/main/res/{mipmap-*,drawable*}/ and docs/store/*.png.
import { chromium } from 'playwright';
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const res = join(root, 'android/app/src/main/res');
const font = readFileSync(join(root, 'node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2')).toString('base64');

const BG = '#0B0C0A';
const ORANGE = '#EA580C';
const LIGHT = '#F3F4F0';

const css = `@font-face { font-family: B; src: url(data:font/woff2;base64,${font}) format('woff2'); font-weight: 700; }
  html, body { margin: 0; padding: 0; background: transparent; }
  .c { display: flex; align-items: center; justify-content: center; font-family: B; font-weight: 700; line-height: 1; overflow: hidden; }`;

// the "A" mark: the letter with an orange bar under it, sized relative to the canvas
const mark = (px, scale) => `<div style="display:flex;flex-direction:column;align-items:center;gap:${px * scale * 0.05}px">
    <span style="color:${ORANGE};font-size:${px * scale}px;margin-top:${px * scale * 0.06}px">A</span>
    <span style="width:${px * scale * 0.5}px;height:${px * scale * 0.09}px;background:${LIGHT};border-radius:${px * scale * 0.02}px"></span>
  </div>`;

const pages = [];
// adaptive icon foreground (108 dp, the visible area is the inner 72 dp circle): transparent
for (const [d, px] of [['mdpi', 108], ['hdpi', 162], ['xhdpi', 216], ['xxhdpi', 324], ['xxxhdpi', 432]]) {
  pages.push({ out: `${res}/mipmap-${d}/ic_launcher_foreground.png`, w: px, h: px, omitBackground: true,
    html: `<div class="c" style="width:${px}px;height:${px}px">${mark(px, 0.42)}</div>` });
}
// legacy icons (before Android 8): a rounded square and a circle
for (const [d, px] of [['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]]) {
  pages.push({ out: `${res}/mipmap-${d}/ic_launcher.png`, w: px, h: px, omitBackground: true,
    html: `<div class="c" style="width:${px}px;height:${px}px;background:${BG};border-radius:${px * 0.18}px">${mark(px, 0.6)}</div>` });
  pages.push({ out: `${res}/mipmap-${d}/ic_launcher_round.png`, w: px, h: px, omitBackground: true,
    html: `<div class="c" style="width:${px}px;height:${px}px;background:${BG};border-radius:50%">${mark(px, 0.56)}</div>` });
}
// splash screens: the wordmark on the dark background
const splashes = [['drawable', 480, 320]];
for (const [d, w, h] of [['mdpi', 320, 480], ['hdpi', 480, 800], ['xhdpi', 720, 1280], ['xxhdpi', 960, 1600], ['xxxhdpi', 1280, 1920]]) {
  splashes.push([`drawable-port-${d}`, w, h]);
}
for (const [d, w, h] of [['mdpi', 480, 320], ['hdpi', 800, 480], ['xhdpi', 1280, 720], ['xxhdpi', 1600, 960], ['xxxhdpi', 1920, 1280]]) {
  splashes.push([`drawable-land-${d}`, w, h]);
}
for (const [dir, w, h] of splashes) {
  const size = Math.min(w, h) * 0.17;
  pages.push({ out: `${res}/${dir}/splash.png`, w, h,
    html: `<div class="c" style="width:${w}px;height:${h}px;background:${BG};color:${LIGHT};font-size:${size}px;letter-spacing:${size * 0.06}px">ATT<span style="color:${ORANGE}">A</span>GO</div>` });
}
// Play Store: the 512 px icon (Play masks the corners itself) and the 1024x500 feature graphic
mkdirSync(join(root, 'docs/store'), { recursive: true });
pages.push({ out: join(root, 'docs/store/icon-512.png'), w: 512, h: 512,
  html: `<div class="c" style="width:512px;height:512px;background:${BG}">${mark(512, 0.6)}</div>` });
pages.push({ out: join(root, 'docs/store/feature-graphic-1024x500.png'), w: 1024, h: 500,
  html: `<div class="c" style="width:1024px;height:500px;background:${BG};flex-direction:column;gap:22px">
    <div style="color:${LIGHT};font-size:150px;letter-spacing:9px">ATT<span style="color:${ORANGE}">A</span>GO</div>
    <div style="width:140px;height:10px;background:${ORANGE};border-radius:3px"></div></div>` });

const browser = await chromium.launch();
try {
  for (const p of pages) {
    const page = await browser.newPage({ viewport: { width: p.w, height: p.h }, deviceScaleFactor: 1 });
    await page.setContent(`<!doctype html><style>${css}</style>${p.html}`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: p.out, omitBackground: !!p.omitBackground, clip: { x: 0, y: 0, width: p.w, height: p.h } });
    await page.close();
    console.log(p.out.replace(root + '/', ''), `${p.w}x${p.h}`);
  }
} finally {
  await browser.close();
}
