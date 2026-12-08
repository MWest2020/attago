import { useEffect, useState } from 'react';
import type { OutfitColorId, SkinToneId } from '../types/calisthenics';

const MAX_CANVAS_WIDTH = 768;
const MAX_CACHE_ENTRIES = 96;

const resultCache = new Map<string, string>();
const imageCache = new Map<string, Promise<HTMLImageElement>>();

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) * 0.5;

  if (max === min) {
    return [0, 0, l];
  }

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

  let h = 0;
  if (max === rn) {
    h = (gn - bn) / d + (gn < bn ? 6 : 0);
  } else if (max === gn) {
    h = (bn - rn) / d + 2;
  } else {
    h = (rn - gn) / d + 4;
  }

  return [h * 60, s, l];
}

function hueToRgb(p: number, q: number, t: number): number {
  let tt = t;
  if (tt < 0) tt += 1;
  if (tt > 1) tt -= 1;
  if (tt < 1 / 6) return p + (q - p) * 6 * tt;
  if (tt < 1 / 2) return q;
  if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
  return p;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s <= 0.0001) {
    const v = Math.round(clamp(l, 0, 1) * 255);
    return [v, v, v];
  }

  const hn = (((h % 360) + 360) % 360) / 360;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;

  return [
    Math.round(clamp(hueToRgb(p, q, hn + 1 / 3), 0, 1) * 255),
    Math.round(clamp(hueToRgb(p, q, hn), 0, 1) * 255),
    Math.round(clamp(hueToRgb(p, q, hn - 1 / 3), 0, 1) * 255),
  ];
}

/**
 * Loads same-origin studio images using authenticated fetch -> Blob URL
 * so canvas pixel reads work reliably behind cookie-authenticated preview hosts
 * and never taint the 2D canvas.
 */
function loadImage(src: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(src);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const response = await fetch(src, { credentials: 'include' });
      const contentType = response.headers.get('content-type') || '';
      if (!response.ok || !contentType.startsWith('image/')) {
        throw new Error(`Invalid image response (${response.status})`);
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.decoding = 'async';
          el.onload = () => resolve(el);
          el.onerror = reject;
          el.src = objectUrl;
        });
        return img;
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    } catch {
      return new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.decoding = 'async';
        el.onload = () => resolve(el);
        el.onerror = (err) => {
          imageCache.delete(src);
          reject(err);
        };
        el.src = src;
      });
    }
  })();

  imageCache.set(src, promise);
  return promise;
}

interface SkinTransform {
  lScale: number;
  lOffset: number;
  sDelta: number;
  hDelta: number;
}

const SKIN_TRANSFORMS: Record<SkinToneId, SkinTransform | null> = {
  light: { lScale: 1.07, lOffset: 0.065, sDelta: -0.05, hDelta: 2 },
  warm_light: null,
  olive: { lScale: 0.91, lOffset: -0.025, sDelta: 0.04, hDelta: 4 },
  brown: { lScale: 0.72, lOffset: -0.055, sDelta: 0.05, hDelta: -2 },
  deep: { lScale: 0.52, lOffset: -0.065, sDelta: 0.02, hDelta: -3 },
};

function transformOutfitHsl(
  outfitColor: OutfitColorId,
  h: number,
  s: number,
  l: number
): [number, number, number] {
  switch (outfitColor) {
    case 'black':
      return [h, s * 0.12, clamp(l * 0.36, 0.05, 0.28)];
    case 'navy':
      return [
        216,
        clamp(s * 1.35 + 0.36, 0.42, 0.72),
        clamp(l * 0.8, 0.1, 0.54),
      ];
    case 'sand':
      return [
        37,
        clamp(s * 0.9 + 0.19, 0.24, 0.44),
        clamp(l * 1.38 + 0.09, 0.26, 0.78),
      ];
    case 'orange':
      return [
        20,
        clamp(s * 1.55 + 0.46, 0.56, 0.84),
        clamp(l * 1.08 + 0.02, 0.18, 0.66),
      ];
    case 'olive':
    default:
      return [h, s, l];
  }
}

