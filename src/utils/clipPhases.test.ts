import assert from 'node:assert/strict';
import test from 'node:test';
import { getClipInfo, getClipPhase } from './clipPhases';
import { ALL_CLIP_ANIMATION_IDS } from './videoClipRegistry';

test('every exercise clip has muscles and captions in both languages, in order', () => {
  for (const id of ALL_CLIP_ANIMATION_IDS) {
    const info = getClipInfo(id);
    assert.ok(info.activeZones.length > 0, id);
    for (const label of Object.values(info.phases)) assert.ok(label.nl && label.en, id);
    const { start, drive, peak, return: back } = info.phases;
    assert.deepEqual(
      [0, 0.2, 0.5, 0.8, 0.97, 1].map((t) => getClipPhase(info, t)),
      [start, drive, peak, back, start, start]
    );
  }
});
