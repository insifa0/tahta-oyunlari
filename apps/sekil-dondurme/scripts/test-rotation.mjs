import assert from 'node:assert/strict';
import {
  MAX_STEPS,
  PRESET_PATTERNS,
  QUICK_ANGLES,
  appendRotationStep,
  flipGridHorizontal,
  flipGridVertical,
  getFourWayRotatedPoints,
  normalizeAngle,
  rotateGridCCW,
  rotateGridCW,
} from '../src/rotation.js';

const sample = [
  ['A', 'B', null],
  [null, 'C', null],
  [null, null, 'D'],
];

const cw1 = rotateGridCW(sample);
assert.deepEqual(cw1, [
  [null, null, 'A'],
  [null, 'C', 'B'],
  ['D', null, null],
]);
assert.deepEqual(rotateGridCCW(cw1), sample);

let g = sample;
for (let i = 0; i < 4; i++) g = rotateGridCW(g);
assert.deepEqual(g, sample);

assert.equal(normalizeAngle(-90), 270);
assert.equal(normalizeAngle(360), 0);

// Test multi-step degree chain (+30, +90, -60 => 60°) and 5-step cap
let steps = [];
steps = appendRotationStep(steps, 30);
assert.equal(steps[0].cumulativeAngle, 30);
assert.equal(steps[0].normalizedAngle, 30);

steps = appendRotationStep(steps, 90);
assert.equal(steps[1].cumulativeAngle, 120);
assert.equal(steps[1].normalizedAngle, 120);

steps = appendRotationStep(steps, -60);
assert.equal(steps[2].cumulativeAngle, 60);
assert.equal(steps[2].normalizedAngle, 60);

steps = appendRotationStep(steps, 120);
steps = appendRotationStep(steps, 180);
assert.equal(steps.length, MAX_STEPS);

// Attempting a 6th step should cap at MAX_STEPS (5)
const capped = appendRotationStep(steps, 45);
assert.equal(capped.length, MAX_STEPS);

assert.ok(QUICK_ANGLES.includes(30));
assert.ok(PRESET_PATTERNS.length >= 6);

// Horizontal and vertical mirror (flip) tests
const mirrorSample = [
  ['#FF3B5C', null, '#FACC15'],
  [null, '#22C55E', null],
  [null, null, '#8B5CF6'],
];
assert.deepEqual(flipGridHorizontal(mirrorSample), [
  ['#FACC15', null, '#FF3B5C'],
  [null, '#22C55E', null],
  ['#8B5CF6', null, null],
]);
assert.deepEqual(flipGridVertical(mirrorSample), [
  [null, null, '#8B5CF6'],
  [null, '#22C55E', null],
  ['#FF3B5C', null, '#FACC15'],
]);

// 4-way 90° rotational symmetry points around center of 100x100 canvas
const pts = getFourWayRotatedPoints(20, 10, 100);
assert.deepEqual(pts, [
  { x: 20, y: 10 },
  { x: 90, y: 20 },
  { x: 80, y: 90 },
  { x: 10, y: 80 },
]);

console.log('All 3x3 & multi-step rotation unit tests passed!');
