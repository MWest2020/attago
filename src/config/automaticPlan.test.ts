import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_PROFILE } from '../data/translations';
import type { FocusTarget, UserProfile } from '../types/calisthenics';
import {
  buildMultiDaySchedule,
  estimateSeconds,
  getCatalogExercise,
  getDailyPicks,
} from './workoutProgram';

const TARGETS: FocusTarget[] = ['posture_back', 'mobility', 'core_strength', 'conditioning'];
const DURATIONS = [10, 15, 20, 25, 30, 35, 40, 45];
const FOCUS_CATEGORY = {
  posture_back: ['upper_back_pull'],
  mobility: ['hips_mobility'],
  core_strength: ['core_stability'],
  conditioning: ['conditioning'],
};

test('the plan fills the chosen duration and never goes over it, for every profile', () => {
  for (const difficulty of ['rookie', 'operator', 'veteran'] as const)
    for (const equipment of ['bodyweight', 'kettlebell'] as const)
      for (const intensity of [1, 4, 7, 10])
        for (let mask = 1; mask < 16; mask++)
          for (const duration of DURATIONS) {
            const targets = TARGETS.filter((_, i) => (mask >> i) & 1);
            const profile: UserProfile = {
              ...DEFAULT_PROFILE, difficulty, equipment, intensity, targets, duration,
            };
            const picks = getDailyPicks(profile);
            const minutes = estimateSeconds(picks, profile) / 60;
            const label = JSON.stringify({ difficulty, equipment, intensity, targets, duration, minutes });
            assert.ok(minutes <= duration && minutes >= duration * 0.8, label);
            assert.ok(picks.length >= 2 && picks.length <= 10, label);
            assert.equal(new Set(picks.map((p) => p.exerciseId)).size, picks.length, label);
            const groups = picks.map((p) => getCatalogExercise(p.exerciseId)!.muscleGroup);
            assert.equal(groups[0], 'hips_mobility', label);
            if (equipment === 'bodyweight')
              assert.ok(!groups.some((g) => g.startsWith('kettlebell')), label);
          }
});

test('a chosen focus is in the plan', () => {
  for (const target of TARGETS) {
    const groups = getDailyPicks({ ...DEFAULT_PROFILE, targets: [target] })
      .slice(1)
      .map((p) => getCatalogExercise(p.exerciseId)!.muscleGroup);
    assert.ok(FOCUS_CATEGORY[target].some((g) => groups.includes(g as never)), target);
  }
});

test('focus and duration change the schedule', () => {
  const schedule = (patch: Partial<UserProfile>) =>
    JSON.stringify(buildMultiDaySchedule({ ...DEFAULT_PROFILE, ...patch }, 'nl'));
  assert.notEqual(schedule({ targets: ['conditioning'] }), schedule({ targets: ['mobility'] }));
  assert.notEqual(schedule({ duration: 10 }), schedule({ duration: 30 }));
});
