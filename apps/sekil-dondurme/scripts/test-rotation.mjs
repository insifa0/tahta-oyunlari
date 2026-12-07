import assert from 'node:assert/strict';
import {
  PRESET_PATTERNS,
  normalizeAngle,
  rotateGridCCW,
  rotateGridCW,
} from '../src/rotation.js';

const sample = [
  ['A', 'B', null],
  [null, 'C', null],
  [null, null, 'D'],
];

// Clockwise 90 deg: [r][c] -> [c][2 - r]
// (0,0)='A' -> (0,2), (0,1)='B' -> (1,2), (1,1)='C' -> (1,1), (2,2)='D' -> (2,0)
const cw1 = rotateGridCW(sample);
assert.deepEqual(cw1, [
  [null, null, 'A'],
  [null, 'C', 'B'],
  ['D', null, null],
]);

// Counter-clockwise 90 deg reverts CW
const back = rotateGridCCW(cw1);
assert.deepEqual(back, sample);

// 4x CW and 4x CCW return to identity
let g = sample;
for (let i = 0; i < 4; i++) g = rotateGridCW(g);
assert.deepEqual(g, sample);

for (let i = 0; i < 4; i++) g = rotateGridCCW(g);
assert.deepEqual(g, sample);

// Normalize angles
assert.equal(normalizeAngle(0), 0);
assert.equal(normalizeAngle(90), 90);
assert.equal(normalizeAngle(-90), 270);
assert.equal(normalizeAngle(360), 0);
assert.equal(normalizeAngle(-180), 180);

assert.ok(PRESET_PATTERNS.length >= 6);
console.log('All 3x3 rotation unit tests passed!');
