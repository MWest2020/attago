import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type {
  BodyType,
  ExerciseAnimationId,
  PhenotypeId,
} from '../types/calisthenics';
import {
  computeStudioFrameState,
  resolveStudioSequence,
  smootherstep,
} from './studioAnimationEngine';

const ALL_ANIMATIONS: ExerciseAnimationId[] = [
  'hip_back_mobility',
  'pushup_incline',
  'pushup_floor',
  'plank_core',
  'back_ywt',
  'inverted_row',
  'hollow_hold',
  'split_squat',
  'squat_burpee',
  'kettlebell_swing',
  'kettlebell_goblet_squat',
];

const ALL_BODY_TYPES: BodyType[] = ['male', 'female'];
const ALL_PHENOTYPES: PhenotypeId[] = ['europe', 'africa', 'asia', 'latam'];
const MAX_STUDIO_JPEG_BYTES = 300 * 1024;

test('every exercise x gender x phenotype resolves to existing, compressed (<300KB) studio images and calm slower pacing', () => {
  for (const animId of ALL_ANIMATIONS) {
    for (const bodyType of ALL_BODY_TYPES) {
      for (const phenotype of ALL_PHENOTYPES) {
        const spec = resolveStudioSequence(animId, bodyType, phenotype);
        assert.ok(
          spec.frames.length >= 2,
          `${animId}/${bodyType}/${phenotype} should have at least 2 studio frames`
        );
        assert.ok(
          spec.cycleMs >= 3800,
          `${animId}/${bodyType}/${phenotype} cycleMs (${spec.cycleMs}) should be >= 3800ms for calm coaching tempo`
        );
        for (const framePath of spec.frames) {
          assert.ok(
            framePath.startsWith('/src/assets/images/studio_'),
            `Expected studio image path, got ${framePath}`
          );
          const diskPath = path.resolve(process.cwd(), framePath.slice(1));
          assert.ok(
            fs.existsSync(diskPath),
            `Studio image missing on disk: ${framePath}`
          );
          const sizeBytes = fs.statSync(diskPath).size;
          assert.ok(
            sizeBytes <= MAX_STUDIO_JPEG_BYTES,
            `Studio image exceeds 300KB limit (${Math.round(sizeBytes / 1024)}KB): ${framePath}`
          );
        }
      }
    }
  }
});

test('primary hero sequences include 5-frame hip mobility and 4-frame male push-up in-between keyframes', () => {
  const maleHip = resolveStudioSequence('hip_back_mobility', 'male', 'europe');
  const femaleHip = resolveStudioSequence('hip_back_mobility', 'female', 'europe');
  const malePushup = resolveStudioSequence('pushup_incline', 'male', 'europe');

  assert.equal(maleHip.frames.length, 5, 'Male hip mobility should have 5 pixel-locked frames');
  assert.equal(femaleHip.frames.length, 5, 'Female hip mobility should have 5 pixel-locked frames');
  assert.equal(malePushup.frames.length, 4, 'Male push-up should have 4 progressive pixel-locked frames');
  assert.equal(maleHip.cycleMs, 6400);
});

test('male plank avoids mixing opposite-facing studio rooms', () => {
  const malePlank = resolveStudioSequence('plank_core', 'male', 'europe');
  assert.equal(malePlank.frames.length, 2);
  for (const frame of malePlank.frames) {
    assert.ok(
      !frame.includes('studio_plank_male_start'),
      'Male plank should not mix left-facing start room with right-facing mid/peak room'
    );
  }
});

test('smootherstep is C2-smooth, monotonic, and clamped to [0, 1]', () => {
  assert.equal(smootherstep(0, 1, -0.5), 0);
  assert.equal(smootherstep(0, 1, 0), 0);
  assert.equal(smootherstep(0, 1, 0.5), 0.5);
  assert.equal(smootherstep(0, 1, 1), 1);
  assert.equal(smootherstep(0, 1, 1.5), 1);

  let prev = 0;
  for (let i = 1; i <= 20; i++) {
    const cur = smootherstep(0, 1, i / 20);
    assert.ok(cur >= prev, `Expected monotonic smootherstep at step ${i}`);
    prev = cur;
  }
});

test('computeStudioFrameState glides smoothly through 2, 3, 4, and 5 frames with zero 3-way ghosting and crisp peak', () => {
  const fiveFrame = resolveStudioSequence('hip_back_mobility', 'male', 'europe');
  const fourFrame = resolveStudioSequence('pushup_incline', 'male', 'europe');
  const threeFrame = resolveStudioSequence('back_ywt', 'male', 'europe');
  const twoFrame = resolveStudioSequence('hip_back_mobility', 'male', 'africa');

  for (const spec of [fiveFrame, fourFrame, threeFrame, twoFrame]) {
    const start = computeStudioFrameState(spec, 0);
    const peak = computeStudioFrameState(spec, 0.5);
    const end = computeStudioFrameState(spec, 0.9999);

    assert.equal(start.layerOpacities[0], 1);
    assert.equal(peak.layerOpacities[0], 1);
    assert.equal(end.layerOpacities[0], 1);

    // At t=0 and t≈1, upper layers return cleanly to 0; at t=0.5 peak is 100% crisp
    for (let i = 1; i < spec.frames.length; i++) {
      assert.equal(start.layerOpacities[i], 0);
      assert.equal(end.layerOpacities[i], 0);
      assert.equal(peak.layerOpacities[i], 1, 'Peak frame should be 100% crisp at t=0.5');
    }

    // Track that every intermediate layer visits the active crossfade zone smoothly
    const visitedMid = new Array<boolean>(spec.frames.length).fill(false);

    let prevOpacities = start.layerOpacities;
    for (let step = 1; step <= 180; step++) {
      const state = computeStudioFrameState(spec, step / 180);
      assert.equal(state.layerOpacities.length, spec.frames.length);
      assert.ok(Number.isFinite(state.scale) && state.scale >= 1.03 && state.scale <= 1.08);
      assert.ok(Math.abs(state.translateXPercent) <= 2.0);
      assert.ok(Math.abs(state.translateYPercent) <= 2.0);

      let activeCrossfades = 0;
      for (let k = 0; k < state.layerOpacities.length; k++) {
        const val = state.layerOpacities[k];
        assert.ok(Number.isFinite(val) && val >= 0 && val <= 1);
        if (k > 0 && val > 0.01 && val < 0.99) {
          activeCrossfades++;
          visitedMid[k] = true;
        }
        assert.ok(
          Math.abs(val - prevOpacities[k]) <= 0.14,
          `Opacity jump too steep on layer ${k} (${spec.frames.length}-frame) at step ${step}: ${prevOpacities[k]} -> ${val}`
        );
      }
      assert.ok(
        activeCrossfades <= 1,
        `At most one layer should crossfade at once (${spec.frames.length}-frame step ${step} had ${activeCrossfades})`
      );
      prevOpacities = state.layerOpacities;
    }

    for (let k = 1; k < spec.frames.length; k++) {
      assert.ok(
        visitedMid[k],
        `Expected layer ${k} of ${spec.frames.length}-frame sequence to smoothly crossfade`
      );
    }
  }
});
