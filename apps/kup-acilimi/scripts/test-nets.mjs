import assert from 'node:assert/strict';
import { NET_PRESETS, computeFaceCenters } from '../src/nets.js';

const EXPECTED_CLOSED_CENTERS = {
  bottom: [0, 0, 0],
  top: [0, 1, 0],
  front: [0, 0.5, 0.5],
  back: [0, 0.5, -0.5],
  right: [0.5, 0.5, 0],
  left: [-0.5, 0.5, 0],
};

function assertVecClose(actual, expected, msg) {
  for (let i = 0; i < 3; i++) {
    assert.ok(
      Math.abs(actual[i] - expected[i]) < 1e-6,
      `${msg}: axis ${i} expected ${expected[i]}, got ${actual[i]}`
    );
  }
}

const validNets = NET_PRESETS.filter((n) => n.valid);
const invalidNets = NET_PRESETS.filter((n) => !n.valid);

assert.equal(validNets.length, 11, 'Should include all 11 valid cube nets');
assert.equal(invalidNets.length, 2, 'Should include 2 invalid tuzak nets');

for (const preset of validNets) {
  const openCenters = computeFaceCenters(preset.id, 0, false);
  const seenCells = new Set();
  for (const [faceId, pos] of Object.entries(openCenters)) {
    assert.ok(Math.abs(pos[1]) < 1e-6, `${preset.id} open ${faceId} y should be 0`);
    const cellKey = `${Math.round(pos[0])},${Math.round(pos[2])}`;
    assert.ok(!seenCells.has(cellKey), `${preset.id} overlapping open tile at ${cellKey}`);
    seenCells.add(cellKey);
  }
  assert.equal(seenCells.size, 6, `${preset.id} should have 6 distinct open faces`);

  const closedCenters = computeFaceCenters(preset.id, 1, false);
  for (const [faceId, expected] of Object.entries(EXPECTED_CLOSED_CENTERS)) {
    assertVecClose(closedCenters[faceId], expected, `${preset.id} closed ${faceId}`);
  }
}

for (const preset of invalidNets) {
  const closedCenters = computeFaceCenters(preset.id, 1, false);
  const uniquePositions = new Set(
    Object.values(closedCenters).map(
      (p) => `${p[0].toFixed(2)},${p[1].toFixed(2)},${p[2].toFixed(2)}`
    )
  );
  assert.ok(uniquePositions.size < 6, `${preset.id} should collide (< 6 unique closed faces)`);
}

console.log(`All cube net folding tests passed (${validNets.length} valid + ${invalidNets.length} tuzak nets)!`);
