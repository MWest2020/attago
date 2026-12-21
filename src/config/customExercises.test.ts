import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_PROFILE } from '../data/translations';
import {
  CUSTOM_LIMITS,
  EXERCISE_CATALOG,
  buildMultiDaySchedule,
  sanitizeCustomExercises,
} from './workoutProgram';

test('the own list replaces today, and only today', () => {
  const auto = buildMultiDaySchedule(DEFAULT_PROFILE, 'en');
  const own = buildMultiDaySchedule(
    {
      ...DEFAULT_PROFILE,
      customExercises: [
        { exerciseId: 'core-hollow-hold', sets: 2, amount: 40 },
        { exerciseId: 'push-tactical-floor', sets: 5, amount: 20 },
      ],
    },
    'en'
  );
  assert.deepEqual(
    own[0].exercises.map((ex) => [ex.order, ex.title, ex.prescription, ex.sets, ex.durationSeconds]),
    [
      [1, 'Hollow Body Hold', '2 sets x 40 sec', 2, 40],
      [2, 'Tactical Push-ups (Floor)', '5 sets x 20', 5, 60],
    ]
  );
  assert.deepEqual(own.slice(1), auto.slice(1));
});

test('a stored list is cleaned', () => {
  assert.equal(sanitizeCustomExercises(undefined), undefined);
  assert.equal(sanitizeCustomExercises('x'), undefined);
  assert.equal(sanitizeCustomExercises([null, { exerciseId: 'gone' }]), undefined);
  assert.deepEqual(
    sanitizeCustomExercises([
      { exerciseId: 'core-hollow-hold', sets: 99, amount: 'x' },
      { exerciseId: 'core-hollow-hold', sets: 1, amount: 30 },
    ]),
    [{ exerciseId: 'core-hollow-hold', sets: CUSTOM_LIMITS.sets.max, amount: CUSTOM_LIMITS.seconds.min }]
  );
  const all = EXERCISE_CATALOG.map((ex) => ({ exerciseId: ex.id, sets: 3, amount: 10 }));
  assert.equal(sanitizeCustomExercises(all)?.length, CUSTOM_LIMITS.maxExercises);
});
