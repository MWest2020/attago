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

const SKIN_RANK: Record<SkinToneId, number> = {
  light: 0,
  warm_light: 1,
  olive: 2,
  brown: 3,
  deep: 4,
};

function getRelativeSkinTransform(
  target: SkinToneId,
  base: SkinToneId
): SkinTransform | null {
  const delta = SKIN_RANK[target] - SKIN_RANK[base];
  if (delta === 0) return null;

  switch (delta) {
    case -4:
      return { lScale: 1.48, lOffset: 0.22, sDelta: -0.08, hDelta: 4 };
    case -3:
      return { lScale: 1.36, lOffset: 0.16, sDelta: -0.06, hDelta: 3 };
    case -2:
      return { lScale: 1.24, lOffset: 0.11, sDelta: -0.04, hDelta: 2 };
    case -1:
      return { lScale: 1.12, lOffset: 0.08, sDelta: -0.06, hDelta: 2 };
    case 1:
      return { lScale: 0.88, lOffset: -0.035, sDelta: 0.05, hDelta: 4 };
    case 2:
      return { lScale: 0.66, lOffset: -0.06, sDelta: 0.06, hDelta: -2 };
    case 3:
      return { lScale: 0.44, lOffset: -0.07, sDelta: 0.03, hDelta: -3 };
    case 4:
    default:
      return delta < 0
        ? { lScale: 1.48, lOffset: 0.22, sDelta: -0.08, hDelta: 4 }
        : { lScale: 0.38, lOffset: -0.075, sDelta: 0.02, hDelta: -3 };
  }
}

