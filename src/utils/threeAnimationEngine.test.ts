import test from 'node:test';
import assert from 'node:assert/strict';
import type { ExerciseAnimationId } from '../types/calisthenics';
import {
  dist3,
  resolveThreeExerciseSpec,
  sampleThreePose,
  smootherstep01,
} from './threeAnimationEngine';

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

test('every exercise resolves a complete 3D spec with valid loopable keyframes and camera framing', () => {
  for (const id of ALL_ANIMATIONS) {
    const spec = resolveThreeExerciseSpec(id);
    assert.ok(spec.cycleMs >= 3200, `${id} should have calm cycle duration`);
    assert.ok(spec.keyframes.length >= 3, `${id} needs >= 3 keyframes`);
    assert.equal(spec.keyframes[0].t, 0);
    assert.equal(spec.keyframes[spec.keyframes.length - 1].t, 1);
    assert.ok(spec.cameraPos.z > 1.5, `${id} camera should sit clearly in front of athlete`);
  }
});

test('smootherstep01 is monotonic and clamped on [0, 1]', () => {
  assert.equal(smootherstep01(-1), 0);
  assert.equal(smootherstep01(0), 0);
  assert.equal(smootherstep01(0.5), 0.5);
  assert.equal(smootherstep01(1), 1);
  assert.equal(smootherstep01(2), 1);
  let prev = 0;
  for (let i = 1; i <= 25; i++) {
    const cur = smootherstep01(i / 25);
    assert.ok(cur >= prev);
    prev = cur;
  }
});

test('3D pose sampling stays continuous, finite, grounded above floor, and preserves limb lengths', () => {
  for (const id of ALL_ANIMATIONS) {
    const spec = resolveThreeExerciseSpec(id);
    const start = sampleThreePose(spec, 0, 'male');
    const end = sampleThreePose(spec, 0.9999, 'male');

    // Seamless periodic loop (start ≈ end)
    assert.ok(
      dist3(start.pose.head, end.pose.head) < 0.02,
      `${id} head should return smoothly to start at loop end`
    );
    assert.ok(
      dist3(start.pose.handR, end.pose.handR) < 0.03,
      `${id} handR should return smoothly to start at loop end`
    );

    const torsoLen0 = dist3(start.pose.pelvis, start.pose.chest);

    let prev = start.pose;
    const steps = 180;
    for (let step = 1; step <= steps; step++) {
      const sample = sampleThreePose(spec, step / steps, 'male');
      const p = sample.pose;

      // Finite & above ground (y >= -0.02m tolerance)
      for (const pt of [
        p.pelvis,
        p.chest,
        p.head,
        p.handL,
        p.handR,
        p.ankleL,
        p.ankleR,
        p.toeL,
        p.toeR,
      ]) {
        assert.ok(
          Number.isFinite(pt.x) && Number.isFinite(pt.y) && Number.isFinite(pt.z),
          `${id} produced non-finite coordinate at step ${step}`
        );
        assert.ok(
          pt.y >= -0.02,
          `${id} dipped below mat floor (y=${pt.y}) at step ${step}`
        );
      }

      // Smooth frame-to-frame step continuity (zero snaps/teleporting)
      assert.ok(
        dist3(prev.handR, p.handR) < 0.14,
        `${id} handR jumped too abruptly at step ${step} (delta=${dist3(prev.handR, p.handR).toFixed(3)})`
      );
      assert.ok(
        Math.abs(dist3(p.pelvis, p.chest) - torsoLen0) < 0.14,
        `${id} torso length drifted excessively at step ${step}`
      );

      prev = p;
    }
  }
});

test('hip mobility sweeps arms smoothly overhead and push-up keeps hands anchored via 3D IK', () => {
  const hipSpec = resolveThreeExerciseSpec('hip_back_mobility');
  const hipStart = sampleThreePose(hipSpec, 0, 'male');
  const hipPeak = sampleThreePose(hipSpec, 0.5, 'male');
  assert.ok(
    hipPeak.pose.handR.y - hipStart.pose.handR.y > 0.8,
    'Hip mobility should lift hands high overhead at peak'
  );

  const pushSpec = resolveThreeExerciseSpec('pushup_floor');
  const pushTop = sampleThreePose(pushSpec, 0, 'male');
  const pushBot = sampleThreePose(pushSpec, 0.5, 'male');
  assert.ok(
    dist3(pushTop.pose.handR, pushBot.pose.handR) < 0.01,
    'Push-up hands must stay planted on the mat throughout the rep'
  );
  assert.ok(
    pushTop.pose.chest.y - pushBot.pose.chest.y > 0.25,
    'Push-up chest must clearly descend toward the mat'
  );
});
