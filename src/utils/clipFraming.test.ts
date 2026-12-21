import assert from 'node:assert/strict';
import test from 'node:test';
import { CLIP_ACTION_RANGE, computeClipFrame } from './clipFraming';

const STAGES = [
  [300, 470],
  [412, 640],
  [360, 360],
  [1280, 720],
  [1600, 500],
] as const;

test('the full clip height and the whole action range stay on stage', () => {
  for (const [w, h] of STAGES) {
    for (const [id, range] of Object.entries(CLIP_ACTION_RANGE)) {
      const f = computeClipFrame(w, h, range);
      const label = `${id} on ${w}x${h}`;
      assert.ok(f.top >= -0.01, label);
      assert.ok(f.top + f.height <= h + 0.01, label);
      assert.ok(f.left + f.width * range[0] >= -0.01, label);
      assert.ok(f.left + f.width * range[1] <= w + 0.01, label);
    }
  }
});

test('a narrow exercise is shown larger than a plain fit on a portrait stage', () => {
  const f = computeClipFrame(300, 470, CLIP_ACTION_RANGE.kettlebell_goblet_squat);
  assert.ok(f.width > 300 * 2);
});