function transformOutfitHsl(
  outfitColor: OutfitColorId,
  h: number,
  s: number,
  l: number
): [number, number, number] {
  switch (outfitColor) {
    case 'black':
      return [h, s * 0.1, clamp(l * 0.34, 0.05, 0.26)];
    case 'navy':
      return [
        216,
        clamp(s * 1.4 + 0.38, 0.44, 0.74),
        clamp(l * 0.78, 0.1, 0.52),
      ];
    case 'sand':
      return [
        37,
        clamp(s * 0.92 + 0.2, 0.24, 0.46),
        clamp(l * 1.4 + 0.1, 0.28, 0.8),
      ];
    case 'orange':
      return [
        20,
        clamp(s * 1.6 + 0.48, 0.58, 0.86),
        clamp(l * 1.1 + 0.03, 0.18, 0.66),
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
  outfitMaxRatio: number,
  fullWidth: boolean,
  baseSkin: SkinToneId
): Promise<string> {
  const needsOutfit = outfitColor !== 'olive';
  const skinCfg = getRelativeSkinTransform(skinTone, baseSkin);
  const needsSkin = skinCfg !== null;

  if (!needsOutfit && !needsSkin) {
    return src;
  }

  const cacheKey = `${src}|${skinTone}|${outfitColor}|${outfitMaxRatio}|${fullWidth ? 1 : 0}|${baseSkin}`;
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

  // Exclude floor mat/turf at bottom & far-edge props on full-body gym scenes; keep full width on close-up portraits
  const minX = fullWidth ? 0 : Math.round(w * 0.12);
  const maxX = fullWidth ? w : Math.round(w * 0.88);
  const fullHeightOutfit = outfitMaxRatio >= 1;
  const outfitFadeStartY = fullHeightOutfit
    ? h
    : Math.round(h * (outfitMaxRatio - 0.06));
  const outfitMaxY = fullHeightOutfit ? h : Math.round(h * outfitMaxRatio);

  for (let y = 0; y < h; y++) {
    const rowOffset = y * w * 4;
    const allowOutfitRow = needsOutfit && y < outfitMaxY;
    const outfitYWeight =
      fullHeightOutfit || y <= outfitFadeStartY
        ? 1
        : 1 - smoothstep(outfitFadeStartY, outfitMaxY, y);

    for (let x = minX; x < maxX; x++) {
      const idx = rowOffset + x * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      // Fast skip for dark matte charcoal studio walls & deep background shadows
      if (r < 24 && g < 26 && b < 24) continue;

      const [hue, sat, lig] = rgbToHsl(r, g, b);

      // Strictly preserve glowing fiery orange / amber anatomical muscle highlights
      const isGlowingMuscle =
        ((hue <= 40 || hue >= 344) && sat >= 0.62) ||
        (r > 205 && r - b > 125 && g < 170);
      if (isGlowingMuscle) continue;

      let outH = hue;
      let outS = sat;
      let outL = lig;
      let blendWeight = 0;

      // 1. Selective Olive Tactical Top recolor (preserves studio lighting & fabric folds)
      if (
        allowOutfitRow &&
        hue >= 46 &&
        hue <= 165 &&
        sat >= 0.045 &&
        lig >= 0.08 &&
        lig <= 0.82 &&
        g >= r * 0.92 &&
        g > b * 1.02
      ) {
        const hWeight =
          smoothstep(46, 62, hue) * (1 - smoothstep(138, 165, hue));
        const sWeight = smoothstep(0.045, 0.11, sat);
        const lWeight =
          smoothstep(0.08, 0.15, lig) * (1 - smoothstep(0.72, 0.82, lig));
        const wOutfit = hWeight * sWeight * lWeight * outfitYWeight;

        if (wOutfit > 0.02) {
          const [tH, tS, tL] = transformOutfitHsl(outfitColor, hue, sat, lig);
          outH = tH;
          outS = tS;
          outL = tL;
          blendWeight = wOutfit;
        }
      }

      // 2. Clean skin-tone adjustment (handles warm studio highlights & shaded limbs while protecting glowing muscles)
      if (
        needsSkin &&
        skinCfg &&
        blendWeight < 0.35 &&
        hue >= 5 &&
        hue <= 44 &&
        sat >= 0.1 &&
        sat <= 0.68 &&
        lig >= 0.15 &&
        lig <= 0.88 &&
        r > g + 4 &&
        g >= b - 3 &&
        r - b < 135
      ) {
        const hWeight =
          smoothstep(5, 13, hue) * (1 - smoothstep(35, 44, hue));
        const sWeight =
          smoothstep(0.1, 0.18, sat) * (1 - smoothstep(0.56, 0.68, sat));
        const lWeight =
          smoothstep(0.15, 0.25, lig) * (1 - smoothstep(0.78, 0.88, lig));
        const wSkin = hWeight * sWeight * lWeight * (1 - blendWeight);

        if (wSkin > 0.02) {
          outH = hue + skinCfg.hDelta;
          outS = clamp(sat + skinCfg.sDelta, 0.08, 0.62);
          outL = clamp(lig * skinCfg.lScale + skinCfg.lOffset, 0.1, 0.92);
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
 * Returns a live recolored Studio image URL matching outfitColor & skinTone relative to the photo's baseSkin.
 * Hair pixel-tinting is intentionally skipped in Studio mode to prevent body-hair/shadow artifacts.
 */
export function useRecoloredStudioImage(
  src: string,
  skinTone: SkinToneId,
  outfitColor: OutfitColorId,
  outfitMaxRatio = 0.72,
  fullWidth = false,
  baseSkin: SkinToneId = 'warm_light'
): string {
  const isBaseline = outfitColor === 'olive' && skinTone === baseSkin;
  const cacheKey = `${src}|${skinTone}|${outfitColor}|${outfitMaxRatio}|${fullWidth ? 1 : 0}|${baseSkin}`;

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
    processStudioImage(
      src,
      skinTone,
      outfitColor,
      outfitMaxRatio,
      fullWidth,
      baseSkin
    )
      .then((nextUrl) => {
        if (!cancelled) setResolved({ key: cacheKey, url: nextUrl });
      })
      .catch(() => {
        if (!cancelled) setResolved({ key: cacheKey, url: src });
      });

    return () => {
      cancelled = true;
    };
  }, [
    src,
    skinTone,
    outfitColor,
    outfitMaxRatio,
    fullWidth,
    baseSkin,
    isBaseline,
    cacheKey,
  ]);

  if (isBaseline) return src;
  const cachedNow = resultCache.get(cacheKey);
  if (cachedNow) return cachedNow;
  return resolved.key === cacheKey ? resolved.url : src;
}

/**
 * Batch-recolors and preloads an ordered list of locked-camera studio keyframes
 * in parallel so multi-frame crossfades stay synchronized and flicker-free.
 */
export function useRecoloredStudioFrames(
  frames: string[],
  skinTone: SkinToneId,
  outfitColor: OutfitColorId,
  outfitMaxRatio = 0.72,
  baseSkin: SkinToneId = 'warm_light'
): { urls: string[]; ready: boolean } {
  const isBaseline = outfitColor === 'olive' && skinTone === baseSkin;
  const framesKey = frames.join('|');
  const batchKey = `${framesKey}::${skinTone}|${outfitColor}|${outfitMaxRatio}|${baseSkin}`;

  const getCachedBatch = (): string[] | null => {
    if (isBaseline) return frames;
    const out: string[] = [];
    for (const src of frames) {
      const key = `${src}|${skinTone}|${outfitColor}|${outfitMaxRatio}|0|${baseSkin}`;
      const hit = resultCache.get(key);
      if (!hit) return null;
      out.push(hit);
    }
    return out;
  };

  const [state, setState] = useState<{
    key: string;
    urls: string[];
    ready: boolean;
  }>(() => {
    const cached = getCachedBatch();
    return {
      key: batchKey,
      urls: cached ?? frames,
      ready: cached !== null,
    };
  });

  useEffect(() => {
    let cancelled = false;

    if (isBaseline) {
      // Preload raw frames so crossfades never stall on first decode
      Promise.all(frames.map((src) => loadImage(src).catch(() => null))).then(
        () => {
          if (!cancelled) {
            setState({ key: batchKey, urls: frames, ready: true });
          }
        }
      );
      return () => {
        cancelled = true;
      };
    }

    const cachedNow = getCachedBatch();
    if (cachedNow) {
      setState({ key: batchKey, urls: cachedNow, ready: true });
      return;
    }

    Promise.all(
      frames.map((src) =>
        processStudioImage(
          src,
          skinTone,
          outfitColor,
          outfitMaxRatio,
          false,
          baseSkin
        ).catch(() => src)
      )
    ).then((nextUrls) => {
      if (!cancelled) {
        setState({ key: batchKey, urls: nextUrls, ready: true });
      }
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batchKey]);

  const cachedSync = getCachedBatch();
  if (cachedSync) {
    return { urls: cachedSync, ready: true };
  }
  if (state.key === batchKey) {
    return { urls: state.urls, ready: state.ready };
  }
  return { urls: frames, ready: false };
}

