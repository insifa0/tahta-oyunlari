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

for (const preset of NET_PRESETS) {
  // Verify flat open state (fold = 0): all 6 faces at y=0 with 6 distinct integer (x, z) tiles
  const openCenters = computeFaceCenters(preset.id, 0, false);
  const seenCells = new Set();
  for (const [faceId, pos] of Object.entries(openCenters)) {
    assert.ok(Math.abs(pos[1]) < 1e-6, `${preset.id} open ${faceId} y should be 0`);
    const cellKey = `${Math.round(pos[0])},${Math.round(pos[2])}`;
    assert.ok(!seenCells.has(cellKey), `${preset.id} overlapping open tile at ${cellKey}`);
    seenCells.add(cellKey);
  }
  assert.equal(seenCells.size, 6, `${preset.id} should have 6 distinct open faces`);

  // Verify closed state (fold = 1): folds into the exact 6 unit-cube face centers
  const closedCenters = computeFaceCenters(preset.id, 1, false);
  for (const [faceId, expected] of Object.entries(EXPECTED_CLOSED_CENTERS)) {
    assertVecClose(closedCenters[faceId], expected, `${preset.id} closed ${faceId}`);
  }

  // Verify sequential mode at fold = 1 also closes completely
  const closedSeq = computeFaceCenters(preset.id, 1, true);
  for (const [faceId, expected] of Object.entries(EXPECTED_CLOSED_CENTERS)) {
    assertVecClose(closedSeq[faceId], expected, `${preset.id} sequential closed ${faceId}`);
  }
}

console.log(`All cube net folding tests passed (${NET_PRESETS.length} presets)!`);