async function processStudioImage(
  src: string,
  skinTone: SkinToneId,
  outfitColor: OutfitColorId,
  outfitMaxRatio: number
): Promise<string> {
  const needsOutfit = outfitColor !== 'olive';
  const skinCfg = SKIN_TRANSFORMS[skinTone];
  const needsSkin = skinCfg !== null;

  if (!needsOutfit && !needsSkin) {
    return src;
  }

  const cacheKey = `${src}|${skinTone}|${outfitColor}|${outfitMaxRatio}`;
  const cached = resultCache.get(cacheKey);
  if (cached) return cached;

  const img = await loadImage(src);
  const naturalW = img.naturalWidth || 768;
  const naturalH = img.naturalHeight || 432;
  const scale = Math.min(1, MAX_CANVAS_WIDTH / naturalW);
  const w = Math.max(1, Math.round(naturalW * scale));
  const h = Math.max(1, Math.round(naturalH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return src;

  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  // Exclude floor mat/turf at bottom & far-edge props so only the athlete's garment & skin adapt
  const minX = Math.round(w * 0.14);
  const maxX = Math.round(w * 0.86);
  const outfitFadeStartY = Math.round(h * (outfitMaxRatio - 0.06));
  const outfitMaxY = Math.round(h * outfitMaxRatio);

  for (let y = 0; y < h; y++) {
    const rowOffset = y * w * 4;
    const allowOutfitRow = needsOutfit && y < outfitMaxY;
    const outfitYWeight =
      y <= outfitFadeStartY
        ? 1
        : 1 - smoothstep(outfitFadeStartY, outfitMaxY, y);

    for (let x = minX; x < maxX; x++) {
      const idx = rowOffset + x * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      // Fast skip for dark matte charcoal studio walls & dark shadows
      if (r < 28 && g < 30 && b < 28) continue;

      const [hue, sat, lig] = rgbToHsl(r, g, b);

      // Strictly preserve glowing fiery orange / amber anatomical muscle highlights
      const isGlowingMuscle =
        ((hue <= 44 || hue >= 344) && sat >= 0.55) ||
        (r > 195 && r - b > 110 && g < 176);
      if (isGlowingMuscle) continue;

      let outH = hue;
      let outS = sat;
      let outL = lig;
      let blendWeight = 0;

      // 1. Selective Olive Tactical Top recolor (preserves studio lighting & fabric folds)
      if (
        allowOutfitRow &&
        hue >= 50 &&
        hue <= 160 &&
        sat >= 0.055 &&
        lig >= 0.1 &&
        lig <= 0.78 &&
        g >= r * 0.94 &&
        g > b * 1.03
      ) {
        const hWeight =
          smoothstep(50, 66, hue) * (1 - smoothstep(134, 160, hue));
        const sWeight = smoothstep(0.055, 0.13, sat);
        const lWeight =
          smoothstep(0.1, 0.17, lig) * (1 - smoothstep(0.68, 0.78, lig));
        const wOutfit = hWeight * sWeight * lWeight * outfitYWeight;

        if (wOutfit > 0.02) {
          const [tH, tS, tL] = transformOutfitHsl(outfitColor, hue, sat, lig);
          outH = tH;
          outS = tS;
          outL = tL;
          blendWeight = wOutfit;
        }
      }

      // 2. Clean skin-tone adjustment (strictly avoids dark hair/shadows & glowing muscles)
      if (
        needsSkin &&
        skinCfg &&
        blendWeight < 0.35 &&
        hue >= 8 &&
        hue <= 42 &&
        sat >= 0.13 &&
        sat <= 0.53 &&
        lig >= 0.25 &&
        lig <= 0.85 &&
        r > g + 7 &&
        g >= b - 2 &&
        r - b < 115
      ) {
        const hWeight =
          smoothstep(8, 15, hue) * (1 - smoothstep(34, 42, hue));
        const sWeight =
          smoothstep(0.13, 0.21, sat) * (1 - smoothstep(0.45, 0.53, sat));
        const lWeight =
          smoothstep(0.25, 0.34, lig) * (1 - smoothstep(0.77, 0.85, lig));
        const wSkin = hWeight * sWeight * lWeight * (1 - blendWeight);

        if (wSkin > 0.02) {
          outH = hue + skinCfg.hDelta;
          outS = clamp(sat + skinCfg.sDelta, 0.08, 0.55);
          outL = clamp(lig * skinCfg.lScale + skinCfg.lOffset, 0.12, 0.9);
          blendWeight = wSkin;
        }
      }

      if (blendWeight > 0.02) {
        const [nr, ng, nb] = hslToRgb(outH, outS, outL);
        data[idx] = Math.round(r + (nr - r) * blendWeight);
        data[idx + 1] = Math.round(g + (ng - g) * blendWeight);
        data[idx + 2] = Math.round(b + (nb - b) * blendWeight);
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.9);

  if (resultCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = resultCache.keys().next().value;
    if (oldestKey) resultCache.delete(oldestKey);
  }
  resultCache.set(cacheKey, dataUrl);
  return dataUrl;
}

/**
 * Returns a live recolored Studio image URL matching outfitColor & skinTone.
 * Hair pixel-tinting is intentionally skipped in Studio mode to prevent body-hair/shadow artifacts.
 */
export function useRecoloredStudioImage(
  src: string,
  skinTone: SkinToneId,
  outfitColor: OutfitColorId,
  outfitMaxRatio = 0.72
): string {
  const isBaseline = outfitColor === 'olive' && skinTone === 'warm_light';
  const cacheKey = `${src}|${skinTone}|${outfitColor}|${outfitMaxRatio}`;

  const [resolved, setResolved] = useState<{ key: string; url: string }>(() => ({
    key: cacheKey,
    url: isBaseline ? src : (resultCache.get(cacheKey) ?? src),
  }));

  useEffect(() => {
    if (isBaseline) {
      setResolved({ key: cacheKey, url: src });
      return;
    }

    const cached = resultCache.get(cacheKey);
    if (cached) {
      setResolved({ key: cacheKey, url: cached });
      return;
    }

    let cancelled = false;
    processStudioImage(src, skinTone, outfitColor, outfitMaxRatio)
      .then((nextUrl) => {
        if (!cancelled) setResolved({ key: cacheKey, url: nextUrl });
      })
      .catch(() => {
        if (!cancelled) setResolved({ key: cacheKey, url: src });
      });

    return () => {
      cancelled = true;
    };
  }, [src, skinTone, outfitColor, outfitMaxRatio, isBaseline, cacheKey]);

  if (isBaseline) return src;
  const cachedNow = resultCache.get(cacheKey);
  if (cachedNow) return cachedNow;
  return resolved.key === cacheKey ? resolved.url : src;
}
