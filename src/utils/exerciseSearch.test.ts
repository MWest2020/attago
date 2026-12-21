import assert from 'node:assert/strict';
import test from 'node:test';
import { EXERCISE_CATALOG } from '../config/workoutProgram';
import { searchExercises } from './exerciseSearch';

const ids = (query: string) => searchExercises(query).map((r) => r.item.id);

test('spelling of push-ups does not matter', () => {
  const expected = ids('push-ups');
  assert.ok(expected.includes('push-tactical-floor'));
  for (const q of ['pushups', 'PUSH-UPS', ' push-ups '])
    assert.deepEqual(ids(q), expected);
});

test('finds Dutch and English words, muscles and synonyms', () => {
  assert.ok(ids('rug').includes('pull-back-ywt'));
  assert.ok(ids('back').includes('pull-back-ywt'));
  assert.ok(ids('biceps').includes('pull-inverted-row'));
  assert.ok(ids('opdrukken').includes('push-tactical-floor'));
  assert.ok(ids('uitvalspas').includes('leg-tempo-lunge'));
});

test('every word has to match and names come first', () => {
  assert.deepEqual(ids('kettlebell deadlift'), ['kb-deadlift']);
  assert.equal(ids('plank')[0], 'core-plank');
});

test('nothing for an empty query or an exercise that is not in the catalog', () => {
  assert.deepEqual(ids('  '), []);
  assert.deepEqual(ids('bankdrukken'), []);
});

test('the index points to the exercise in the catalog', () => {
  for (const { index, item } of searchExercises('squat'))
    assert.equal(EXERCISE_CATALOG[index], item);
});
