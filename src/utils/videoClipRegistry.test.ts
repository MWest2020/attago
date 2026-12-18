import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  ALL_CLIP_ANIMATION_IDS,
  BUNDLED_CLIP_SETS,
  resolveBundledClip,
} from './videoClipRegistry';

test('every bundled avatar set resolves to existing mp4, webm, and poster files', () => {
  for (const { bodyType, phenotype } of BUNDLED_CLIP_SETS) {
    for (const animationId of ALL_CLIP_ANIMATION_IDS) {
      const clip = resolveBundledClip(animationId, bodyType, phenotype);
      assert.ok(clip, `missing clip for ${animationId}:${bodyType}:${phenotype}`);
      for (const rel of [clip.mp4, clip.webm, clip.poster]) {
        const abs = path.resolve(process.cwd(), rel.replace(/^\//, ''));
        assert.ok(fs.existsSync(abs), `file missing on disk: ${rel}`);
        const size = fs.statSync(abs).size;
        assert.ok(size > 1024, `file unexpectedly small (${size}B): ${rel}`);
      }
      if (phenotype !== 'europe') {
        assert.ok(
          clip.mp4.includes(`_${phenotype}.mp4`),
          `expected phenotype-specific mp4 for ${phenotype}, got ${clip.mp4}`
        );
      }
    }
  }
});

test('all 8 avatars (2 sexes x 4 phenotypes x 11 exercises = 88 clips) have unique bundled clips', () => {
  const seen = new Set<string>();
  const sexes = ['male', 'female'] as const;
  const phenotypes = ['europe', 'africa', 'asia', 'latam'] as const;
  for (const bodyType of sexes) {
    for (const phenotype of phenotypes) {
      for (const animationId of ALL_CLIP_ANIMATION_IDS) {
        const clip = resolveBundledClip(animationId, bodyType, phenotype);
        assert.ok(clip, `missing clip for ${animationId}:${bodyType}:${phenotype}`);
        seen.add(clip.mp4);
      }
    }
  }
  assert.equal(seen.size, 88);
});
